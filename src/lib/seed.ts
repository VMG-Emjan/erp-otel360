import type { Prisma, PrismaClient } from "@prisma/client";

type DbClient = PrismaClient | Prisma.TransactionClient;

const now = new Date("2026-08-17T10:00:00+03:00");
const tomorrow = new Date("2026-08-18T12:00:00+03:00");

export async function clearDemo(db: DbClient) {
  await db.doorAccessEvent.deleteMany();
  await db.digitalKey.deleteMany();
  await db.guestRequest.deleteMany();
  await db.integrationEvent.deleteMany();
  await db.cameraDetection.deleteMany();
  await db.parkingSession.deleteMany();
  await db.parkingSpot.deleteMany();
  await db.vehicle.deleteMany();
  await db.stockMovement.deleteMany();
  await db.orderLine.deleteMany();
  await db.restaurantOrder.deleteMany();
  await db.recipeItem.deleteMany();
  await db.menuItem.deleteMany();
  await db.inventory.deleteMany();
  await db.ingredient.deleteMany();
  await db.storageLocation.deleteMany();
  await db.reservation.deleteMany();
  await db.guest.deleteMany();
  await db.auditEvent.deleteMany();
  await db.hotelState.deleteMany();
}

export async function seedDemo(db: DbClient) {
  await db.hotelState.create({ data: { id: "hotel-main", totalRooms: 48, occupiedRooms: 35 } });
  const storage = await db.storageLocation.create({ data: { name: "Ana Mutfak Deposu" } });

  const ingredientData = [
    ["Dana Kıyma", "GRAM", 3000, 12000],
    ["Soğan", "GRAM", 2000, 8000],
    ["Galeta Unu", "GRAM", 1000, 4000],
    ["Baharat Karışımı", "GRAM", 400, 1500],
    ["Tavuk Göğsü", "GRAM", 2500, 10000],
    ["Marul", "GRAM", 1500, 6000],
    ["Parmesan", "GRAM", 500, 1800],
    ["Tost Ekmeği", "PIECE", 18, 60],
  ] as const;
  const ingredients = new Map<string, { id: string }>();
  for (const [name, baseUnit, lowStockThreshold, quantityBase] of ingredientData) {
    const ingredient = await db.ingredient.create({ data: { name, baseUnit, lowStockThreshold } });
    ingredients.set(name, ingredient);
    await db.inventory.create({ data: { ingredientId: ingredient.id, storageLocationId: storage.id, quantityBase } });
  }

  const kofte = await db.menuItem.create({ data: { name: "Izgara Köfte", category: "Ana Yemek", unitPrice: 420 } });
  const caesar = await db.menuItem.create({ data: { name: "Tavuklu Caesar Salata", category: "Salata", unitPrice: 350 } });
  const club = await db.menuItem.create({ data: { name: "Club Sandviç", category: "Atıştırmalık", unitPrice: 300 } });
  await db.recipeItem.createMany({ data: [
    { menuItemId: kofte.id, ingredientId: ingredients.get("Dana Kıyma")!.id, quantityPerPortion: 180 },
    { menuItemId: kofte.id, ingredientId: ingredients.get("Soğan")!.id, quantityPerPortion: 30 },
    { menuItemId: kofte.id, ingredientId: ingredients.get("Galeta Unu")!.id, quantityPerPortion: 15 },
    { menuItemId: kofte.id, ingredientId: ingredients.get("Baharat Karışımı")!.id, quantityPerPortion: 5 },
    { menuItemId: caesar.id, ingredientId: ingredients.get("Tavuk Göğsü")!.id, quantityPerPortion: 160 },
    { menuItemId: caesar.id, ingredientId: ingredients.get("Marul")!.id, quantityPerPortion: 120 },
    { menuItemId: caesar.id, ingredientId: ingredients.get("Parmesan")!.id, quantityPerPortion: 20 },
    { menuItemId: club.id, ingredientId: ingredients.get("Tost Ekmeği")!.id, quantityPerPortion: 3 },
    { menuItemId: club.id, ingredientId: ingredients.get("Tavuk Göğsü")!.id, quantityPerPortion: 100 },
  ] });

  const deniz = await db.guest.create({ data: { name: "Deniz Yılmaz", phoneMasked: "+90 5** *** 36 05", plateNumber: "34 OTL 360" } });
  const ayse = await db.guest.create({ data: { name: "Ayşe Demir", phoneMasked: "+90 5** *** 20 14" } });
  const mert = await db.guest.create({ data: { name: "Mert Kaya", phoneMasked: "+90 5** *** 19 28" } });
  await db.reservation.create({ data: { code: "RSV-2026-0360", guestId: deniz.id, roomNumber: "305", checkInDate: now, checkOutDate: tomorrow, status: "RESERVED" } });
  const ayseReservation = await db.reservation.create({ data: { code: "RSV-2026-0204", guestId: ayse.id, roomNumber: "204", checkInDate: new Date("2026-08-16T14:00:00+03:00"), checkOutDate: tomorrow, status: "CHECKED_IN" } });
  const mertReservation = await db.reservation.create({ data: { code: "RSV-2026-0412", guestId: mert.id, roomNumber: "412", checkInDate: new Date("2026-08-16T14:00:00+03:00"), checkOutDate: tomorrow, status: "CHECKED_IN" } });
  await db.digitalKey.create({ data: { reservationId: ayseReservation.id, token: "DEMO-KEY-204", status: "ACTIVE", activatedAt: now, expiresAt: tomorrow } });
  await db.digitalKey.create({ data: { reservationId: mertReservation.id, token: "DEMO-KEY-412", status: "ACTIVE", activatedAt: now, expiresAt: tomorrow } });
  await db.guestRequest.create({ data: { code: "TLP-2026-0001", guestId: ayse.id, reservationId: ayseReservation.id, type: "TEMİZLİK", detail: "Oda temizliği rica ediyorum", status: "IN_PROGRESS", acceptedAt: now } });
  await db.guestRequest.create({ data: { code: "TLP-2026-0002", guestId: mert.id, reservationId: mertReservation.id, type: "TEKNİK", detail: "Klima kontrolü", status: "NEW", priority: "HIGH" } });

  const spotCodes = ["A1", "A2", "A3", "A4", "A5", "A6", "B1", "B2", "B3", "B4", "B5", "B6"];
  const occupiedCodes = new Set(["A1", "A2", "A3", "A4", "B1", "B2", "B3"]);
  const spots = new Map<string, { id: string }>();
  for (const code of spotCodes) {
    const spot = await db.parkingSpot.create({ data: { code, zone: code.startsWith("A") ? "Lobi Girişi" : "Bahçe Katı", status: occupiedCodes.has(code) ? "OCCUPIED" : "AVAILABLE" } });
    spots.set(code, spot);
  }
  const parkedVehicles = [
    ["34 ABC 123", "Mercedes", "E200", "Siyah", "A1"],
    ["06 KLM 456", "Volvo", "XC60", "Beyaz", "A2"],
    ["35 EGE 789", "Toyota", "Corolla", "Gri", "A3"],
    ["16 BRS 224", "Renault", "Austral", "Lacivert", "A4"],
    ["07 ANT 707", "Audi", "A4", "Siyah", "B1"],
    ["34 HTL 505", "Volkswagen", "Passat", "Beyaz", "B2"],
    ["41 KRF 041", "Ford", "Kuga", "Gri", "B3"],
  ];
  for (const [plate, brand, model, color, spotCode] of parkedVehicles) {
    const vehicle = await db.vehicle.create({ data: { plate, brand, model, color } });
    await db.parkingSession.create({ data: { vehicleId: vehicle.id, spotId: spots.get(spotCode)!.id, status: "ACTIVE", enteredAt: new Date("2026-08-17T08:30:00+03:00") } });
  }

  await db.integrationEvent.createMany({ data: [
    { provider: "OPERA PMS • SİMÜLASYON", operation: "GECE MUTABAKATI", outcome: "SUCCESS", detailJson: JSON.stringify({ message: "35 aktif konaklama eşitlendi" }) },
    { provider: "AI KAMERA • SİMÜLASYON", operation: "OTOPARK TARAMASI", outcome: "SUCCESS", detailJson: JSON.stringify({ message: "7 araç ve 12 park alanı doğrulandı" }) },
  ] });
  await db.auditEvent.create({ data: { entity: "DEMO", entityId: "hotel-main", action: "BASELINE_READY", source: "SYSTEM", detailJson: JSON.stringify({ message: "Otel360 sunum senaryosu hazır" }) } });
}
