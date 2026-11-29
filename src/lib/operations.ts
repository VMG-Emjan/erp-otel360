import { randomUUID } from "node:crypto";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { aggregateRecipeRequirements, canTransitionRequest, chooseParkingSpot, isDigitalKeyUsable } from "@/lib/domain";
import type { ParkingVisionExtraction } from "@/lib/parking-vision";
import { clearDemo, seedDemo } from "@/lib/seed";

export class OperationError extends Error {
  constructor(message: string, public status = 422) {
    super(message);
  }
}

export async function resetDemoData() {
  return prisma.$transaction(async (tx) => {
    await clearDemo(tx);
    await seedDemo(tx);
    return { reset: true };
  }, { timeout: 20_000 });
}

export async function createRestaurantOrder(input: { menuItemId: string; quantity: number; locationLabel: string }) {
  return prisma.$transaction(async (tx) => {
    const menuItem = await tx.menuItem.findUnique({ where: { id: input.menuItemId } });
    if (!menuItem || !menuItem.active) throw new OperationError("Seçilen menü ürünü bulunamadı.", 404);
    const sequence = (await tx.restaurantOrder.count()) + 1;
    const code = `ADS-2026-${String(sequence).padStart(4, "0")}`;
    const order = await tx.restaurantOrder.create({
      data: {
        code,
        source: input.locationLabel.startsWith("Oda") ? "ROOM" : "TABLE",
        locationLabel: input.locationLabel,
        guestName: input.locationLabel === "Oda 305" ? "Deniz Yılmaz" : null,
        totalAmount: menuItem.unitPrice * input.quantity,
        lines: { create: { menuItemId: menuItem.id, quantity: input.quantity, unitPrice: menuItem.unitPrice } },
      },
    });
    await tx.auditEvent.create({ data: { entity: "RESTAURANT_ORDER", entityId: order.id, action: "CREATED", source: "WEB_UI", detailJson: JSON.stringify({ code, item: menuItem.name, quantity: input.quantity }) } });
    return { order, replyText: `${code} oluşturuldu • ${input.quantity} × ${menuItem.name}` };
  });
}

export async function deliverRestaurantOrder(orderId: string) {
  return prisma.$transaction(async (tx) => {
    const order = await tx.restaurantOrder.findUnique({
      where: { id: orderId },
      include: { lines: { include: { menuItem: { include: { recipeItems: { include: { ingredient: true } } } } } } },
    });
    if (!order) throw new OperationError("Adisyon bulunamadı.", 404);
    if (order.status === "DELIVERED") throw new OperationError(`${order.code} daha önce teslim edildi; stok tekrar düşülmedi.`, 409);

    const requirements = aggregateRecipeRequirements(order.lines.map((line) => ({
      quantity: line.quantity,
      recipeItems: line.menuItem.recipeItems.map((recipe) => ({ ingredientId: recipe.ingredientId, ingredientName: recipe.ingredient.name, quantityPerPortion: recipe.quantityPerPortion })),
    })));
    const inventoryPlan: Array<{ requirement: (typeof requirements)[number]; rows: Awaited<ReturnType<typeof tx.inventory.findMany>> }> = [];
    for (const requirement of requirements) {
      const rows = await tx.inventory.findMany({ where: { ingredientId: requirement.ingredientId, quantityBase: { gt: 0 } }, orderBy: { quantityBase: "desc" } });
      const available = rows.reduce((sum, row) => sum + row.quantityBase, 0);
      if (available < requirement.quantityBase) {
        throw new OperationError(`${requirement.ingredientName} stoğu yetersiz. Gereken ${requirement.quantityBase}, kullanılabilir ${available}.`, 409);
      }
      inventoryPlan.push({ requirement, rows });
    }

    const changes: Array<{ ingredientName: string; quantityBase: number; before: number; after: number; baseUnit: string }> = [];
    for (const { requirement, rows } of inventoryPlan) {
      let remaining = requirement.quantityBase;
      const before = rows.reduce((sum, row) => sum + row.quantityBase, 0);
      for (const row of rows) {
        if (remaining <= 0) break;
        const taken = Math.min(remaining, row.quantityBase);
        await tx.inventory.update({ where: { id: row.id }, data: { quantityBase: { decrement: taken } } });
        await tx.stockMovement.create({ data: {
          idempotencyKey: `ORDER_DELIVERY:${order.id}:${requirement.ingredientId}:${row.storageLocationId}`,
          ingredientId: requirement.ingredientId,
          storageLocationId: row.storageLocationId,
          orderId: order.id,
          type: "RESTAURANT_OUT",
          quantityBase: taken,
          reference: order.code,
        } });
        remaining = Number((remaining - taken).toFixed(3));
      }
      const ingredient = order.lines.flatMap((line) => line.menuItem.recipeItems).find((item) => item.ingredientId === requirement.ingredientId)!.ingredient;
      changes.push({ ingredientName: requirement.ingredientName, quantityBase: requirement.quantityBase, before, after: before - requirement.quantityBase, baseUnit: ingredient.baseUnit });
    }
    await tx.restaurantOrder.update({ where: { id: order.id }, data: { status: "DELIVERED", deliveredAt: new Date() } });
    await tx.auditEvent.create({ data: { entity: "RESTAURANT_ORDER", entityId: order.id, action: "DELIVERED_STOCK_POSTED", source: "WEB_UI", detailJson: JSON.stringify({ code: order.code, changes }) } });
    return { changes, replyText: `${order.code} teslim edildi • ${changes.length} reçete kalemi stoktan düşüldü` };
  });
}

