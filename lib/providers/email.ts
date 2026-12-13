import { isDemoMode } from "@/lib/providers/supabase";
import { recordAuditLog } from "@/lib/supabase/audit";

export type EmailTemplateKind =
  | "team_invite"
  | "interview_invite"
  | "report_share"
  | "offer";

export type EmailPayload =
  | {
      template: "team_invite";
      workspaceId: string;
      actorId: string | null;
      entityId: string;
      to: string;
      workspaceName: string;
      role: string;
      inviteUrl: string;
      expiresAt: string;
    }
  | {
      template: "interview_invite";
      workspaceId: string;
      actorId: string | null;
      entityId: string;
      to: string;
      workspaceName: string;
      candidateName: string;
      roleTitle: string;
      interviewUrl: string;
      expiresAt: string;
      isReminder?: boolean;
    }
  | {
      template: "report_share";
      workspaceId: string;
      actorId: string | null;
      entityId: string;
      to: string;
      workspaceName: string;
      candidateName: string;
      roleTitle: string;
      shareUrl: string;
      expiresAt: string;
    }
  | {
      template: "offer";
      workspaceId: string;
      actorId: string | null;
      entityId: string;
      to: string;
      workspaceName: string;
      candidateName: string;
      roleTitle: string;
      offerTitle: string;
      compensation: string;
    };

export type EmailSendResult = {
  ok: boolean;
  mode: "sent" | "demo-log" | "log-only" | "failed";
  provider: string;
  to: string;
  subject: string;
  html: string;
  text: string;
  messageId?: string;
  error?: string;
  retryable: boolean;
};

export function getEmailProviderConfig(): {
  configured: boolean;
  provider: string;
  from: string;
} {
  const resendKey = (process.env.RESEND_API_KEY ?? "").trim();
  const genericKey = (process.env.EMAIL_API_KEY ?? "").trim();
  const rawProvider = (process.env.EMAIL_PROVIDER ?? "").trim().toLowerCase();
  const apiKey = resendKey || genericKey;
  const provider = rawProvider || (resendKey ? "resend" : "log-only");
  const from = (process.env.EMAIL_FROM ?? "").trim() || "BrieflyPicked <onboarding@resend.dev>";
  return {
    configured: Boolean(apiKey),
    provider: apiKey ? provider : "log-only",
    from,
  };
}

