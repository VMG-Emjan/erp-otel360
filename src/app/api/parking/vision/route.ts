import { z } from "zod";
import { OperationError, operationResponse, registerVisionParkingEntry, simulateParking } from "@/lib/operations";
import {
  analyzeParkingImageWithGemini,
  hasValidParkingImageSignature,
  isGeminiParkingConfigured,
  MAX_PARKING_IMAGE_BYTES,
  normalizeTurkishPlate,
  SUPPORTED_PARKING_IMAGE_TYPES,
} from "@/lib/parking-vision";

export const runtime = "nodejs";

const fileSchema = z.custom<File>((value) => value instanceof File, "Araç görseli yüklenmelidir.");

function fallbackAnalysis() {
  return {
    vehicleDetected: true,
    plateText: "34 OTL 360",
    brand: "BMW",
    model: "320i",
    color: "Siyah",
    box2d: null,
    warnings: ["Gemini servisine ulaşılamadığı için deterministik sunum verisi kullanıldı."],
    needsHumanReview: false,
    provider: "SIMULATION" as const,
  };
}

export async function POST(request: Request) {
  try {
    const form = await request.formData();
    const image = fileSchema.parse(form.get("image"));
    if (!SUPPORTED_PARKING_IMAGE_TYPES.includes(image.type as (typeof SUPPORTED_PARKING_IMAGE_TYPES)[number])) {
      return Response.json({ error: "Yalnız JPEG, PNG veya WEBP görseller kabul edilir." }, { status: 415 });
    }
    if (image.size <= 0 || image.size > MAX_PARKING_IMAGE_BYTES) {
      return Response.json({ error: "Görsel boyutu 8 MB veya daha küçük olmalıdır." }, { status: 413 });
    }
    const bytes = new Uint8Array(await image.arrayBuffer());
    if (!hasValidParkingImageSignature(bytes, image.type)) {
      return Response.json({ error: "Dosya içeriği seçilen görsel türüyle eşleşmiyor." }, { status: 415 });
    }

    if (isGeminiParkingConfigured()) {
      try {
        const { extraction, model } = await analyzeParkingImageWithGemini(bytes, image.type);
        const plate = normalizeTurkishPlate(extraction.plateText);
        const needsHumanReview = extraction.needsHumanReview || !extraction.vehicleDetected || !plate;
        const warnings = [...extraction.warnings];
        if (extraction.plateText && !plate) warnings.push("Okunan değer geçerli Türkiye plaka biçiminde değil.");
        if (!extraction.vehicleDetected) warnings.push("Görselde doğrulanabilir bir araç bulunamadı.");
        if (!plate) warnings.push("Plaka okunamadığı için otomatik park ataması yapılmadı.");

        const analysis = { ...extraction, plateText: plate, warnings: [...new Set(warnings)], needsHumanReview, provider: "GEMINI_VISION" as const };
        if (needsHumanReview) {
          return Response.json({ assigned: false, analysis, provider: "GEMINI_VISION", replyText: "İnsan doğrulaması gerekli • park yeri atanmadı" });
        }

        const result = await registerVisionParkingEntry({ extraction: analysis, plate, geminiModel: model });
        return Response.json({ ...result, assigned: true, analysis, provider: "GEMINI_VISION" }, { status: 201 });
      } catch (error) {
        if (error instanceof OperationError) throw error;
        const fallback = await simulateParking("ENTRY");
        return Response.json({
          ...fallback,
          assigned: true,
          fallback: true,
          provider: "SIMULATION",
          analysis: fallbackAnalysis(),
          warning: "Gemini erişilemedi; sunum simülasyonu devreye girdi.",
          replyText: `Gemini erişilemedi • ${fallback.replyText} • sunum simülasyonu`,
        }, { status: 201 });
      }
    }

    const fallback = await simulateParking("ENTRY");
    return Response.json({
      ...fallback,
      assigned: true,
      fallback: true,
      provider: "SIMULATION",
      analysis: fallbackAnalysis(),
      warning: "Gemini yapılandırılmadı; sunum simülasyonu devreye girdi.",
      replyText: `Gemini yedek modu • ${fallback.replyText}`,
    }, { status: 201 });
  } catch (error) {
    return operationResponse(error);
  }
}
