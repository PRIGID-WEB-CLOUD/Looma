import nodemailer from "nodemailer";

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
  const transporter = nodemailer.createTransport({
    host: params.host,
    port: params.port,
    secure: params.secure,
    auth: {
      user: params.user,
      pass: params.pass,
    },
  });

  const info = await transporter.sendMail({
    from: params.from,
    to: params.to,
    subject: params.subject,
    text: params.text,
    html: params.html,
  });

  if (Array.isArray(info.rejected) && info.rejected.length > 0) {
    return {
      ok: false,
      error: `SMTP server rejected recipient(s): ${info.rejected.join(", ")}`,
    };
  }

  return {
    ok: true,
    messageId: info.messageId,
  };
}
