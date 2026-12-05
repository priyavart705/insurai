import { insertBotEvent } from "@/db/store";

type Body = {
  conversationId?: string;
  customerKey?: string;
  sku?: string;
  message?: {
    id?: string;
    at?: string;
    actor?: string | null;
    from?: string;
    text?: string;
  };
};

// Door one. The bot tool posts every line the moment it is shown.
export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as Body | null;
  const message = body?.message;
  const from =
    message?.from === "shopper" || message?.from === "bot" || message?.from === "teammate"
      ? message.from
      : null;
  if (
    !body?.conversationId ||
    !body.customerKey ||
    !body.sku ||
    !message?.id ||
    !message.at ||
    !from ||
    !message.text
  ) {
    return Response.json(
      {
        error:
          "Missing fields. Need conversationId, customerKey, sku, and a message with id, at, from, text.",
      },
      { status: 400 },
    );
  }

  const actor =
    message.actor === "bot" || message.actor === "human" ? message.actor : null;
  const stored = insertBotEvent({
    conversationId: body.conversationId,
    customerKey: body.customerKey,
    sku: body.sku,
    message: {
      id: message.id,
      at: message.at,
      actor,
      from,
      text: message.text,
    },
  });

  return Response.json({ stored: true, duplicate: !stored });
}
