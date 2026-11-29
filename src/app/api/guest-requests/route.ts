import { z } from "zod";
import { createGuestRequest, operationResponse } from "@/lib/operations";

const inputSchema = z.object({
  reservationId: z.string().min(1),
  type: z.enum(["HAVLU", "TEMİZLİK", "TEKNİK", "ODA SERVİSİ"]),
  detail: z.string().trim().min(2).max(160),
});

export async function POST(request: Request) {
  try {
    return Response.json(await createGuestRequest(inputSchema.parse(await request.json())), { status: 201 });
  } catch (error) {
    return operationResponse(error);
  }
}
