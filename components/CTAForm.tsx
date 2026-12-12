'use client';

import { useEffect } from 'react';

const FLODESK_FORM_ID = '6b1c48608404649470300fb4';
const FLODESK_FORM_ACTION = `https://form.flodesk.com/forms/${FLODESK_FORM_ID}/submit`;
const FLODESK_CONFIG = 'eyJ0cmlnZ2VyIjp7Im1vZGUiOiJpbW1lZGlhdGVseSIsInZhbHVlIjowfSwib25TdWNjZXNzIjp7Im1vZGUiOiJyZWRpcmVjdCIsIm1lc3NhZ2UiOiIiLCJyZWRpcmVjdFVybCI6Imh0dHBzOi8vaW5xdWlyeS5hYWRpdHlhZGFoYWwxLmNvbS5ucC90aGFuay15b3UvIn0sImNvaSI6ZmFsc2UsInNob3dGb3JSZXR1cm5WaXNpdG9ycyI6dHJ1ZSwibm90aWZpY2F0aW9uIjpmYWxzZSwiZ2RwciI6eyJhY2NlcHRzTWFya2V0aW5nIjpmYWxzZSwicHJpdmFjeVBvbGljeSI6eyJlbmFibGVkIjpmYWxzZSwibWFuZGF0b3J5IjpmYWxzZX19LCJ0cmFja2luZ0NvbmZpZyI6eyJtZXRhUGl4ZWxJZCI6IiIsImNvb2tpZUJhbm5lckVuYWJsZWQiOmZhbHNlLCJnb29nbGVBbmFseXRpY3NJZCI6IiJ9fQ==';

type FlodeskQueue = ((command: string, options: { formId: string; rootEl: string }) => void) & {
  q?: unknown[][];
};

declare global {
  interface Window {
    fd?: FlodeskQueue;
    FlodeskObject?: string;
  }
}

function OptionalBadge() {
  return <span className="optional-badge">Optional</span>;
}

function ensureFlodeskLoader() {
  if (window.fd) return;

  const queue: FlodeskQueue = (command, options) => {
    queue.q ??= [];
    queue.q.push([command, options]);
  };

  window.FlodeskObject = 'fd';
  window.fd = queue;

  const version = `?v=${Math.floor(Date.now() / (120 * 1000)) * 60}`;
  const moduleScript = document.createElement('script');
  moduleScript.async = true;
  moduleScript.type = 'module';
  moduleScript.src = `https://assets.flodesk.com/universal.mjs${version}`;
  moduleScript.dataset.flodeskLoader = 'module';

  const legacyScript = document.createElement('script');
  legacyScript.async = true;
  legacyScript.noModule = true;
  legacyScript.src = `https://assets.flodesk.com/universal.js${version}`;
  legacyScript.dataset.flodeskLoader = 'legacy';

  document.head.append(moduleScript, legacyScript);
}

export default function CTAForm() {
  useEffect(() => {
    const root = document.querySelector<HTMLElement>(`.ff-${FLODESK_FORM_ID}`);
    if (!root || root.dataset.flodeskInitialized === 'true') return;

    ensureFlodeskLoader();
    window.fd?.('form:handle', {
      formId: FLODESK_FORM_ID,
      rootEl: `.ff-${FLODESK_FORM_ID}`,
    });
    root.dataset.flodeskInitialized = 'true';
  }, []);

  return (
    <div
      className={`consultation-form-shimmer ff-${FLODESK_FORM_ID}`}
      data-ff-el="root"
      data-ff-version="3"
      data-ff-type="inline"
      data-ff-name="inlineNoImage"
      data-ff-stage="default"
    >
      <div data-ff-el="config" data-ff-config={FLODESK_CONFIG} hidden />
      <form
        action={FLODESK_FORM_ACTION}
        method="post"
        data-ff-el="form"
        className="landing-consultation-form"
      >
        <div className="fd-form-content" data-ff-el="content">
          <div className="form-progress">
            <p>Fields marked <span className="text-red-500">*</span> are required.</p>
          </div>

          <div className="consultation-field-grid" data-ff-el="fields">
          <label className="consultation-field consultation-field-half fd-form-group">
            <span className="field-label">Full Name <span className="text-red-500">*</span></span>
            <input className="field fd-form-control" name="firstName" type="text" autoComplete="name" maxLength={255} placeholder="Enter your full name" required />
            <span className="fd-form-feedback" aria-live="polite" />
          </label>

          <label className="consultation-field consultation-field-half fd-form-group">
            <span className="field-label flex-wrap gap-2">Business Name <OptionalBadge /></span>
            <input className="field fd-form-control" name="fields.businessName" type="text" autoComplete="organization" maxLength={255} placeholder="Enter your business name" />
            <span className="fd-form-feedback" aria-live="polite" />
          </label>

          <label className="consultation-field fd-form-group">
            <span className="field-label">Email Address <span className="text-red-500">*</span></span>
            <input className="field fd-form-control" name="email" type="email" autoComplete="email" maxLength={255} placeholder="you@example.com" required />
            <span className="fd-form-feedback" aria-live="polite" />
          </label>

          <label className="consultation-field fd-form-group">
            <span className="field-label">Phone / WhatsApp Number <span className="text-red-500">*</span></span>
            <input className="field fd-form-control" name="fields.phoneWhatsappNumber" type="tel" autoComplete="tel" inputMode="tel" maxLength={255} placeholder="+977 98XXXXXXXX" required />
            <span className="field-help">Include your country code.</span>
            <span className="fd-form-feedback" aria-live="polite" />
          </label>

          <label className="consultation-field fd-form-group">
            <span className="field-label flex-wrap gap-2">Website or Social Media Link <OptionalBadge /></span>
            <input className="field fd-form-control" name="fields.websiteOrSocialMediaLink" type="url" inputMode="url" maxLength={255} placeholder="https://yourwebsite.com" />
            <span className="field-help">Share a website or social profile if available.</span>
            <span className="fd-form-feedback" aria-live="polite" />
          </label>

          <label className="consultation-field fd-form-group">
            <span className="field-label flex-wrap gap-2">Briefly Describe Your Main Business Challenge <OptionalBadge /></span>
            <textarea className="field field-textarea fd-form-control" name="fields.brieflyDescribeYourMainBusinessChallenge" rows={3} maxLength={255} placeholder="Tell me briefly what is getting in the way of your business growth" />
            <span className="field-help">A short overview is enough—we can discuss the details during the call.</span>
            <span className="fd-form-feedback" aria-live="polite" />
          </label>
          </div>

          <input type="text" name="confirm_email_address" className="hidden" tabIndex={-1} autoComplete="off" aria-hidden="true" />

          <button type="submit" data-ff-el="submit" className="primary-button consultation-submit fd-btn">
            Book My Free Consultation
          </button>

          <p className="form-privacy-note">Your information will be sent securely to AADITYA CREATIVES through Flodesk.</p>
        </div>

        <div className="fd-form-success" data-ff-el="success" aria-live="polite">
          <p className="form-success-message">Your request was received. Redirecting you now…</p>
        </div>
        <div className="fd-form-error form-error-message" data-ff-el="error" role="alert" aria-live="assertive" />
      </form>
    </div>
  );
}
