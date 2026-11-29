import { readFile } from "node:fs/promises";
import { z } from "zod";

export const MAX_PARKING_IMAGE_BYTES = 8 * 1024 * 1024;
export const SUPPORTED_PARKING_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;

const coordinateSchema = z.number().int().min(0).max(1000);

export const parkingVisionExtractionSchema = z.object({
  vehicleDetected: z.boolean(),
  plateText: z.string().trim().min(1).max(16).nullable(),
  brand: z.string().trim().min(1).max(40).nullable(),
  model: z.string().trim().min(1).max(60).nullable(),
  color: z.string().trim().min(1).max(30).nullable(),
  box2d: z.tuple([coordinateSchema, coordinateSchema, coordinateSchema, coordinateSchema]).nullable(),
  warnings: z.array(z.string().trim().min(1).max(160)).max(8),
  needsHumanReview: z.boolean(),
});

export type ParkingVisionExtraction = z.infer<typeof parkingVisionExtractionSchema>;

export function normalizeTurkishPlate(value: string | null | undefined) {
  if (!value) return null;
  const compact = value.trim().toUpperCase().replace(/[\s-]+/g, "");
  const match = /^(\d{2})([A-Z]{1,3})(\d{2,4})$/.exec(compact);
  return match ? `${match[1]} ${match[2]} ${match[3]}` : null;
}

export function hasValidParkingImageSignature(bytes: Uint8Array, mimeType: string) {
  if (mimeType === "image/jpeg") return bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  if (mimeType === "image/png") return bytes.length >= 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47 && bytes[4] === 0x0d && bytes[5] === 0x0a && bytes[6] === 0x1a && bytes[7] === 0x0a;
  if (mimeType === "image/webp") return bytes.length >= 12 && String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" && String.fromCharCode(...bytes.slice(8, 12)) === "WEBP";
  return false;
}

export function isGeminiParkingConfigured() {
  return process.env.GEMINI_MODE?.toLowerCase() !== "fallback" && Boolean(process.env.GEMINI_API_KEY?.trim() || process.env.GEMINI_API_KEY_FILE?.trim());
}

async function getGeminiApiKey() {
  const inlineKey = process.env.GEMINI_API_KEY?.trim();
  if (inlineKey) return inlineKey;
  const keyFile = process.env.GEMINI_API_KEY_FILE?.trim();
  if (!keyFile) throw new Error("Gemini yapılandırması bulunamadı.");
  const fileKey = (await readFile(keyFile, { encoding: "utf8" })).trim();
  if (!fileKey) throw new Error("Gemini anahtar dosyası boş.");
  return fileKey;
}

const responseSchema = {
  type: "OBJECT",
  properties: {
    vehicleDetected: { type: "BOOLEAN" },
    plateText: { type: "STRING", nullable: true },
    brand: { type: "STRING", nullable: true },
    model: { type: "STRING", nullable: true },
    color: { type: "STRING", nullable: true },
    box2d: {
      type: "ARRAY",
      nullable: true,
      items: { type: "INTEGER", minimum: 0, maximum: 1000 },
      minItems: 4,
      maxItems: 4,
    },
    warnings: { type: "ARRAY", items: { type: "STRING" }, maxItems: 8 },
    needsHumanReview: { type: "BOOLEAN" },
  },
  required: ["vehicleDetected", "plateText", "brand", "model", "color", "box2d", "warnings", "needsHumanReview"],
};

const prompt = `Bu görsel bir otel otopark giriş kamerası karesidir. Görseldeki tek ana yol aracını incele.
- Yalnız açıkça görülen bilgileri döndür; hiçbir alanı tahmin etme.
- Plakayı olduğu gibi, büyük Latin harfleri ve rakamlarla oku. Okunamıyorsa plateText null olsun.
- Marka, model veya renk belirsizse ilgili alan null olsun.
- box2d değerini [ymin, xmin, ymax, xmax] sırasıyla 0-1000 aralığında ver; araç yoksa null olsun.
- Araç yoksa vehicleDetected false ve needsHumanReview true olsun.
- Plaka kısmen kapalı, bulanık veya çelişkiliyse needsHumanReview true olsun ve nedeni warnings alanına Türkçe yaz.
- Yüz, kişi veya görselle ilgisiz kişisel veri çıkartma.`;

export async function analyzeParkingImageWithGemini(bytes: Uint8Array, mimeType: string) {
  const apiKey = await getGeminiApiKey();
  const model = process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash";
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 45_000);

  try {
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: controller.signal,
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: prompt }, { inlineData: { mimeType, data: Buffer.from(bytes).toString("base64") } }] }],
        generationConfig: { temperature: 0.1, responseMimeType: "application/json", responseSchema },
      }),
    });

    if (!response.ok) throw new Error(`Gemini isteği ${response.status} durumuyla başarısız oldu.`);
    const payload = await response.json() as { candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }> };
    const text = payload.candidates?.[0]?.content?.parts?.map((part) => part.text ?? "").join("").trim();
    if (!text) throw new Error("Gemini yapılandırılmış bir yanıt üretmedi.");
    const jsonText = text.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
    return { extraction: parkingVisionExtractionSchema.parse(JSON.parse(jsonText)), model };
  } finally {
    clearTimeout(timeout);
  }
}