export async function checkInReservation(reservationId: string) {
  return prisma.$transaction(async (tx) => {
    const reservation = await tx.reservation.findUnique({ where: { id: reservationId }, include: { guest: true } });
    if (!reservation) throw new OperationError("Rezervasyon bulunamadı.", 404);
    if (reservation.status !== "RESERVED") throw new OperationError("Bu rezervasyon için giriş işlemi daha önce yapılmış.", 409);
    const updated = await tx.reservation.update({ where: { id: reservation.id }, data: { status: "CHECKED_IN" } });
    const key = await tx.digitalKey.create({ data: { reservationId: reservation.id, token: `DEMO-${randomUUID()}`, status: "ACTIVE", activatedAt: new Date(), expiresAt: reservation.checkOutDate } });
    await tx.hotelState.update({ where: { id: "hotel-main" }, data: { occupiedRooms: { increment: 1 } } });
    await tx.integrationEvent.create({ data: { reservationId: reservation.id, provider: "OPERA PMS • SİMÜLASYON", operation: "CHECK_IN", outcome: "SUCCESS", detailJson: JSON.stringify({ reservation: reservation.code, room: reservation.roomNumber }) } });
    await tx.auditEvent.create({ data: { entity: "RESERVATION", entityId: reservation.id, action: "CHECKED_IN", source: "MOBILE_APP", detailJson: JSON.stringify({ guest: reservation.guest.name, digitalKeyId: key.id }) } });
    return { reservation: updated, key, replyText: `Check-in tamamlandı • Oda ${reservation.roomNumber} dijital anahtarı hazır` };
  });
}

export async function checkOutReservation(reservationId: string) {
  return prisma.$transaction(async (tx) => {
    const reservation = await tx.reservation.findUnique({ where: { id: reservationId } });
    if (!reservation) throw new OperationError("Rezervasyon bulunamadı.", 404);
    if (reservation.status !== "CHECKED_IN") throw new OperationError("Çıkış için aktif konaklama bulunamadı.", 409);
    await tx.reservation.update({ where: { id: reservation.id }, data: { status: "CHECKED_OUT" } });
    await tx.digitalKey.updateMany({ where: { reservationId: reservation.id }, data: { status: "REVOKED" } });
    await tx.hotelState.update({ where: { id: "hotel-main" }, data: { occupiedRooms: { decrement: 1 } } });
    await tx.integrationEvent.create({ data: { reservationId: reservation.id, provider: "OPERA PMS • SİMÜLASYON", operation: "CHECK_OUT", outcome: "SUCCESS", detailJson: JSON.stringify({ reservation: reservation.code, room: reservation.roomNumber }) } });
    await tx.auditEvent.create({ data: { entity: "RESERVATION", entityId: reservation.id, action: "CHECKED_OUT_KEY_REVOKED", source: "MOBILE_APP" } });
    return { replyText: `Check-out tamamlandı • Oda ${reservation.roomNumber} anahtarı iptal edildi` };
  });
}

export async function tapDigitalKey(keyId: string) {
  return prisma.$transaction(async (tx) => {
    const key = await tx.digitalKey.findUnique({ where: { id: keyId }, include: { reservation: true } });
    if (!key) throw new OperationError("Dijital anahtar bulunamadı.", 404);
    const granted = isDigitalKeyUsable({ keyStatus: key.status, reservationStatus: key.reservation.status, expiresAt: key.expiresAt });
    await tx.doorAccessEvent.create({ data: { digitalKeyId: key.id, method: "NFC • SİMÜLASYON", result: granted ? "GRANTED" : "DENIED", roomNumber: key.reservation.roomNumber } });
    await tx.auditEvent.create({ data: { entity: "DIGITAL_KEY", entityId: key.id, action: granted ? "DOOR_OPENED" : "ACCESS_DENIED", source: "MOBILE_APP", detailJson: JSON.stringify({ room: key.reservation.roomNumber, simulation: true }) } });
    if (!granted) throw new OperationError("Anahtar aktif değil veya kullanım süresi dolmuş.", 409);
    return { granted: true, replyText: `Oda ${key.reservation.roomNumber} kapısı açıldı • NFC simülasyonu` };
  });
}

