/**
 * Dodo Payments (merchant of record) via REST. Products are created in the Dodo dashboard:
 *   DODO_PRODUCT_APPEAL_KIT      one-time ($29)
 *   DODO_PRODUCT_FAMILY_MONTHLY  subscription ($12/mo)
 *   DODO_PRODUCT_FAMILY_YEARLY   subscription ($99/yr)
 *   DODO_PRODUCT_ADVOCATE        subscription ($49/mo)
 */
export type PaidTier = 'appeal_kit_single' | 'family' | 'advocate';

const base = () => (process.env.DODO_PAYMENTS_ENVIRONMENT === 'live_mode' ? 'https://live.dodopayments.com' : 'https://test.dodopayments.com');

export const billingEnabled = () => Boolean(process.env.DODO_PAYMENTS_API_KEY);

export function productFor(tier: PaidTier, cycle: 'monthly' | 'yearly'): string | undefined {
  if (tier === 'appeal_kit_single') return process.env.DODO_PRODUCT_APPEAL_KIT;
  if (tier === 'advocate') return process.env.DODO_PRODUCT_ADVOCATE;
  return cycle === 'yearly' ? process.env.DODO_PRODUCT_FAMILY_YEARLY : process.env.DODO_PRODUCT_FAMILY_MONTHLY;
}

export function tierForProduct(id: string | null | undefined): PaidTier | null {
  if (!id) return null;
  const e = process.env;
  if (id === e.DODO_PRODUCT_APPEAL_KIT) return 'appeal_kit_single';
  if (id === e.DODO_PRODUCT_ADVOCATE) return 'advocate';
  if (id === e.DODO_PRODUCT_FAMILY_MONTHLY || id === e.DODO_PRODUCT_FAMILY_YEARLY) return 'family';
  return null;
}

export async function dodo<T>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(`${base()}${path}`, {
    ...init,
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${process.env.DODO_PAYMENTS_API_KEY}`, ...(init.headers || {}) },
    signal: AbortSignal.timeout(20_000),
  });
  if (!res.ok) throw new Error(`Dodo ${init.method || 'GET'} ${path}: ${res.status} ${(await res.text().catch(() => '')).slice(0, 300)}`);
  const text = await res.text();
  return (text ? JSON.parse(text) : null) as T;
}

export type DodoPayment = {
  payment_id: string;
  status?: string | null;
  subscription_id?: string | null;
  customer: { customer_id: string; email: string };
  metadata?: Record<string, string>;
  product_cart?: Array<{ product_id: string; quantity: number }> | null;
};
export type DodoSubscription = {
  subscription_id: string;
  product_id: string;
  status: string;
  next_billing_date?: string;
  customer: { customer_id: string; email: string };
};

export const getPayment = (id: string) => dodo<DodoPayment>(`/payments/${encodeURIComponent(id)}`);
export const getSubscription = (id: string) => dodo<DodoSubscription>(`/subscriptions/${encodeURIComponent(id)}`);
/** active, or past_due during Dodo's retry window, keeps access. */
export const keepsAccess = (status: string) => status === 'active' || status === 'past_due';
