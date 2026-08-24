export interface MailMessage {
  to: string;
  subject: string;
  text: string;
}

export interface Mailer {
  send(message: MailMessage): Promise<void>;
}

class ConsoleMailer implements Mailer {
  async send(message: MailMessage): Promise<void> {
    // eslint-disable-next-line no-console
    console.log(
      `\n--- email (console driver) ---\nTo: ${message.to}\nSubject: ${message.subject}\n\n${message.text}\n-------------------------------\n`,
    );
  }
}

class ResendMailer implements Mailer {
  private readonly apiKey: string;
  private readonly from: string;

  constructor(apiKey: string, from: string) {
    this.apiKey = apiKey;
    this.from = from;
  }

  async send(message: MailMessage): Promise<void> {
    const { Resend } = await import("resend");
    const resend = new Resend(this.apiKey);
    await resend.emails.send({ from: this.from, to: message.to, subject: message.subject, text: message.text });
  }
}

export function createMailer(): Mailer {
  const driver = process.env.MAIL_DRIVER ?? "console";
  if (driver === "resend") {
    const apiKey = process.env.RESEND_API_KEY;
    if (!apiKey) throw new Error("MAIL_DRIVER=resend requires RESEND_API_KEY");
    return new ResendMailer(apiKey, process.env.MAIL_FROM ?? "Waxelle by Mahy <hello@waxelle.com>");
  }
  return new ConsoleMailer();
}

export const mailer = createMailer();

// Plain, warm copy in the brand's voice — no exclamation marks, no marketing shouting.

export function orderConfirmationEmail(params: {
  orderNumber: string;
  customerName: string;
  total: string;
  estimatedShipDate: string;
}): MailMessage {
  return {
    to: "",
    subject: `Your order ${params.orderNumber} is in`,
    text: `Hi ${params.customerName},

Thank you for your order. We've started getting it ready.

Order ${params.orderNumber} — ${params.total}
Estimated ship date: ${params.estimatedShipDate}

We pour in small batches, so your candles will be freshly made just for this order. We'll write again the moment it ships.

Warmly,
Waxelle by Mahy`,
  };
}

export function orderShippedEmail(params: { orderNumber: string; customerName: string }): MailMessage {
  return {
    to: "",
    subject: `Order ${params.orderNumber} has shipped`,
    text: `Hi ${params.customerName},

Your order ${params.orderNumber} is on its way.

Thank you for choosing Waxelle. We hope it fills your space with a bit of warmth.

Warmly,
Waxelle by Mahy`,
  };
}

export function reviewApprovedEmail(params: { customerName: string; productName: string }): MailMessage {
  return {
    to: "",
    subject: "Thank you for your review",
    text: `Hi ${params.customerName},

Your review of ${params.productName} is now live on the site. Thank you for taking the time to write it — it means a great deal to a small studio like ours.

Warmly,
Waxelle by Mahy`,
  };
}

export function enquiryAckEmail(params: { name: string }): MailMessage {
  return {
    to: "",
    subject: "We received your enquiry",
    text: `Hi ${params.name},

Thank you for reaching out about a custom order. We read every message ourselves and will reply within a day or two with ideas and pricing.

Warmly,
Waxelle by Mahy`,
  };
}

export function lowStockDigestEmail(params: { items: { name: string; stock: number }[] }): MailMessage {
  const lines = params.items.map((i) => `- ${i.name}: ${i.stock} left`).join("\n");
  return {
    to: "",
    subject: `Low stock — ${params.items.length} item${params.items.length === 1 ? "" : "s"} to pour`,
    text: `Good morning,

These pieces are running low:

${lines}

Worth adding to the next pour day.

Waxelle admin`,
  };
}
