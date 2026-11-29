import { z } from "zod";
import { operationResponse, resetDemoData } from "@/lib/operations";

const inputSchema = z.object({ confirmation: z.literal("RESET_DEMO") });

export async function POST(request: Request) {
  try {
    inputSchema.parse(await request.json());
    await resetDemoData();
    return Response.json({ reset: true, replyText: "Otel360 başlangıç senaryosuna döndürüldü." });
  } catch (error) {
    return operationResponse(error);
  }
}
