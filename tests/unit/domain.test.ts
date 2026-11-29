import { describe, expect, it } from "vitest";
import { aggregateRecipeRequirements, canTransitionRequest, chooseParkingSpot, displayBaseQuantity, isDigitalKeyUsable } from "@/lib/domain";
import { hasValidParkingImageSignature, normalizeTurkishPlate, parkingVisionExtractionSchema } from "@/lib/parking-vision";

describe("reçete ve stok alanı", () => {
  it("iki porsiyon köfte için bütün malzemeleri kesin gramajla toplar", () => {
    const result = aggregateRecipeRequirements([{ quantity: 2, recipeItems: [
      { ingredientId: "meat", ingredientName: "Dana Kıyma", quantityPerPortion: 180 },
      { ingredientId: "onion", ingredientName: "Soğan", quantityPerPortion: 30 },
      { ingredientId: "crumb", ingredientName: "Galeta Unu", quantityPerPortion: 15 },
      { ingredientId: "spice", ingredientName: "Baharat Karışımı", quantityPerPortion: 5 },
    ] }]);

    expect(result).toEqual([
      { ingredientId: "meat", ingredientName: "Dana Kıyma", quantityBase: 360 },
      { ingredientId: "onion", ingredientName: "Soğan", quantityBase: 60 },
      { ingredientId: "crumb", ingredientName: "Galeta Unu", quantityBase: 30 },
      { ingredientId: "spice", ingredientName: "Baharat Karışımı", quantityBase: 10 },
    ]);
  });

  it("aynı malzemeyi birden fazla satırdan tek ihtiyaca birleştirir", () => {
    expect(aggregateRecipeRequirements([
      { quantity: 2, recipeItems: [{ ingredientId: "chicken", ingredientName: "Tavuk", quantityPerPortion: 160 }] },
      { quantity: 1, recipeItems: [{ ingredientId: "chicken", ingredientName: "Tavuk", quantityPerPortion: 100 }] },
    ])).toEqual([{ ingredientId: "chicken", ingredientName: "Tavuk", quantityBase: 420 }]);
  });

  it("temel birimleri okunabilir ölçüde gösterir", () => {
    expect(displayBaseQuantity(12000, "GRAM")).toBe("12 kg");
    expect(displayBaseQuantity(360, "GRAM")).toBe("360 g");
    expect(displayBaseQuantity(3, "PIECE")).toBe("3 adet");
  });
});

describe("operasyon kuralları", () => {
  it("misafir talebinde yalnız sıralı durum geçişlerine izin verir", () => {
    expect(canTransitionRequest("NEW", "IN_PROGRESS")).toBe(true);
    expect(canTransitionRequest("IN_PROGRESS", "COMPLETED")).toBe(true);
    expect(canTransitionRequest("NEW", "COMPLETED")).toBe(false);
    expect(canTransitionRequest("COMPLETED", "IN_PROGRESS")).toBe(false);
  });

  it("yalnız aktif konaklamaya ait süresi dolmamış anahtarı kullanılabilir sayar", () => {
    const now = new Date("2026-08-17T10:00:00Z");
    expect(isDigitalKeyUsable({ keyStatus: "ACTIVE", reservationStatus: "CHECKED_IN", expiresAt: new Date("2026-08-18T10:00:00Z"), now })).toBe(true);
    expect(isDigitalKeyUsable({ keyStatus: "REVOKED", reservationStatus: "CHECKED_OUT", expiresAt: new Date("2026-08-18T10:00:00Z"), now })).toBe(false);
    expect(isDigitalKeyUsable({ keyStatus: "ACTIVE", reservationStatus: "CHECKED_IN", expiresAt: new Date("2026-08-16T10:00:00Z"), now })).toBe(false);
  });

  it("park yeri atamasını deterministik yapar", () => {
    const chosen = chooseParkingSpot([{ code: "B4", status: "AVAILABLE" }, { code: "A5", status: "AVAILABLE" }]);
    expect(chosen?.code).toBe("A5");
  });
});

describe("Gemini otopark görseli kuralları", () => {
  it("Türkiye plakasını tek biçime dönüştürür ve geçersiz değeri reddeder", () => {
    expect(normalizeTurkishPlate("34-otl 360")).toBe("34 OTL 360");
    expect(normalizeTurkishPlate("06 AB 1234")).toBe("06 AB 1234");
    expect(normalizeTurkishPlate("34 ÖTL 360")).toBeNull();
    expect(normalizeTurkishPlate("PLAKA YOK")).toBeNull();
  });

  it("Gemini yapılandırılmış sonucunu ve normalize koordinatlarını doğrular", () => {
    expect(parkingVisionExtractionSchema.parse({
      vehicleDetected: true,
      plateText: "34 OTL 360",
      brand: "BMW",
      model: "320i",
      color: "Siyah",
      box2d: [120, 210, 870, 790],
      warnings: [],
      needsHumanReview: false,
    }).vehicleDetected).toBe(true);

    expect(() => parkingVisionExtractionSchema.parse({
      vehicleDetected: true,
      plateText: "34 OTL 360",
      brand: null,
      model: null,
      color: null,
      box2d: [0, 0, 1001, 500],
      warnings: [],
      needsHumanReview: false,
    })).toThrow();
  });

  it("dosya uzantısına değil görsel imzasına güvenir", () => {
    expect(hasValidParkingImageSignature(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), "image/png")).toBe(true);
    expect(hasValidParkingImageSignature(new Uint8Array([0x25, 0x50, 0x44, 0x46]), "image/png")).toBe(false);
  });
});
