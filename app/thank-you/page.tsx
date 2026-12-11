import Header from '../../components/Header';
import YouTubeWelcomeVideo from '../../components/YouTubeWelcomeVideo';

const CALENDLY_URL = 'https://calendly.com/adtiyadahal964/free-digital-marketing-consultation';
const WHATSAPP_URL = 'https://wa.me/9779846701009';

export default function ThankYouPage() {
  return (
    <main className="thank-you-page bg-glow min-h-screen overflow-hidden">
      <Header />
      <section className="mx-auto w-full max-w-6xl px-5 pb-20 pt-10 sm:px-8 sm:pb-28 sm:pt-16">
        <div className="mx-auto max-w-4xl text-center">
          <p className="eyebrow">Request received</p>
          <div className="thank-you-check mx-auto mt-5 flex h-16 w-16 items-center justify-center rounded-full bg-[var(--accent)] text-[var(--accent-ink)]">
          <svg aria-hidden="true" viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="2.2">
            <path d="m5 12 4 4L19 6" />
          </svg>
          </div>
          <h1 className="mx-auto mt-7 max-w-4xl text-[clamp(2.5rem,9vw,4.75rem)] font-semibold leading-[.98] tracking-[-.055em]">
            Thank You for Sharing Your Business Details!
          </h1>
          <p className="mx-auto mt-7 max-w-2xl text-lg leading-8 text-[var(--muted)] sm:text-xl">
            Your information has been successfully submitted. I&apos;m looking forward to learning more about your business and helping you explore opportunities for growth.
          </p>
        </div>

        <section className="mt-8 sm:mt-10" aria-labelledby="welcome-video-heading">
          <div className="mx-auto mb-6 max-w-2xl text-center">
            <p className="eyebrow">Your next step</p>
            <h2 id="welcome-video-heading" className="mt-3 text-[clamp(1.85rem,4vw,2.75rem)] font-semibold leading-tight tracking-[-.045em]">A Quick Message from Me</h2>
            <p className="mt-3 text-base leading-7 text-[var(--muted)] sm:text-lg">Watch this short video to learn what happens next and how to book your free consultation.</p>
          </div>
          <YouTubeWelcomeVideo />
        </section>

        <section className="mx-auto mt-7 grid max-w-4xl gap-5 lg:grid-cols-[1.2fr_.8fr]" aria-labelledby="consultation-booking-heading">
          <div className="glass rounded-[1.75rem] p-7 sm:p-8">
            <p className="eyebrow">Free consultation</p>
            <h2 id="consultation-booking-heading" className="mt-3 text-[clamp(1.7rem,3vw,2.35rem)] font-semibold leading-tight tracking-[-.04em]">Ready to Take the Next Step?</h2>
            <p className="mt-4 max-w-xl text-base leading-7 text-[var(--muted)]">Choose a convenient time for your free consultation and let&apos;s discuss your business goals.</p>
            <a href={CALENDLY_URL} target="_blank" rel="noopener noreferrer" className="primary-button mt-7 inline-flex min-h-14 w-full items-center justify-center px-6 text-center font-bold sm:w-auto">
              Book Your Free Consultation
            </a>
          </div>

          <aside className="glass flex flex-col rounded-[1.75rem] p-7 sm:p-8" aria-label="Urgent WhatsApp contact">
            <p className="eyebrow">Urgent question?</p>
            <h2 className="mt-3 text-2xl font-semibold leading-tight tracking-[-.035em]">Contact Me on WhatsApp</h2>
            <p className="mt-4 text-base leading-7 text-[var(--muted)]">Need to contact me urgently? Send me a message on WhatsApp.</p>
            <p className="mt-3 text-sm leading-6 text-[var(--muted)]">Have an urgent question? Feel free to contact me on WhatsApp.</p>
            <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer" className="whatsapp-button mt-7 inline-flex min-h-14 w-full items-center justify-center gap-2 rounded-full px-6 text-center font-bold focus-visible:outline-none">
              <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor">
                <path d="M12 2a9.75 9.75 0 0 0-8.3 14.86L2.3 22l5.28-1.38A9.75 9.75 0 1 0 12 2Zm0 17.72a7.92 7.92 0 0 1-4.04-1.1l-.29-.17-3.13.82.84-3.05-.19-.31A7.97 7.97 0 1 1 12 19.72Zm4.37-5.97c-.24-.12-1.42-.7-1.64-.78-.22-.08-.38-.12-.54.12-.16.24-.62.78-.76.94-.14.16-.28.18-.52.06-.24-.12-1.01-.37-1.92-1.19-.71-.63-1.19-1.42-1.33-1.66-.14-.24-.01-.37.1-.49.11-.11.24-.28.36-.42.12-.14.16-.24.24-.4.08-.16.04-.3-.02-.42-.06-.12-.54-1.3-.74-1.78-.19-.47-.39-.41-.54-.42h-.46c-.16 0-.42.06-.64.3-.22.24-.84.82-.84 2s.86 2.32.98 2.48c.12.16 1.69 2.58 4.09 3.62.57.25 1.02.39 1.37.5.58.18 1.1.16 1.51.1.46-.07 1.42-.58 1.62-1.14.2-.56.2-1.04.14-1.14-.06-.1-.22-.16-.46-.28Z" />
              </svg>
              Contact Me on WhatsApp
            </a>
          </aside>
        </section>

        <p className="mx-auto mt-8 max-w-2xl text-center text-sm leading-6 text-[var(--muted)]">
          Your consultation request has been received. Booking a time through Calendly is the next step.
        </p>
      </section>
    </main>
  );
}
