import "server-only";

const FROM = process.env.EMAIL_FROM ?? "NECTAR <no-reply@nectar.antonella.cloud>";

export type Email = { to: string | string[]; subject: string; html: string; text: string; replyTo?: string };

/**
 * Sends one email through Resend. Never throws: a failed email must not fail an order.
 * Returns false (and logs) when RESEND_API_KEY is missing or Resend refuses the message.
 */
export async function sendEmail(mail: Email): Promise<boolean> {
  const key = process.env.RESEND_API_KEY;
  if (!key) { console.warn("Email skipped: RESEND_API_KEY is not set", mail.subject); return false; }
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: FROM, to: mail.to, subject: mail.subject, html: mail.html, text: mail.text, reply_to: mail.replyTo }),
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) { console.error("Email failed", res.status, await res.text().catch(() => "")); return false; }
    console.log("Email sent", mail.subject);
    return true;
  } catch (e) {
    console.error("Email failed", e);
    return false;
  }
}

export const esc = (s: unknown) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