export async function createGuestRequest(input: { reservationId: string; type: string; detail: string }) {
  return prisma.$transaction(async (tx) => {
    const reservation = await tx.reservation.findUnique({ where: { id: input.reservationId }, include: { guest: true } });
    if (!reservation) throw new OperationError("Rezervasyon bulunamadı.", 404);
    if (reservation.status !== "CHECKED_IN") throw new OperationError("Talep göndermek için önce check-in yapmalısınız.", 409);
    const code = `TLP-2026-${String((await tx.guestRequest.count()) + 1).padStart(4, "0")}`;
    const request = await tx.guestRequest.create({ data: { code, guestId: reservation.guestId, reservationId: reservation.id, type: input.type, detail: input.detail, status: "NEW" } });
    await tx.auditEvent.create({ data: { entity: "GUEST_REQUEST", entityId: request.id, action: "CREATED", source: "MOBILE_APP", detailJson: JSON.stringify({ code, type: input.type, room: reservation.roomNumber }) } });
    return { request, replyText: `${code} resepsiyona iletildi` };
  });
}

export async function updateGuestRequest(requestId: string, status: string) {
  return prisma.$transaction(async (tx) => {
    const request = await tx.guestRequest.findUnique({ where: { id: requestId } });
    if (!request) throw new OperationError("Misafir talebi bulunamadı.", 404);
    if (!canTransitionRequest(request.status, status)) throw new OperationError(`${request.status} durumundan ${status} durumuna geçilemez.`, 409);
    const updated = await tx.guestRequest.update({ where: { id: request.id }, data: { status, acceptedAt: status === "IN_PROGRESS" ? new Date() : request.acceptedAt, completedAt: status === "COMPLETED" ? new Date() : null } });
    await tx.auditEvent.create({ data: { entity: "GUEST_REQUEST", entityId: request.id, action: status, source: "RECEPTION_UI", detailJson: JSON.stringify({ code: request.code }) } });
    return { request: updated, replyText: status === "IN_PROGRESS" ? `${request.code} resepsiyon tarafından alındı` : `${request.code} tamamlandı` };
  });
}

export async function registerVisionParkingEntry(input: {
  extraction: ParkingVisionExtraction;
  plate: string;
  geminiModel: string;
}) {
  return prisma.$transaction(async (tx) => {
    const activeVehicle = await tx.vehicle.findUnique({ where: { plate: input.plate } });
    if (activeVehicle) {
      const activeSession = await tx.parkingSession.findFirst({ where: { vehicleId: activeVehicle.id, status: "ACTIVE" } });
      if (activeSession) throw new OperationError(`${input.plate} zaten otoparkta.`, 409);
    }

    const availableSpots = await tx.parkingSpot.findMany({ where: { status: "AVAILABLE" } });
    const spot = chooseParkingSpot(availableSpots);
    if (!spot) throw new OperationError("Otopark dolu; boş park yeri bulunamadı.", 409);

    const brand = input.extraction.brand ?? "Marka bilinmiyor";
    const model = input.extraction.model ?? "Model bilinmiyor";
    const color = input.extraction.color ?? "Renk bilinmiyor";
    const vehicle = await tx.vehicle.upsert({
      where: { plate: input.plate },
      update: { brand, model, color },
      create: { plate: input.plate, brand, model, color },
    });
    const session = await tx.parkingSession.create({ data: { vehicleId: vehicle.id, spotId: spot.id, status: "ACTIVE" } });
    await tx.parkingSpot.update({ where: { id: spot.id }, data: { status: "OCCUPIED" } });
    await tx.cameraDetection.create({ data: {
      correlationId: randomUUID(), sessionId: session.id, vehicleId: vehicle.id,
      plate: input.plate, brand, model, plateConfidence: null, modelConfidence: null,
      direction: "ENTRY", camera: "KAMERA-01 • GİRİŞ", provider: "GEMINI_VISION",
      needsHumanReview: false, warningsJson: JSON.stringify(input.extraction.warnings),
    } });
    await tx.integrationEvent.create({ data: {
      provider: "GEMINI VISION • CANLI", operation: "VEHICLE_ENTRY", outcome: "SUCCESS",
      detailJson: JSON.stringify({ message: `${input.plate} doğrulandı ve ${spot.code} alanına atandı`, plate: input.plate, spot: spot.code, model: input.geminiModel }),
    } });
    await tx.auditEvent.create({ data: {
      entity: "PARKING_SESSION", entityId: session.id, action: "ENTRY_ASSIGNED", source: "GEMINI_VISION",
      detailJson: JSON.stringify({ plate: input.plate, spot: spot.code, imageStored: false }),
    } });
    return { spot: spot.code, plate: input.plate, replyText: `${input.plate} Gemini Vision ile doğrulandı • ${spot.code} park yeri atandı` };
  });
}

