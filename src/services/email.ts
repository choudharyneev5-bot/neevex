export interface LeadEmailPayload {
  fullName: string;
  email: string;
  phone: string;
  businessName: string;
  service: string;
  budget: string;
  projectDescription: string;
}

export interface EmailDispatchResult {
  configured: boolean;
  agencyEmailSent: boolean;
  customerEmailSent: boolean;
  message: string;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

async function sendViaResend(params: {
  apiKey: string;
  from: string;
  to: string;
  subject: string;
  html: string;
}): Promise<{ ok: boolean; error?: string }> {
  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${params.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: params.from,
        to: [params.to],
        subject: params.subject,
        html: params.html,
      }),
    });

    if (!response.ok) {
      const body = await response.text();
      return { ok: false, error: `Resend HTTP ${response.status}: ${body}` };
    }
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Network error' };
  }
}

export async function dispatchLeadNotificationEmails(
  lead: LeadEmailPayload,
  agencyName: string,
  configuredContactEmail?: string
): Promise<EmailDispatchResult> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const adminEmail = (configuredContactEmail || process.env.ADMIN_EMAIL || '').trim();
  const fromEmail = (process.env.RESEND_FROM_EMAIL || 'NEEVEX <onboarding@resend.dev>').trim();

  if (!apiKey) {
    return {
      configured: false,
      agencyEmailSent: false,
      customerEmailSent: false,
      message: 'Lead saved to database. Email notifications are skipped because RESEND_API_KEY is not configured.',
    };
  }

  let agencyEmailSent = false;
  let customerEmailSent = false;
  const errors: string[] = [];

  if (adminEmail) {
    const adminHtml = `
      <div style="font-family:sans-serif;max-width:600px;margin:0 auto;color:#202938;">
        <h2 style="color:#10172A;margin-bottom:16px;">New Inquiry Received — ${escapeHtml(agencyName)}</h2>
        <p><strong>Full Name:</strong> ${escapeHtml(lead.fullName)}</p>
        <p><strong>Email:</strong> ${escapeHtml(lead.email)}</p>
        <p><strong>Phone:</strong> ${escapeHtml(lead.phone)}</p>
        <p><strong>Business:</strong> ${escapeHtml(lead.businessName || 'Not provided')}</p>
        <p><strong>Service:</strong> ${escapeHtml(lead.service)}</p>
        <p><strong>Budget:</strong> ${escapeHtml(lead.budget)}</p>
        <p><strong>Project Details:</strong></p>
        <p style="background:#F5F7FB;padding:12px;border-radius:6px;white-space:pre-wrap;">${escapeHtml(lead.projectDescription)}</p>
      </div>
    `;

    const res = await sendViaResend({
      apiKey,
      from: fromEmail,
      to: adminEmail,
      subject: `New Inquiry: ${lead.fullName} (${lead.service})`,
      html: adminHtml,
    });
    if (res.ok) {
      agencyEmailSent = true;
    } else if (res.error) {
      errors.push(`Agency email: ${res.error}`);
    }
  } else {
    errors.push('No agency contact email configured (ADMIN_EMAIL or Site Settings).');
  }

  const customerHtml = `
    <div style="font-family:sans-serif;max-width:600px;margin:0 auto;color:#202938;">
      <h2 style="color:#10172A;">Thank you for contacting ${escapeHtml(agencyName)}</h2>
      <p>Hi ${escapeHtml(lead.fullName)},</p>
      <p>We have received your inquiry regarding <strong>${escapeHtml(lead.service)}</strong>. Our strategy team is reviewing your project brief and will respond shortly.</p>
      <p style="color:#475569;font-size:14px;">Submitted details: Budget ${escapeHtml(lead.budget)} · ${escapeHtml(lead.businessName || 'Individual Inquiry')}</p>
      <p style="margin-top:24px;">Best regards,<br/><strong>${escapeHtml(agencyName)}</strong></p>
    </div>
  `;

  const ackRes = await sendViaResend({
    apiKey,
    from: fromEmail,
    to: lead.email,
    subject: `We received your inquiry — ${agencyName}`,
    html: customerHtml,
  });

  if (ackRes.ok) {
    customerEmailSent = true;
  } else if (ackRes.error) {
    errors.push(`Customer confirmation: ${ackRes.error}`);
  }

  if (errors.length > 0) {
    console.warn('Email notification partial/failed:', errors.join(' | '));
  }

  return {
    configured: true,
    agencyEmailSent,
    customerEmailSent,
    message:
      agencyEmailSent && customerEmailSent
        ? 'Lead saved and confirmation emails sent.'
        : errors.length > 0
          ? `Lead saved. Email delivery notice: ${errors.join(' ')}`
          : 'Lead saved.',
  };
}
