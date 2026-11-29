import { z } from "zod";
import { operationResponse, simulateParking } from "@/lib/operations";

const inputSchema = z.object({ direction: z.enum(["ENTRY", "EXIT"]), plate: z.string().trim().min(5).max(16).optional() });

export async function POST(request: Request) {
  try {
    const { direction, plate } = inputSchema.parse(await request.json());
    return Response.json(await simulateParking(direction, plate));
  } catch (error) {
    return operationResponse(error);
  }
}