export async function simulateParking(direction: "ENTRY" | "EXIT", targetPlate = "34 OTL 360") {
  return prisma.$transaction(async (tx) => {
    const plate = targetPlate.trim().toUpperCase();
    let vehicle = await tx.vehicle.findUnique({ where: { plate } });
    if (direction === "ENTRY") {
      const active = vehicle ? await tx.parkingSession.findFirst({ where: { vehicleId: vehicle.id, status: "ACTIVE" } }) : null;
      if (active) throw new OperationError(`${plate} zaten otoparkta.`, 409);
      const availableSpots = await tx.parkingSpot.findMany({ where: { status: "AVAILABLE" } });
      const spot = chooseParkingSpot(availableSpots);
      if (!spot) throw new OperationError("Otopark dolu; boş park yeri bulunamadı.", 409);
      vehicle = await tx.vehicle.upsert({ where: { plate }, update: { brand: "BMW", model: "320i", color: "Siyah" }, create: { plate, brand: "BMW", model: "320i", color: "Siyah" } });
      const session = await tx.parkingSession.create({ data: { vehicleId: vehicle.id, spotId: spot.id, status: "ACTIVE" } });
      await tx.parkingSpot.update({ where: { id: spot.id }, data: { status: "OCCUPIED" } });
      await tx.cameraDetection.create({ data: { correlationId: randomUUID(), sessionId: session.id, vehicleId: vehicle.id, plate, brand: "BMW", model: "320i", plateConfidence: 98.4, modelConfidence: 94.1, direction: "ENTRY", camera: "KAMERA-01 • GİRİŞ", provider: "SIMULATION" } });
      await tx.integrationEvent.create({ data: { provider: "AI KAMERA • SİMÜLASYON", operation: "VEHICLE_ENTRY", outcome: "SUCCESS", detailJson: JSON.stringify({ plate, spot: spot.code, model: "BMW 320i" }) } });
      await tx.auditEvent.create({ data: { entity: "PARKING_SESSION", entityId: session.id, action: "ENTRY_ASSIGNED", source: "AI_CAMERA_SIM", detailJson: JSON.stringify({ plate, spot: spot.code }) } });
      return { replyText: `${plate} tanındı • ${spot.code} park yeri atandı` };
    }

    if (!vehicle) throw new OperationError(`${plate} için aktif kayıt bulunamadı.`, 404);
    const session = await tx.parkingSession.findFirst({ where: { vehicleId: vehicle.id, status: "ACTIVE" }, include: { spot: true } });
    if (!session) throw new OperationError(`${plate} için aktif park seansı bulunamadı.`, 409);
    await tx.parkingSession.update({ where: { id: session.id }, data: { status: "CLOSED", exitedAt: new Date() } });
    await tx.parkingSpot.update({ where: { id: session.spotId }, data: { status: "AVAILABLE" } });
    await tx.cameraDetection.create({ data: { correlationId: randomUUID(), sessionId: session.id, vehicleId: vehicle.id, plate, brand: vehicle.brand, model: vehicle.model, plateConfidence: 99.1, modelConfidence: 94.1, direction: "EXIT", camera: "KAMERA-02 • ÇIKIŞ", provider: "SIMULATION" } });
    await tx.integrationEvent.create({ data: { provider: "AI KAMERA • SİMÜLASYON", operation: "VEHICLE_EXIT", outcome: "SUCCESS", detailJson: JSON.stringify({ plate, spot: session.spot.code }) } });
    await tx.auditEvent.create({ data: { entity: "PARKING_SESSION", entityId: session.id, action: "EXIT_RELEASED", source: "AI_CAMERA_SIM", detailJson: JSON.stringify({ plate, spot: session.spot.code }) } });
    return { replyText: `${plate} çıkış yaptı • ${session.spot.code} tekrar müsait` };
  });
}

export function operationResponse(error: unknown) {
  if (error instanceof OperationError) return Response.json({ error: error.message }, { status: error.status });
  if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") return Response.json({ error: "Bu işlem daha önce işlendi; mükerrer kayıt oluşturulmadı." }, { status: 409 });
  return Response.json({ error: error instanceof Error ? error.message : "İşlem tamamlanamadı." }, { status: 422 });
}
