# AI Marketing Consultation Landing Page

A mobile-first Next.js landing page and thank-you flow for a free AI-powered digital marketing consultation.

## Local setup

1. Install Node.js 20.9 or newer.
2. Run `npm install`.
3. Copy `.env.example` to `.env.local` and add the server-only Zapier-to-Resend settings.
4. Run `npm run dev`.
5. Open `http://localhost:3000`.

## Production build

Run `npm run build` to create and verify the production build.

## Deploy to Vercel

Import this repository into Vercel and keep the detected Next.js defaults. Add these Production environment variables before deploying:

- `RESEND_API_KEY`: server-only Resend API key.
- `CONSULTATION_FROM_EMAIL`: sender using a domain verified in Resend.
- `ZAPIER_WEBHOOK_SECRET`: a long random value shared only with the Zapier webhook's `Authorization: Bearer …` header.

Vercel will install dependencies and run `npm run build` automatically. Do not prefix any of these variables with `NEXT_PUBLIC_`.

## Consultation form and internal notifications

The consultation form is the native Flodesk form (`6b1c48608404649470300fb4`). Flodesk adds subscribers to its assigned segment and starts the configured workflow. Its success behavior redirects visitors to `/thank-you/`. The existing field mapping is retained:

- Full Name
- Email Address
- Phone / WhatsApp Number
- Business Name
- Website or Social Media Link
- Main Business Challenge

The website also exposes a protected `POST /api/flodesk-notification/` endpoint for a Zapier automation. Configure Zapier with Flodesk's **Subscriber Created** trigger, then send a JSON webhook to this endpoint using the `Authorization: Bearer <ZAPIER_WEBHOOK_SECRET>` header. The endpoint sends the internal notification to `adtiyadahal964@gmail.com` through Resend only after Zapier reports the subscriber creation event. It uses the Flodesk subscriber ID as a Resend idempotency key so retries do not send duplicate notifications within Resend's 24-hour idempotency window.

Map the Zapier fields to this JSON body:

```json
{
  "subscriberId": "Flodesk subscriber ID",
  "firstName": "First name",
  "email": "Email address",
  "businessName": "Business Name custom field",
  "phoneNumber": "Phone / WhatsApp Number custom field",
  "websiteOrSocialMediaLink": "Website or Social Media Link custom field",
  "businessChallenge": "Briefly Describe Your Main Business Challenge custom field",
  "submittedAt": "Zap Meta Human Now"
}
```
