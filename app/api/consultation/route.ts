type ConsultationRequest = { fullName?: unknown; email?: unknown; businessName?: unknown; phoneNumber?: unknown; url?: unknown; businessChallenge?: unknown; honey?: unknown; turnstileToken?: unknown; submissionId?: unknown; submittedAt?: unknown };
type TurnstileVerification = { success?: boolean; action?: string; hostname?: string; 'error-codes'?: string[] };

const FLODESK_SUBMISSION_URL = 'https://form.flodesk.com/forms/6b1b9ee80ef47052feeb70e0/submit';
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const SUBMISSION_ID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const NOTIFICATION_RECIPIENT = 'adtiyadahal964@gmail.com';

function text(value: unknown, maxLength = 500) { return typeof value === 'string' ? value.trim().slice(0, maxLength) : ''; }
function escapeHtml(value: string) { return value.replace(/[&<>"']/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' })[character] ?? character); }
function row(label: string, value: string) { return value ? `<tr><th style="padding:10px 12px;text-align:left;vertical-align:top;border-bottom:1px solid #e5e7eb">${escapeHtml(label)}</th><td style="padding:10px 12px;border-bottom:1px solid #e5e7eb">${escapeHtml(value)}</td></tr>` : ''; }
function requestHost(request: Request) { return request.headers.get('x-forwarded-host')?.split(',')[0]?.trim() || request.headers.get('host') || ''; }

async function verifyTurnstile(token: string, request: Request) {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret) return { valid: false, status: 503, code: 'captcha-unavailable', message: 'The security check is temporarily unavailable. Please try again shortly.' };
  const body = new URLSearchParams({ secret, response: token, idempotency_key: crypto.randomUUID() });
  const remoteIp = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
  if (remoteIp) body.set('remoteip', remoteIp);
  try {
    const response = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body, signal: AbortSignal.timeout(8_000) });
    const result = await response.json().catch(() => null) as TurnstileVerification | null;
    const expectedHostname = process.env.TURNSTILE_EXPECTED_HOSTNAME || requestHost(request);
    // Cloudflare's documented local test secret deliberately omits hostname and action.
    // This exception is impossible in a production deployment.
    const localTestSecret = process.env.NODE_ENV !== 'production' && secret === '1x0000000000000000000000000000000AA';
    const valid = response.ok && result?.success && (localTestSecret || (result.action === 'consultation' && (!expectedHostname || result.hostname === expectedHostname)));
    if (!valid) {
      const expired = result?.['error-codes']?.includes('timeout-or-duplicate');
      console.warn('Turnstile verification rejected a consultation request.', { status: response.status, errors: result?.['error-codes'], hostname: result?.hostname, action: result?.action });
      return { valid: false, status: 400, code: expired ? 'captcha-expired' : 'captcha-invalid', message: expired ? 'The security check expired. Please complete it again.' : 'We could not verify the security check. Please complete it again.' };
    }
    return { valid: true };
  } catch (error) {
    console.error('Turnstile verification could not be reached.', error instanceof Error ? error.message : 'Unknown verification error');
    return { valid: false, status: 503, code: 'captcha-unavailable', message: 'The security check is temporarily unavailable. Please try again shortly.' };
  }
}

