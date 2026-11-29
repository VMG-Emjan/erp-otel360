import { checkInReservation, operationResponse } from "@/lib/operations";

export async function POST(_: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    return Response.json(await checkInReservation(id));
  } catch (error) {
    return operationResponse(error);
  }
}
