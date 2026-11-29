import { checkOutReservation, operationResponse } from "@/lib/operations";

export async function POST(_: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    return Response.json(await checkOutReservation(id));
  } catch (error) {
    return operationResponse(error);
  }
}
