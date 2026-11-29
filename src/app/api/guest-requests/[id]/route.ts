import { z } from "zod";
import { operationResponse, updateGuestRequest } from "@/lib/operations";

const inputSchema = z.object({ status: z.enum(["IN_PROGRESS", "COMPLETED"]) });

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const { status } = inputSchema.parse(await request.json());
    return Response.json(await updateGuestRequest(id, status));
  } catch (error) {
    return operationResponse(error);
  }
}
