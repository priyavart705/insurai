import { insertOrderEvent } from "@/db/store";

type Body = {
  orderId?: string;
  customerKey?: string;
  item?: string;
  amountInr?: number;
  placedAt?: string;
};

// Door two. The shop posts the order the moment it is placed.
export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as Body | null;
  if (
    !body?.orderId ||
    !body.customerKey ||
    !body.item ||
    !body.placedAt ||
    typeof body.amountInr !== "number" ||
    !Number.isFinite(body.amountInr)
  ) {
    return Response.json(
      {
        error:
          "Missing fields. Need orderId, customerKey, item, amountInr, placedAt.",
      },
      { status: 400 },
    );
  }

  const stored = insertOrderEvent({
    orderId: body.orderId,
    customerKey: body.customerKey,
    item: body.item,
    amountInr: Math.round(body.amountInr),
    placedAt: body.placedAt,
  });

  return Response.json({ stored: true, duplicate: !stored });
}
