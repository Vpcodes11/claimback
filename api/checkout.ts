import { billingEnabled, dodo, productFor, type PaidTier } from './_lib/dodo.js';
import { appUrl, body, json } from './_lib/http.js';

const TIERS: PaidTier[] = ['appeal_kit_single', 'family', 'advocate'];

/** Creates a Dodo hosted checkout and returns its URL. No health information is sent. */
export async function POST(req: Request) {
  const b = await body<{ tier?: PaidTier; cycle?: 'monthly' | 'yearly'; caseId?: string }>(req);
  if (!b.tier || !TIERS.includes(b.tier)) return json({ error: 'Unknown plan.' }, 400);
  const productId = productFor(b.tier, b.cycle === 'yearly' ? 'yearly' : 'monthly');
  if (!billingEnabled() || !productId) return json({ error: 'Checkout is not available yet.' }, 503);
  const caseId = typeof b.caseId === 'string' ? b.caseId.replace(/[^\w-]/g, '').slice(0, 64) : '';
  try {
    const res = await dodo<{ checkout_url: string }>('/checkouts', {
      method: 'POST',
      body: JSON.stringify({
        product_cart: [{ product_id: productId, quantity: 1 }],
        metadata: { app: 'claimback', tier: b.tier, ...(caseId ? { case_id: caseId } : {}) },
        return_url: `${appUrl(req)}/?checkout=return`,
      }),
    });
    return json({ url: res.checkout_url });
  } catch (e) {
    console.error('checkout failed', e);
    return json({ error: 'Could not start checkout. Please try again.' }, 502);
  }
}