async function forwardToFlodesk(values: Record<string, string>) {
  const response = await fetch(FLODESK_SUBMISSION_URL, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' }, body: new URLSearchParams(values), redirect: 'follow', signal: AbortSignal.timeout(12_000) });
  if (!response.ok) throw new Error(`Flodesk responded with ${response.status}.`);
}

function formatSubmissionDate(submittedAt: string) {
  return new Intl.DateTimeFormat('en-NP', { dateStyle: 'medium', timeStyle: 'medium', timeZone: 'Asia/Kathmandu' }).format(new Date(submittedAt));
}

async function sendNotificationEmail(values: Record<string, string>, submissionId: string, submittedAt: string, fallback = false) {
  const apiKey = process.env.RESEND_API_KEY; const sender = process.env.CONSULTATION_FROM_EMAIL; const emailApiUrl = process.env.RESEND_API_URL || 'https://api.resend.com/emails';
  if (!apiKey || !sender) return false;
  const fallbackNotice = fallback ? '<p style="color:#92400e">Flodesk could not be reached, so this lead was retained by email.</p>' : '';
  const html = `<div style="font-family:Arial,sans-serif;color:#111827;line-height:1.5"><h1 style="font-size:22px">New consultation request</h1>${fallbackNotice}<table style="border-collapse:collapse;width:100%;max-width:680px">${row('Submission date and time', formatSubmissionDate(submittedAt))}${row('Full Name', values.firstName)}${row('Email Address', values.email)}${row('Phone / WhatsApp Number', values['fields.phoneWhatsappNumber'])}${row('Business Name', values['fields.businessName'])}${row('Website or Social Media Link', values['fields.websiteOrSocialMediaLink'])}${row('Business challenge / message', values['fields.brieflyDescribeYourMainBusinessChallenge'])}</table></div>`;
  try {
    const response = await fetch(emailApiUrl, { method: 'POST', headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json', 'Idempotency-Key': `consultation-${fallback ? 'fallback' : 'notification'}-${submissionId}` }, body: JSON.stringify({ from: sender, to: [NOTIFICATION_RECIPIENT], reply_to: values.email, subject: `New consultation request from ${values.firstName}`, html }), signal: AbortSignal.timeout(12_000) });
    if (!response.ok) { console.error('Consultation notification email was rejected.', { status: response.status, providerRequestId: response.headers.get('x-request-id') }); return false; }
    return true;
  } catch (error) { console.error('Consultation notification email failed.', error instanceof Error ? error.message : 'Unknown email error'); return false; }
}

export async function POST(request: Request) {
  let body: ConsultationRequest;
  try {
    if (!request.headers.get('content-type')?.includes('application/json')) return Response.json({ success: false, message: 'Unsupported request format.' }, { status: 415 });
    body = await request.json() as ConsultationRequest;
    if (!body || typeof body !== 'object' || Array.isArray(body)) return Response.json({ success: false, message: 'Invalid submission data.' }, { status: 400 });
  } catch { return Response.json({ success: false, message: 'Invalid submission data.' }, { status: 400 }); }
  const fullName = text(body.fullName, 120); const email = text(body.email, 254).toLowerCase(); const businessName = text(body.businessName, 160); const phoneNumber = text(body.phoneNumber, 40); const url = text(body.url, 500); const businessChallenge = text(body.businessChallenge, 1000); const honey = text(body.honey, 200); const turnstileToken = text(body.turnstileToken, 2048); const submissionId = text(body.submissionId, 36); const submittedAt = text(body.submittedAt, 40);
  if (honey) return Response.json({ success: true });
  const digits = phoneNumber.replace(/\D/g, '');
  if (fullName.length < 2 || !EMAIL_PATTERN.test(email) || digits.length < 7 || digits.length > 15) return Response.json({ success: false, message: 'Please complete all required fields with valid information.' }, { status: 400 });
  if (url) try { const parsed = new URL(url); if (!['http:', 'https:'].includes(parsed.protocol)) throw new Error(); } catch { return Response.json({ success: false, message: 'Please enter a complete website address.' }, { status: 400 }); }
  if (!turnstileToken) return Response.json({ success: false, code: 'captcha-invalid', message: 'Please complete the security check before continuing.' }, { status: 400 });
  if (!SUBMISSION_ID_PATTERN.test(submissionId) || Number.isNaN(Date.parse(submittedAt))) return Response.json({ success: false, message: 'Invalid submission data.' }, { status: 400 });
  const captcha = await verifyTurnstile(turnstileToken, request);
  if (!captcha.valid) return Response.json({ success: false, code: captcha.code, message: captcha.message }, { status: captcha.status });
  const values = { firstName: fullName, email, 'fields.businessName': businessName, 'fields.phoneWhatsappNumber': phoneNumber, 'fields.websiteOrSocialMediaLink': url, 'fields.brieflyDescribeYourMainBusinessChallenge': businessChallenge, confirm_email_address: '' };
  try {
    await forwardToFlodesk(values);
    if (await sendNotificationEmail(values, submissionId, submittedAt)) return Response.json({ success: true });
    return Response.json({ success: false, accepted: true, message: 'Your request was received, but the notification email could not be delivered. Please do not submit it again.' }, { status: 502 });
  }
  catch (error) {
    console.error('Flodesk forwarding failed.', error instanceof Error ? error.message : 'Unknown Flodesk error');
    if (await sendNotificationEmail(values, submissionId, submittedAt, true)) return Response.json({ success: true, fallback: 'email' });
    return Response.json({ success: false, message: 'Your request could not be delivered right now. Please try again in a moment—your details are still here.' }, { status: 502 });
  }
}
