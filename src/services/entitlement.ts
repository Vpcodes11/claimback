import type { SubscriptionTier } from '../types';

/**
 * What this browser has paid for. Tokens are signed by /api (ClaimBack has no accounts; your case
 * data never leaves this device). Payments go through Dodo Payments.
 */
type Payload = { tier: Exclude<SubscriptionTier, 'free'>; ref: string; customer: string; caseId?: string; exp?: number };

const KEY = 'claimback_entitlements';
const BIND_KEY = 'claimback_kit_bindings';

function read<T>(key: string, fallback: T): T {
  try {
    const v = localStorage.getItem(key);
    return v ? (JSON.parse(v) as T) : fallback;
  } catch {
    return fallback;
  }
}
function write(key: string, v: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(v));
  } catch {
    /* private mode: purchase lasts for this session only */
  }
}

export function decode(token: string): Payload | null {
  try {
    const b = token.split('.')[0].replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(atob(b + '='.repeat((4 - (b.length % 4)) % 4)));
  } catch {
    return null;
  }
}

const tokens = (): string[] => read<string[]>(KEY, []);
const payloads = () => tokens().map((t) => ({ t, p: decode(t) })).filter((x): x is { t: string; p: Payload } => Boolean(x.p));
const live = (p: Payload) => !p.exp || p.exp * 1000 > Date.now();

function store(token: string) {
  const p = decode(token);
  if (!p) return;
  write(KEY, [...tokens().filter((t) => decode(t)?.ref !== p.ref), token]);
}

/** Best active plan on this device. */
export function currentTier(): SubscriptionTier {
  const ps = payloads().map((x) => x.p).filter(live);
  if (ps.some((p) => p.tier === 'advocate')) return 'advocate';
  if (ps.some((p) => p.tier === 'family')) return 'family';
  if (ps.some((p) => p.tier === 'appeal_kit_single')) return 'appeal_kit_single';
  return 'free';
}

/** Full letters for this case: any subscription, or an Appeal Kit bought for (or first used on) it. */
export function canUseKit(caseId: string): boolean {
  const ps = payloads().map((x) => x.p).filter(live);
  if (ps.some((p) => p.tier === 'family' || p.tier === 'advocate')) return true;
  const bindings = read<Record<string, string>>(BIND_KEY, {});
  return ps.some((p) => p.tier === 'appeal_kit_single' && (p.caseId || bindings[p.ref]) === caseId);
}

/** An Appeal Kit bought without a case attaches to the first case it is used on. */
export function bindUnusedKit(caseId: string): boolean {
  const bindings = read<Record<string, string>>(BIND_KEY, {});
  const free = payloads().find((x) => x.p.tier === 'appeal_kit_single' && !x.p.caseId && !bindings[x.p.ref]);
  if (!free) return false;
  write(BIND_KEY, { ...bindings, [free.p.ref]: caseId });
  return true;
}

export const hasUnusedKit = () => {
  const bindings = read<Record<string, string>>(BIND_KEY, {});
  return payloads().some((x) => x.p.tier === 'appeal_kit_single' && !x.p.caseId && !bindings[x.p.ref]);
};

async function post<T>(path: string, data: unknown): Promise<{ ok: boolean; data: T }> {
  const res = await fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  return { ok: res.ok, data: (await res.json().catch(() => ({}))) as T };
}

export async function startCheckout(tier: Exclude<SubscriptionTier, 'free'>, cycle: 'monthly' | 'yearly', caseId?: string) {
  const r = await post<{ url?: string; error?: string }>('/api/checkout', { tier, cycle, caseId });
  if (r.data.url) window.location.href = r.data.url;
  else throw new Error(r.data.error || 'Could not start checkout.');
}

/** "Restore purchase" with the id on the Dodo receipt (pay_… or sub_…). */
export async function redeem(id: string) {
  const ref = id.trim();
  const r = await post<{ token?: string; error?: string }>('/api/verify', ref.startsWith('sub') ? { subscriptionId: ref } : { paymentId: ref });
  if (!r.data.token) throw new Error(r.data.error || 'Purchase not found.');
  store(r.data.token);
}

/** Handles the redirect back from Dodo checkout. Returns a message for the user, if any. */
export async function handleCheckoutReturn(): Promise<string | null> {
  const url = new URL(window.location.href);
  if (url.searchParams.get('checkout') !== 'return') return null;
  const paymentId = url.searchParams.get('payment_id');
  const subscriptionId = url.searchParams.get('subscription_id');
  const status = url.searchParams.get('status');
  window.history.replaceState({}, '', url.pathname);
  if (status && !['succeeded', 'active'].includes(status)) return 'Payment was not completed. You have not been charged.';
  const r = await post<{ token?: string; error?: string }>('/api/verify', { paymentId, subscriptionId });
  if (!r.data.token) return r.data.error || 'We could not confirm the payment yet. Use "Restore purchase" with the ID on your receipt.';
  store(r.data.token);
  return 'Payment confirmed. Thank you!';
}

/** Re-checks subscriptions with Dodo so cancelled plans stop and renewals continue. */
export async function refreshSubscriptions() {
  for (const { t, p } of payloads()) {
    if (p.tier === 'appeal_kit_single') continue;
    try {
      const r = await post<{ token?: string; expired?: boolean }>('/api/entitlement', { token: t });
      if (r.data.token) store(r.data.token);
      else if (r.data.expired) write(KEY, tokens().filter((x) => x !== t));
    } catch {
      /* offline: keep until expiry */
    }
  }
}

export async function openBillingPortal() {
  const t = payloads().find((x) => x.p.tier !== 'appeal_kit_single')?.t || tokens()[0];
  const r = await post<{ url?: string; error?: string }>('/api/portal', { token: t });
  if (r.data.url) window.location.href = r.data.url;
  else throw new Error(r.data.error || 'Could not open billing.');
}

export const hasAnyPurchase = () => tokens().length > 0;
