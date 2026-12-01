'use client';

import { ChangeEvent, FormEvent, useEffect, useMemo, useRef, useState } from 'react';

const requiredFields = ['fullName', 'businessName', 'email', 'phoneNumber'] as const;
const turnstileSiteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;

type RequiredFieldName = (typeof requiredFields)[number];
type FieldName = RequiredFieldName | 'url' | 'businessChallenge';
type Errors = Partial<Record<FieldName | 'form', string>>;
type RequiredValues = Record<RequiredFieldName, string>;
type FormStage = 'details' | 'verification';
type VerificationState = 'idle' | 'loading' | 'pending' | 'verified' | 'error' | 'expired';
type TurnstileOptions = { sitekey: string; action: string; theme: 'auto'; size: 'flexible'; callback: (token: string) => void; 'error-callback': () => boolean; 'expired-callback': () => void; 'timeout-callback': () => void };
type TurnstileApi = { render: (container: HTMLElement, options: TurnstileOptions) => string; reset: (widgetId?: string) => void; remove?: (widgetId: string) => void };

declare global { interface Window { turnstile?: TurnstileApi; } }

const initialRequiredValues: RequiredValues = { fullName: '', businessName: '', email: '', phoneNumber: '' };

function OptionalBadge() { return <span className="optional-badge">Optional</span>; }
function FieldError({ name, message }: { name: FieldName; message?: string }) { return message ? <span id={`${name}-error`} role="alert" className="field-error">{message}</span> : null; }

function loadTurnstile() {
  if (window.turnstile) return Promise.resolve(window.turnstile);
  return new Promise<TurnstileApi>((resolve, reject) => {
    const existing = document.getElementById('cloudflare-turnstile') as HTMLScriptElement | null;
    const script = existing ?? document.createElement('script');
    const loaded = () => window.turnstile ? resolve(window.turnstile) : reject(new Error('Turnstile did not initialize.'));
    script.addEventListener('load', loaded, { once: true });
    script.addEventListener('error', () => reject(new Error('Turnstile could not be loaded.')), { once: true });
    if (!existing) {
      script.id = 'cloudflare-turnstile'; script.async = true; script.defer = true;
      script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
      document.head.appendChild(script);
    }
  });
}

