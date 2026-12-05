import { insertRefundEvent } from "@/db/store";

type Body = {
  orderId?: string;
  customerKey?: string;
  amountInr?: number;
  requestedAt?: string;
  paidAt?: string;
  note?: string;
};

// Door three. The shop posts the refund the moment the brand pays the shopper.
// An order alone is not a loss.
export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as Body | null;
  if (
    !body?.orderId ||
    !body.customerKey ||
    !body.requestedAt ||
    !body.paidAt ||
    !body.note ||
    typeof body.amountInr !== "number" ||
    !Number.isFinite(body.amountInr)
  ) {
    return Response.json(
      {
        error:
          "Missing fields. Need orderId, customerKey, amountInr, requestedAt, paidAt, note.",
      },
      { status: 400 },
    );
  }

  const stored = insertRefundEvent({
    orderId: body.orderId,
    customerKey: body.customerKey,
    amountInr: Math.round(body.amountInr),
    requestedAt: body.requestedAt,
    paidAt: body.paidAt,
    note: body.note,
  });

  return Response.json({ stored: true, duplicate: !stored });
}
