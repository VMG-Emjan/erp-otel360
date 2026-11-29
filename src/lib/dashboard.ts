import { prisma } from "@/lib/prisma";
import { displayBaseQuantity } from "@/lib/domain";
import { isGeminiParkingConfigured } from "@/lib/parking-vision";

function detailMessage(json: string) {
  try { return String((JSON.parse(json) as { message?: string }).message ?? "İşlem kaydedildi"); } catch { return "İşlem kaydedildi"; }
}

export async function getDashboardData() {
  const [hotel, inventories, menuItems, orders, movements, reservations, requests, spots, detections, integrations, audits] = await Promise.all([
    prisma.hotelState.findUniqueOrThrow({ where: { id: "hotel-main" } }),
    prisma.inventory.findMany({ include: { ingredient: true, storageLocation: true }, orderBy: { ingredient: { name: "asc" } } }),
    prisma.menuItem.findMany({ include: { recipeItems: { include: { ingredient: true }, orderBy: { ingredient: { name: "asc" } } } }, orderBy: { name: "asc" } }),
    prisma.restaurantOrder.findMany({ include: { lines: { include: { menuItem: true } }, stockMovements: { include: { ingredient: true } } }, orderBy: { createdAt: "desc" } }),
    prisma.stockMovement.findMany({ include: { ingredient: true, storageLocation: true, order: true }, orderBy: { createdAt: "desc" }, take: 20 }),
    prisma.reservation.findMany({ include: { guest: true, digitalKey: { include: { accessEvents: { orderBy: { createdAt: "desc" }, take: 1 } } } }, orderBy: { roomNumber: "asc" } }),
    prisma.guestRequest.findMany({ include: { guest: true, reservation: true }, orderBy: { createdAt: "desc" } }),
    prisma.parkingSpot.findMany({ include: { sessions: { where: { status: "ACTIVE" }, include: { vehicle: true }, take: 1 } }, orderBy: { code: "asc" } }),
    prisma.cameraDetection.findMany({ include: { session: { include: { spot: true } } }, orderBy: { createdAt: "desc" }, take: 8 }),
    prisma.integrationEvent.findMany({ orderBy: { createdAt: "desc" }, take: 12 }),
    prisma.auditEvent.findMany({ orderBy: { createdAt: "desc" }, take: 18 }),
  ]);

  const occupiedParking = spots.filter((spot) => spot.status === "OCCUPIED").length;
  const openRequests = requests.filter((request) => request.status !== "COMPLETED").length;
  const criticalStocks = inventories.filter((row) => row.quantityBase <= row.ingredient.lowStockThreshold).length;
  const recentEvents = [
    ...integrations.map((event) => ({ id: `int-${event.id}`, kind: "integration", title: event.provider, detail: `${event.operation.replaceAll("_", " ")} • ${detailMessage(event.detailJson)}`, outcome: event.outcome, createdAt: event.createdAt.toISOString() })),
    ...audits.map((event) => ({ id: `audit-${event.id}`, kind: "audit", title: event.action.replaceAll("_", " "), detail: `${event.entity.replaceAll("_", " ")} • ${event.source.replaceAll("_", " ")}`, outcome: "RECORDED", createdAt: event.createdAt.toISOString() })),
  ].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 14);

  return {
    config: { geminiConfigured: isGeminiParkingConfigured() },
    summary: {
      totalRooms: hotel.totalRooms,
      occupiedRooms: hotel.occupiedRooms,
      occupancyRate: Math.round((hotel.occupiedRooms / hotel.totalRooms) * 100),
      openRequests,
      criticalStocks,
      activeOrders: orders.filter((order) => order.status !== "DELIVERED").length,
      parkingTotal: spots.length,
      parkingOccupied: occupiedParking,
      parkingRate: spots.length ? Math.round((occupiedParking / spots.length) * 100) : 0,
    },
    inventories: inventories.map((row) => ({ id: row.id, ingredient: row.ingredient.name, baseUnit: row.ingredient.baseUnit, quantityBase: row.quantityBase, displayQuantity: displayBaseQuantity(row.quantityBase, row.ingredient.baseUnit), location: row.storageLocation.name, lowStockThreshold: row.ingredient.lowStockThreshold, critical: row.quantityBase <= row.ingredient.lowStockThreshold })),
    menuItems: menuItems.map((item) => ({ id: item.id, name: item.name, category: item.category, unitPrice: item.unitPrice, recipe: item.recipeItems.map((recipe) => ({ ingredient: recipe.ingredient.name, quantityPerPortion: recipe.quantityPerPortion, baseUnit: recipe.ingredient.baseUnit, displayQuantity: displayBaseQuantity(recipe.quantityPerPortion, recipe.ingredient.baseUnit) })) })),
    orders: orders.map((order) => ({ id: order.id, code: order.code, source: order.source, locationLabel: order.locationLabel, guestName: order.guestName, status: order.status, totalAmount: order.totalAmount, createdAt: order.createdAt.toISOString(), deliveredAt: order.deliveredAt?.toISOString() ?? null, lines: order.lines.map((line) => ({ item: line.menuItem.name, quantity: line.quantity, unitPrice: line.unitPrice })), stockMovements: order.stockMovements.map((movement) => ({ ingredient: movement.ingredient.name, quantityBase: movement.quantityBase, displayQuantity: displayBaseQuantity(movement.quantityBase, movement.ingredient.baseUnit) })) })),
    stockMovements: movements.map((movement) => ({ id: movement.id, reference: movement.order.code, ingredient: movement.ingredient.name, quantityBase: movement.quantityBase, displayQuantity: displayBaseQuantity(movement.quantityBase, movement.ingredient.baseUnit), location: movement.storageLocation.name, createdAt: movement.createdAt.toISOString() })),
    reservations: reservations.map((reservation) => ({ id: reservation.id, code: reservation.code, roomNumber: reservation.roomNumber, status: reservation.status, checkInDate: reservation.checkInDate.toISOString(), checkOutDate: reservation.checkOutDate.toISOString(), guest: { id: reservation.guest.id, name: reservation.guest.name, phoneMasked: reservation.guest.phoneMasked, plateNumber: reservation.guest.plateNumber }, digitalKey: reservation.digitalKey ? { id: reservation.digitalKey.id, status: reservation.digitalKey.status, expiresAt: reservation.digitalKey.expiresAt.toISOString(), lastAccess: reservation.digitalKey.accessEvents[0] ? { result: reservation.digitalKey.accessEvents[0].result, createdAt: reservation.digitalKey.accessEvents[0].createdAt.toISOString() } : null } : null })),
    requests: requests.map((request) => ({ id: request.id, code: request.code, type: request.type, detail: request.detail, priority: request.priority, status: request.status, guest: request.guest.name, roomNumber: request.reservation.roomNumber, createdAt: request.createdAt.toISOString(), acceptedAt: request.acceptedAt?.toISOString() ?? null, completedAt: request.completedAt?.toISOString() ?? null })),
    parkingSpots: spots.map((spot) => ({ id: spot.id, code: spot.code, zone: spot.zone, status: spot.status, vehicle: spot.sessions[0]?.vehicle ? { plate: spot.sessions[0].vehicle.plate, brand: spot.sessions[0].vehicle.brand, model: spot.sessions[0].vehicle.model, color: spot.sessions[0].vehicle.color } : null })),
    detections: detections.map((detection) => ({ id: detection.id, plate: detection.plate, brand: detection.brand, model: detection.model, plateConfidence: detection.plateConfidence, modelConfidence: detection.modelConfidence, direction: detection.direction, camera: detection.camera, provider: detection.provider, needsHumanReview: detection.needsHumanReview, warnings: JSON.parse(detection.warningsJson) as string[], spot: detection.session?.spot.code ?? null, createdAt: detection.createdAt.toISOString() })),
    integrations: integrations.map((event) => ({ id: event.id, provider: event.provider, operation: event.operation, outcome: event.outcome, detail: detailMessage(event.detailJson), createdAt: event.createdAt.toISOString() })),
    recentEvents,
  };
}

export type DashboardData = Awaited<ReturnType<typeof getDashboardData>>;
