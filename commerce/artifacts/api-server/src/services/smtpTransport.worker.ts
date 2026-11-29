export interface SmtpDispatchParams {
  host: string;
  port: number;
  user: string;
  pass: string;
  secure: boolean;
  from: string;
  to: string;
  subject: string;
  text: string;
  html: string;
}

export interface SmtpDispatchResult {
  ok: boolean;
  messageId?: string;
  error?: string;
}

export async function sendViaSmtpTransport(
  params: SmtpDispatchParams
): Promise<SmtpDispatchResult> {
  const resendKey = (process.env.RESEND_API_KEY || "").trim();
  if (resendKey) {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${resendKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: params.from,
        to: [params.to],
        subject: params.subject,
        text: params.text,
        html: params.html,
      }),
      signal: AbortSignal.timeout(10_000),
    });
    const data = (await res.json().catch(() => ({}))) as { id?: string; message?: string };
    if (!res.ok) {
      return {
        ok: false,
        error: data?.message || `Resend email API failed (HTTP ${res.status})`,
      };
    }
    return {
      ok: true,
      messageId: data?.id,
    };
  }

  return {
    ok: false,
    error: "Raw SMTP TCP sockets are disabled in Cloudflare Workers; falling back to Firestore /mail queue or RESEND_API_KEY.",
  };
}