export default function CTAForm() {
  const [requiredValues, setRequiredValues] = useState<RequiredValues>(initialRequiredValues);
  const [errors, setErrors] = useState<Errors>({});
  const [stage, setStage] = useState<FormStage>('details');
  const [verificationState, setVerificationState] = useState<VerificationState>('idle');
  const [turnstileToken, setTurnstileToken] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submissionAccepted, setSubmissionAccepted] = useState(false);
  const turnstileContainerRef = useRef<HTMLDivElement>(null);
  const turnstileWidgetIdRef = useRef<string | undefined>(undefined);
  const submissionIdRef = useRef<string | undefined>(undefined);
  const submittedAtRef = useRef<string | undefined>(undefined);
  const completedRequiredFields = useMemo(() => requiredFields.filter((field) => requiredValues[field].trim()).length, [requiredValues]);

  useEffect(() => {
    if (stage !== 'verification' || !turnstileContainerRef.current || !turnstileSiteKey || turnstileWidgetIdRef.current) return;
    let active = true;
    setVerificationState('loading');
    loadTurnstile().then((turnstile) => {
      if (!active || !turnstileContainerRef.current) return;
      turnstileWidgetIdRef.current = turnstile.render(turnstileContainerRef.current, {
        sitekey: turnstileSiteKey, action: 'consultation', theme: 'auto', size: 'flexible',
        callback: (token) => { if (!active) return; setTurnstileToken(token); setVerificationState('verified'); setErrors((current) => ({ ...current, form: undefined })); },
        'expired-callback': () => { if (!active) return; setTurnstileToken(''); setVerificationState('expired'); setErrors((current) => ({ ...current, form: 'The security check expired. Please complete it again.' })); window.turnstile?.reset(turnstileWidgetIdRef.current); },
        'timeout-callback': () => { if (!active) return; setTurnstileToken(''); setVerificationState('pending'); setErrors((current) => ({ ...current, form: 'The security check timed out. Please try it again.' })); turnstile.reset(turnstileWidgetIdRef.current); },
        'error-callback': () => { if (!active) return true; setTurnstileToken(''); setVerificationState('error'); setErrors((current) => ({ ...current, form: 'The security check could not be loaded. Please refresh the page and try again.' })); return true; },
      });
      setVerificationState('pending');
    }).catch(() => { if (!active) return; setVerificationState('error'); setErrors((current) => ({ ...current, form: 'The security check could not be loaded. Please refresh the page and try again.' })); });
    return () => { active = false; };
  }, [stage]);

  useEffect(() => () => { const widgetId = turnstileWidgetIdRef.current; if (widgetId) window.turnstile?.remove?.(widgetId); }, []);

  function clearFieldError(fieldName: FieldName) { setErrors((current) => { if (!current[fieldName] && !current.form) return current; const next = { ...current }; delete next[fieldName]; delete next.form; return next; }); }
  function handleFieldChange(event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) {
    const fieldName = event.currentTarget.dataset.field as FieldName;
    const value = event.currentTarget.value;

    if (requiredFields.includes(fieldName as RequiredFieldName)) {
      setRequiredValues((current) => ({ ...current, [fieldName]: value }));
    }

    clearFieldError(fieldName);
  }
  function handleNativeInvalid(event: FormEvent<HTMLFormElement>) { const field = event.target as HTMLInputElement | HTMLTextAreaElement; const name = field.dataset.field as FieldName | undefined; if (!name) return; const message = field.validity.valueMissing ? 'This field is required.' : field.validity.typeMismatch ? 'Enter a valid value.' : field.validity.tooShort ? 'Please enter at least 2 characters.' : field.validationMessage; setErrors((current) => ({ ...current, [name]: message })); }

  function validateForm(formElement: HTMLFormElement) {
    const formData = new FormData(formElement); const nextErrors: Errors = {};
    const fullName = String(formData.get('firstName') ?? '').trim(); const businessName = String(formData.get('fields.businessName') ?? '').trim(); const email = String(formData.get('email') ?? '').trim(); const phoneNumber = String(formData.get('fields.phoneWhatsappNumber') ?? '').trim(); const url = String(formData.get('fields.websiteOrSocialMediaLink') ?? '').trim();
    if (fullName.length < 2) nextErrors.fullName = 'Enter your full name.';
    if (businessName.length < 2) nextErrors.businessName = 'Enter your business name.';
    if (!email) nextErrors.email = 'Enter your email address.'; else if (!/^\S+@\S+\.\S+$/.test(email)) nextErrors.email = 'Enter a valid email address.';
    const digits = phoneNumber.replace(/\D/g, ''); if (!phoneNumber) nextErrors.phoneNumber = 'Enter your phone or WhatsApp number.'; else if (digits.length < 7 || digits.length > 15) nextErrors.phoneNumber = 'Enter a valid number with your country code.';
    if (url) try { const parsed = new URL(url); if (!['http:', 'https:'].includes(parsed.protocol)) throw new Error(); } catch { nextErrors.url = 'Use a complete address beginning with http:// or https://.'; }
    setErrors(nextErrors); return { formData, nextErrors };
  }
  function focusFirstInvalid(form: HTMLFormElement, nextErrors: Errors) { const name = Object.keys(nextErrors)[0] as FieldName | undefined; if (!name) return false; window.requestAnimationFrame(() => form.querySelector<HTMLElement>(`[data-field="${name}"]`)?.focus()); return true; }
  function resetVerification(message: string) { setTurnstileToken(''); setVerificationState('pending'); window.turnstile?.reset(turnstileWidgetIdRef.current); setErrors((current) => ({ ...current, form: message })); }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (submitting || submissionAccepted) return;
    const form = event.currentTarget; const { formData, nextErrors } = validateForm(form); if (focusFirstInvalid(form, nextErrors)) return;
    if (stage === 'details') { if (!turnstileSiteKey) { setErrors({ form: 'The security check is not configured yet. Please try again shortly.' }); return; } setStage('verification'); setErrors({}); return; }
    if (!turnstileToken || verificationState !== 'verified') { setErrors({ form: 'Please complete the security check before continuing.' }); return; }
    setSubmitting(true); setErrors({});
    try {
      submissionIdRef.current ??= crypto.randomUUID();
      submittedAtRef.current ??= new Date().toISOString();
      const response = await fetch('/api/consultation', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ fullName: formData.get('firstName'), businessName: formData.get('fields.businessName'), email: formData.get('email'), phoneNumber: formData.get('fields.phoneWhatsappNumber'), url: formData.get('fields.websiteOrSocialMediaLink'), businessChallenge: formData.get('fields.anythingYouWantToSay'), honey: formData.get('confirm_email_address'), turnstileToken, submissionId: submissionIdRef.current, submittedAt: submittedAtRef.current }) });
      const result = await response.json().catch(() => null) as { success?: boolean; accepted?: boolean; message?: string; code?: string } | null;
      if (!response.ok || !result?.success) { if (result?.accepted) { setSubmissionAccepted(true); setErrors({ form: result.message ?? 'Your request was received, but the email notification could not be delivered. Please do not submit it again.' }); } else if (result?.code === 'captcha-expired' || result?.code === 'captcha-invalid') resetVerification(result.message ?? 'The security check expired. Please complete it again.'); else setErrors({ form: result?.message ?? 'Your request could not be sent. Please try again shortly—your details are still here.' }); return; }
      window.location.assign('/thank-you/');
    } catch { setErrors({ form: 'Your request could not be sent. Please check your connection and try again—your details are still here.' }); }
    finally { setSubmitting(false); }
  }

  return <div className="consultation-form-shimmer"><form onInvalidCapture={handleNativeInvalid} onSubmit={handleSubmit} className="landing-consultation-form" aria-busy={submitting}>
    <div className="form-progress"><p>Fields marked <span className="text-red-500">*</span> are required.</p><p aria-live="polite">{completedRequiredFields} of {requiredFields.length} required fields complete</p></div>
    <div className="consultation-field-grid">
      <label className="consultation-field consultation-field-half"><span className="field-label">Full Name <span className="text-red-500">*</span></span><input className="field" name="firstName" data-field="fullName" type="text" autoComplete="name" minLength={2} placeholder="Enter your full name" required onChange={handleFieldChange} aria-invalid={Boolean(errors.fullName)} aria-describedby={errors.fullName ? 'fullName-error' : undefined} /><FieldError name="fullName" message={errors.fullName} /></label>
      <label className="consultation-field consultation-field-half"><span className="field-label">Business Name <span className="text-red-500">*</span></span><input className="field" name="fields.businessName" data-field="businessName" type="text" autoComplete="organization" minLength={2} placeholder="Enter your business name" required onChange={handleFieldChange} aria-invalid={Boolean(errors.businessName)} aria-describedby={errors.businessName ? 'businessName-error' : undefined} /><FieldError name="businessName" message={errors.businessName} /></label>
      <label className="consultation-field"><span className="field-label">Email Address <span className="text-red-500">*</span></span><input className="field" name="email" data-field="email" type="email" autoComplete="email" placeholder="you@example.com" required onChange={handleFieldChange} aria-invalid={Boolean(errors.email)} aria-describedby={errors.email ? 'email-error' : undefined} /><FieldError name="email" message={errors.email} /></label>
      <label className="consultation-field"><span className="field-label">Phone / WhatsApp Number <span className="text-red-500">*</span></span><input className="field" name="fields.phoneWhatsappNumber" data-field="phoneNumber" type="tel" autoComplete="tel" inputMode="tel" pattern="[0-9+()\\s-]{7,}" placeholder="+977 98XXXXXXXX" required onChange={handleFieldChange} aria-invalid={Boolean(errors.phoneNumber)} aria-describedby={errors.phoneNumber ? 'phoneNumber-help phoneNumber-error' : 'phoneNumber-help'} /><span id="phoneNumber-help" className="field-help">Include your country code.</span><FieldError name="phoneNumber" message={errors.phoneNumber} /></label>
      <label className="consultation-field"><span className="field-label flex-wrap gap-2">Website or Social Media Link <OptionalBadge /></span><input className="field" name="fields.websiteOrSocialMediaLink" data-field="url" type="url" inputMode="url" placeholder="https://yourwebsite.com" onChange={handleFieldChange} aria-invalid={Boolean(errors.url)} aria-describedby={errors.url ? 'url-help url-error' : 'url-help'} /><span id="url-help" className="field-help">Share a website or social profile if available.</span><FieldError name="url" message={errors.url} /></label>
      <label className="consultation-field"><span className="field-label flex-wrap gap-2">Briefly Describe Your Main Business Challenge <OptionalBadge /></span><textarea className="field field-textarea" name="fields.anythingYouWantToSay" data-field="businessChallenge" rows={3} maxLength={1000} placeholder="Tell me briefly what is getting in the way of your business growth" onChange={handleFieldChange} aria-describedby="businessChallenge-help" /><span id="businessChallenge-help" className="field-help">A short overview is enough—we can discuss the details during the call.</span></label>
    </div>
    <input type="text" name="confirm_email_address" className="hidden" tabIndex={-1} autoComplete="off" aria-hidden="true" />
    {stage === 'verification' && <section className="turnstile-step" aria-labelledby="security-check-heading"><div><p id="security-check-heading" className="turnstile-title">Security check</p><p className="turnstile-copy">Complete this quick verification to protect your request.</p></div><div ref={turnstileContainerRef} className="turnstile-widget" aria-live="polite" />{verificationState === 'loading' && <p className="turnstile-status">Loading security check…</p>}{verificationState === 'verified' && <p className="turnstile-status turnstile-status-success">Security check complete. You can now send your request.</p>}</section>}
    {errors.form && <p role="alert" className="form-error-message">{errors.form}</p>}
    {stage === 'details' ? <button type="submit" disabled={submitting || submissionAccepted} className="primary-button consultation-submit">Book My Free Consultation</button> : verificationState === 'verified' ? <button type="submit" disabled={submitting || submissionAccepted} className="primary-button consultation-submit">{submitting ? 'Sending Your Request…' : submissionAccepted ? 'Request Received' : 'Confirm & Continue'}</button> : null}
    <p className="form-privacy-note">Your information will only be used to respond to your consultation request.</p>
  </form></div>;
}
