export interface EmailSendResult {
  sent: boolean;
  configured: boolean;
  provider: "resend" | "unconfigured";
  reason?: string;
}

export function isEmailConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY?.trim() && process.env.EMAIL_FROM?.trim());
}

export async function sendTransactionalEmail(params: {
  to: string;
  subject: string;
  text: string;
}): Promise<EmailSendResult> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from = process.env.EMAIL_FROM?.trim();

  if (!apiKey || !from) {
    return {
      sent: false,
      configured: false,
      provider: "unconfigured",
      reason: "RESEND_API_KEY or EMAIL_FROM not configured",
    };
  }

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [params.to],
        subject: params.subject,
        text: params.text,
      }),
      signal: AbortSignal.timeout(5000),
    });

    if (!res.ok) {
      return {
        sent: false,
        configured: true,
        provider: "resend",
        reason: `Resend HTTP ${res.status}`,
      };
    }

    return { sent: true, configured: true, provider: "resend" };
  } catch (err) {
    return {
      sent: false,
      configured: true,
      provider: "resend",
      reason: err instanceof Error ? err.message : "Email request failed",
    };
  }
}
