import { createHash, timingSafeEqual } from 'node:crypto';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const NOTIFICATION_RECIPIENT = 'adtiyadahal964@gmail.com';
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type ZapierLead = {
  subscriberId?: unknown;
  firstName?: unknown;
  email?: unknown;
  businessName?: unknown;
  phoneNumber?: unknown;
  websiteOrSocialMediaLink?: unknown;
  businessChallenge?: unknown;
  submittedAt?: unknown;
};

type NormalizedLead = {
  firstName: string;
  email: string;
  businessName: string;
  phoneNumber: string;
  websiteOrSocialMediaLink: string;
  businessChallenge: string;
  submittedAt: string;
};

function readText(value: unknown, maximumLength = 500) {
  return typeof value === 'string' ? value.trim().slice(0, maximumLength) : '';
}

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' })[character] ?? character);
}

function safeEqual(value: string, expected: string) {
  const valueBuffer = Buffer.from(value);
  const expectedBuffer = Buffer.from(expected);
  return valueBuffer.length === expectedBuffer.length && timingSafeEqual(valueBuffer, expectedBuffer);
}

function hasValidAuthorization(request: Request, secret: string) {
  const authorization = request.headers.get('authorization');
  if (!authorization?.startsWith('Bearer ')) return false;
  return safeEqual(authorization.slice('Bearer '.length), secret);
}

function detailRow(label: string, value: string) {
  if (!value) return '';
  return `<tr><th style="padding:10px 12px;text-align:left;vertical-align:top;border-bottom:1px solid #e5e7eb">${escapeHtml(label)}</th><td style="padding:10px 12px;border-bottom:1px solid #e5e7eb;white-space:pre-wrap">${escapeHtml(value)}</td></tr>`;
}

function notificationHtml(lead: NormalizedLead) {
  return `<div style="font-family:Arial,sans-serif;color:#111827;line-height:1.5"><h1 style="font-size:22px">New Free Consultation request</h1><table style="border-collapse:collapse;width:100%;max-width:680px">${detailRow('Name', lead.firstName)}${detailRow('Email address', lead.email)}${detailRow('Phone / WhatsApp number', readText(lead.phoneNumber))}${detailRow('Business name', readText(lead.businessName))}${detailRow('Website or social media link', readText(lead.websiteOrSocialMediaLink))}${detailRow('Business challenge', readText(lead.businessChallenge, 1000))}${detailRow('Submitted at', readText(lead.submittedAt))}</table></div>`;
}

export async function POST(request: Request) {
  const webhookSecret = process.env.ZAPIER_WEBHOOK_SECRET;
  const resendApiKey = process.env.RESEND_API_KEY;
  const sender = process.env.CONSULTATION_FROM_EMAIL;

  if (!webhookSecret || !resendApiKey || !sender) {
    console.error('Flodesk notification is missing required server configuration.');
    return Response.json({ success: false, message: 'Notification service is unavailable.' }, { status: 503 });
  }

  if (!hasValidAuthorization(request, webhookSecret)) {
    return Response.json({ success: false, message: 'Unauthorized.' }, { status: 401 });
  }

  let payload: ZapierLead;
  try {
    if (!request.headers.get('content-type')?.includes('application/json')) {
      return Response.json({ success: false, message: 'Unsupported request format.' }, { status: 415 });
    }
    payload = await request.json() as ZapierLead;
  } catch {
    return Response.json({ success: false, message: 'Invalid notification data.' }, { status: 400 });
  }

  const subscriberId = readText(payload.subscriberId, 200);
  const firstName = readText(payload.firstName, 160);
  const email = readText(payload.email, 254).toLowerCase();

  if (!subscriberId || !firstName || !EMAIL_PATTERN.test(email)) {
    return Response.json({ success: false, message: 'Invalid notification data.' }, { status: 400 });
  }

  const idempotencyKey = `flodesk-consultation-${createHash('sha256').update(subscriberId).digest('hex')}`;
  const lead: NormalizedLead = {
    firstName,
    email,
    businessName: readText(payload.businessName, 160),
    phoneNumber: readText(payload.phoneNumber, 80),
    websiteOrSocialMediaLink: readText(payload.websiteOrSocialMediaLink, 500),
    businessChallenge: readText(payload.businessChallenge, 1000),
    submittedAt: readText(payload.submittedAt, 100),
  };
  const emailPayload = {
    from: sender,
    to: [NOTIFICATION_RECIPIENT],
    reply_to: email,
    subject: `New consultation request from ${firstName}`,
    html: notificationHtml(lead),
  };

  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${resendApiKey}`,
        'Content-Type': 'application/json',
        'Idempotency-Key': idempotencyKey,
      },
      body: JSON.stringify(emailPayload),
      signal: AbortSignal.timeout(12_000),
    });

    if (!response.ok) {
      console.error('Resend rejected a Flodesk notification.', { status: response.status });
      return Response.json({ success: false, message: 'Notification delivery failed.' }, { status: 502 });
    }

    return Response.json({ success: true });
  } catch (error) {
    console.error('Resend could not be reached for a Flodesk notification.', error instanceof Error ? error.message : 'Unknown error');
    return Response.json({ success: false, message: 'Notification delivery failed.' }, { status: 502 });
  }
}
