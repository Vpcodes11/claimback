import React from 'react';

// Owner: replace every [ADD: …] before launch (or set the VITE_LEGAL_* variables).
const NAME = import.meta.env.VITE_LEGAL_NAME || '[ADD: legal business name]';
const EMAIL = import.meta.env.VITE_SUPPORT_EMAIL || '[ADD: support email]';

const Section: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
  <section className="space-y-2">
    <h2 className="font-bold text-stone-900 text-base mt-6">{title}</h2>
    {children}
  </section>
);

export const LegalPage: React.FC<{ page: 'terms' | 'privacy' | 'refunds' }> = ({ page }) => (
  <div className="max-w-3xl mx-auto px-4 py-12 text-sm text-stone-700 leading-relaxed space-y-3">
    <a href="/" className="text-xs underline text-stone-500">← Back to ClaimBack</a>
    {page === 'terms' && (
      <>
        <h1 className="font-serif-editorial text-3xl font-bold text-stone-900">Terms of Service</h1>
        <p className="text-xs text-stone-500">Last updated: [ADD: date] · Operated by {NAME}</p>
        <Section title="Not legal or medical advice">
          <p>ClaimBack is self-help software that helps you understand a health insurance denial and prepare your own appeal documents. It is not a law firm, does not provide legal or medical advice, and does not represent you. No attorney–client or patient relationship is created. For complex or high-value claims, consider a licensed attorney, your state insurance department, or a free consumer assistance program.</p>
        </Section>
        <Section title="Your responsibilities">
          <ul className="list-disc pl-5 space-y-1">
            <li>Check every deadline against your own denial notice and plan documents. Deadlines shown in ClaimBack are estimates.</li>
            <li>Review and edit every letter before you send it. You are responsible for what you submit.</li>
            <li>Outcomes depend on your plan, your medical facts and your insurer. We do not promise any result.</li>
          </ul>
        </Section>
        <Section title="Purchases">
          <p>Payments are processed by Dodo Payments, our merchant of record. An Appeal Kit is a one-time purchase for one case. Family and Advocate plans renew until cancelled; you can cancel any time from “Manage billing”. See the <a className="underline" href="/refunds">refund policy</a>.</p>
        </Section>
        <Section title="Liability">
          <p>To the extent permitted by law, the service is provided “as is” and our total liability is limited to the amount you paid us in the 12 months before the claim.</p>
        </Section>
        <Section title="Contact">
          <p>{EMAIL} · Governing law: [ADD: state / country]</p>
        </Section>
      </>
    )}
    {page === 'privacy' && (
      <>
        <h1 className="font-serif-editorial text-3xl font-bold text-stone-900">Privacy Policy</h1>
        <p className="text-xs text-stone-500">Last updated: [ADD: date] · {NAME}</p>
        <Section title="Your health information stays on your device">
          <p>Cases, denial details, letters, household members and call logs are stored only in your browser (local storage). They are never sent to our servers. Clearing your browser data or using “Erase data” deletes them; we cannot recover them.</p>
        </Section>
        <Section title="What reaches our servers">
          <ul className="list-disc pl-5 space-y-1">
            <li>When you buy: the plan you chose and, for an Appeal Kit, an internal case reference. Your name, email and card are collected by Dodo Payments, not by us.</li>
            <li>A signed purchase token stored in your browser, which we check with Dodo to confirm your plan.</li>
            <li>Standard hosting logs (IP address, browser) kept by our host, Vercel, for security.</li>
          </ul>
        </Section>
        <Section title="Sharing">
          <p>We do not sell data or use advertising trackers. Processors: Vercel (hosting) and Dodo Payments (payments).</p>
        </Section>
        <Section title="Contact">
          <p>{EMAIL}</p>
        </Section>
      </>
    )}
    {page === 'refunds' && (
      <>
        <h1 className="font-serif-editorial text-3xl font-bold text-stone-900">Refund & Cancellation Policy</h1>
        <p className="text-xs text-stone-500">Last updated: [ADD: date]</p>
        <Section title="Appeal Kit">
          <p>[ADD: your rule, e.g. “Full refund within 30 days of purchase if you are not satisfied.”]</p>
        </Section>
        <Section title="Subscriptions">
          <p>Cancel any time from “Manage billing”; you keep access until the end of the paid period. [ADD: refund rule for subscriptions.]</p>
        </Section>
        <Section title="How to request">
          <p>Email {EMAIL} with the payment ID from your receipt. Refunds go back to the original payment method via Dodo Payments.</p>
        </Section>
      </>
    )}
  </div>
);