export function redactTokenInUrl(url: string): string {
  return url.replace(/\/(invite|interview|report)\/[^/?#\s]+/g, "/$1/[redacted]");
}

function escapeHtml(input: string): string {
  return input
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function formatExpiry(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toUTCString();
}

function wrapEmailLayout(args: {
  eyebrow: string;
  heading: string;
  bodyHtml: string;
  ctaLabel?: string;
  ctaUrl?: string;
  footnote?: string;
}): string {
  const ctaBlock =
    args.ctaLabel && args.ctaUrl
      ? `<p style="margin:24px 0 0;"><a href="${escapeHtml(args.ctaUrl)}" style="display:inline-block;background:#1D4E89;color:#FFFFFF;text-decoration:none;font-weight:600;font-size:14px;padding:11px 20px;border-radius:8px;">${escapeHtml(args.ctaLabel)}</a></p>`
      : "";
  const footBlock = args.footnote
    ? `<p style="margin:20px 0 0;font-size:12px;color:#5B6472;line-height:1.5;">${escapeHtml(args.footnote)}</p>`
    : "";

  return `<!doctype html>
<html>
  <body style="margin:0;padding:32px 16px;background:#F7F8FA;color:#0B1220;font-family:Inter,-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;margin:0 auto;border:1px solid #E4E7EC;border-radius:12px;background:#FFFFFF;">
      <tr>
        <td style="padding:28px 28px 24px;">
          <div style="font-size:16px;font-weight:700;color:#0B1220;letter-spacing:-0.02em;">
            BrieflyPicked
          </div>
          <div style="margin-top:18px;font-size:12px;font-weight:600;color:#1D4E89;">
            ${escapeHtml(args.eyebrow)}
          </div>
          <h1 style="margin:6px 0 12px;font-family:Manrope,Inter,sans-serif;font-size:20px;font-weight:700;line-height:1.3;color:#0B1220;">
            ${escapeHtml(args.heading)}
          </h1>
          <div style="font-size:14px;line-height:1.6;color:#0B1220;">
            ${args.bodyHtml}
          </div>
          ${ctaBlock}
          ${footBlock}
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

export function renderEmailTemplate(payload: EmailPayload): {
  subject: string;
  html: string;
  text: string;
} {
  if (payload.template === "team_invite") {
    const expiry = formatExpiry(payload.expiresAt);
    const subject = `BrieflyPicked — You're invited to ${payload.workspaceName}`;
    const bodyHtml = `<p style="margin:0;">You have been invited to join <strong>${escapeHtml(payload.workspaceName)}</strong> on BrieflyPicked as <strong>${escapeHtml(payload.role)}</strong>.</p><p style="margin:12px 0 0;">This invite link expires on <strong>${escapeHtml(expiry)}</strong>.</p>`;
    const html = wrapEmailLayout({
      eyebrow: "Team invitation",
      heading: `Join ${payload.workspaceName}`,
      bodyHtml,
      ctaLabel: "Accept workspace invite",
      ctaUrl: payload.inviteUrl,
      footnote: `Link expires on ${expiry}. Sent by BrieflyPicked on behalf of ${payload.workspaceName}.`,
    });
    const text = `BrieflyPicked — Join ${payload.workspaceName} as ${payload.role}. Accept invite: ${payload.inviteUrl}. Expires: ${expiry}.`;
    return { subject, html, text };
  }

  if (payload.template === "interview_invite") {
    const expiry = formatExpiry(payload.expiresAt);
    const subject = payload.isReminder
      ? `BrieflyPicked — Reminder: ${payload.roleTitle} technical interview`
      : `BrieflyPicked — Technical interview invitation for ${payload.roleTitle}`;
    const bodyHtml = `<p style="margin:0;">Hi ${escapeHtml(payload.candidateName)},</p><p style="margin:12px 0 0;">${
      payload.isReminder ? "This is a reminder for your" : "You are invited to complete your"
    } technical interview for <strong>${escapeHtml(payload.roleTitle)}</strong> with <strong>${escapeHtml(payload.workspaceName)}</strong>.</p><p style="margin:12px 0 0;">This private guest link expires on <strong>${escapeHtml(expiry)}</strong>.</p>`;
    const html = wrapEmailLayout({
      eyebrow: payload.isReminder ? "Interview reminder" : "Technical interview",
      heading: `${payload.roleTitle} — ${payload.workspaceName}`,
      bodyHtml,
      ctaLabel: "Open interview room",
      ctaUrl: payload.interviewUrl,
      footnote: `Link expires on ${expiry}. No account is required.`,
    });
    const text = `BrieflyPicked — Hi ${payload.candidateName}, open your ${payload.roleTitle} interview for ${payload.workspaceName}: ${payload.interviewUrl}. Link expires: ${expiry}.`;
    return { subject, html, text };
  }

  if (payload.template === "report_share") {
    const expiry = formatExpiry(payload.expiresAt);
    const subject = `BrieflyPicked — Candidate report shared: ${payload.candidateName}`;
    const bodyHtml = `<p style="margin:0;"><strong>${escapeHtml(payload.workspaceName)}</strong> shared an evidence-based evaluation report for <strong>${escapeHtml(payload.candidateName)}</strong> (${escapeHtml(payload.roleTitle)}).</p><p style="margin:12px 0 0;">This read-only report link expires on <strong>${escapeHtml(expiry)}</strong>.</p>`;
    const html = wrapEmailLayout({
      eyebrow: "Shared evaluation report",
      heading: `${payload.candidateName} — ${payload.roleTitle}`,
      bodyHtml,
      ctaLabel: "View candidate report",
      ctaUrl: payload.shareUrl,
      footnote: `Link expires on ${expiry}. Only this report is accessible via this link.`,
    });
    const text = `BrieflyPicked — Evaluation report for ${payload.candidateName} (${payload.roleTitle}) from ${payload.workspaceName}: ${payload.shareUrl}. Link expires: ${expiry}.`;
    return { subject, html, text };
  }

  const subject = `BrieflyPicked — Offer from ${payload.workspaceName}: ${payload.offerTitle}`;
  const bodyHtml = `<p style="margin:0;">Hi ${escapeHtml(payload.candidateName)},</p><p style="margin:12px 0 0;"><strong>${escapeHtml(payload.workspaceName)}</strong> has sent you an offer for <strong>${escapeHtml(payload.roleTitle)}</strong> (${escapeHtml(payload.offerTitle)}).</p><p style="margin:12px 0 0;">Compensation: <strong>${escapeHtml(payload.compensation)}</strong>.</p>`;
  const html = wrapEmailLayout({
    eyebrow: "Offer letter",
    heading: `${payload.offerTitle} — ${payload.workspaceName}`,
    bodyHtml,
    footnote: `Sent by BrieflyPicked on behalf of ${payload.workspaceName}.`,
  });
  const text = `BrieflyPicked — Hi ${payload.candidateName}, ${payload.workspaceName} sent an offer for ${payload.roleTitle} (${payload.offerTitle}, ${payload.compensation}).`;
  return { subject, html, text };
}

export async function sendTemplatedEmail(payload: EmailPayload): Promise<EmailSendResult> {
  const rendered = renderEmailTemplate(payload);
  const config = getEmailProviderConfig();
  const demo = isDemoMode();
  const redactedText = redactTokenInUrl(rendered.text);

  if (demo || !config.configured) {
    const mode = demo ? "demo-log" : "log-only";
    const label = demo ? "[DEMO EMAIL]" : "[LOG-ONLY EMAIL]";
    console.info(`${label} to=${payload.to} subject="${rendered.subject}" body="${redactedText}"`);
    await recordAuditLog({
      workspaceId: payload.workspaceId,
      actorId: payload.actorId,
      action: demo ? "email.demo_logged" : "email.logged_only",
      entityType: payload.template,
      entityId: payload.entityId,
      metadata: {
        to: payload.to,
        subject: rendered.subject,
        mode,
        redactedPreview: redactedText,
      },
    });
    return {
      ok: true,
      mode,
      provider: config.provider,
      to: payload.to,
      subject: rendered.subject,
      html: rendered.html,
      text: rendered.text,
      retryable: false,
    };
  }

  try {
    const apiKey = (process.env.RESEND_API_KEY ?? process.env.EMAIL_API_KEY ?? "").trim();
    if (config.provider !== "resend") {
      throw new Error(`Unsupported EMAIL_PROVIDER "${config.provider}".`);
    }
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: config.from,
        to: [payload.to],
        subject: rendered.subject,
        html: rendered.html,
        text: rendered.text,
      }),
    });
    const resJson = (await res.json().catch(() => ({}))) as { id?: string; message?: string };
    if (!res.ok) {
      throw new Error(resJson.message ?? `Email provider failed (${res.status})`);
    }
    console.info(`[EMAIL SENT] template=${payload.template} to=${payload.to} id=${resJson.id ?? "none"}`);
    await recordAuditLog({
      workspaceId: payload.workspaceId,
      actorId: payload.actorId,
      action: "email.sent",
      entityType: payload.template,
      entityId: payload.entityId,
      metadata: {
        to: payload.to,
        subject: rendered.subject,
        provider: config.provider,
        messageId: resJson.id ?? null,
      },
    });
    return {
      ok: true,
      mode: "sent",
      provider: config.provider,
      to: payload.to,
      subject: rendered.subject,
      html: rendered.html,
      text: rendered.text,
      messageId: resJson.id,
      retryable: false,
    };
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : "Email send failed";
    console.error(`[EMAIL FAILED] to=${payload.to} subject="${rendered.subject}" error="${errorMsg}"`);
    await recordAuditLog({
      workspaceId: payload.workspaceId,
      actorId: payload.actorId,
      action: "email.failed",
      entityType: payload.template,
      entityId: payload.entityId,
      metadata: {
        to: payload.to,
        subject: rendered.subject,
        provider: config.provider,
        error: errorMsg,
        retryable: true,
      },
    });
    return {
      ok: false,
      mode: "failed",
      provider: config.provider,
      to: payload.to,
      subject: rendered.subject,
      html: rendered.html,
      text: rendered.text,
      error: errorMsg,
      retryable: true,
    };
  }
}
