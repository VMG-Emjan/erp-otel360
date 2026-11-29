import { z } from "zod";
import { createRestaurantOrder, operationResponse } from "@/lib/operations";

const inputSchema = z.object({
  menuItemId: z.string().min(1),
  quantity: z.number().int().min(1).max(20),
  locationLabel: z.string().trim().min(2).max(40),
});

export async function POST(request: Request) {
  try {
    const input = inputSchema.parse(await request.json());
    return Response.json(await createRestaurantOrder(input), { status: 201 });
  } catch (error) {
    return operationResponse(error);
  }
}
