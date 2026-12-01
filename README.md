# AI Marketing Consultation Landing Page

A mobile-first Next.js landing page and thank-you flow for a free AI-powered digital marketing consultation.

## Local setup

1. Install Node.js 20.9 or newer.
2. Run `npm install`.
3. Copy `.env.example` to `.env.local` and add the server-only email settings.
4. Run `npm run dev`.
5. Open `http://localhost:3000`.

## Production build

Run `npm run build` to create and verify the production build.

## Deploy to Vercel

Import this repository into Vercel and keep the detected Next.js defaults. Add these Production environment variables before deploying:

- `RESEND_API_KEY`: server-only Resend API key.
- `CONSULTATION_FROM_EMAIL`: sender using a domain verified in Resend.
- Consultation notifications are delivered to `adtiyadahal964@gmail.com` after a verified Flodesk submission.
- `NEXT_PUBLIC_TURNSTILE_SITE_KEY`: public Cloudflare Turnstile site key.
- `TURNSTILE_SECRET_KEY`: server-only Cloudflare Turnstile secret key. Never prefix this value with `NEXT_PUBLIC_`.
- `TURNSTILE_EXPECTED_HOSTNAME`: set to `inquiry.aadityadahal1.com.np` for Production.

Vercel will install dependencies and run `npm run build` automatically. Do not prefix any of these variables with `NEXT_PUBLIC_`.

## Consultation form

The consultation form uses a two-stage flow: it validates the details, displays Cloudflare Turnstile, and then asks the visitor to confirm. The server validates Turnstile before forwarding to the configured Flodesk form (`6afc66a255c0e21c9329e9e0`), which adds subscribers to the assigned segment and starts its workflow. If Flodesk is temporarily unavailable, the server attempts to retain the lead through the existing Resend notification configuration. The thank-you page appears only after one of those deliveries succeeds. The existing field mapping is retained:

- Full Name
- Email Address
- Phone / WhatsApp Number
- Business Name
- Website or Social Media Link
- Main Business Challenge

Keep the Flodesk form published, assigned to the intended segment, and connected to the intended workflow. The success behavior configured in Flodesk redirects visitors to `/thank-you/`.
