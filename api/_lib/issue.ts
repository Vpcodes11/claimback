import { getPayment, getSubscription, keepsAccess, tierForProduct } from './dodo.js';
import { sign, SUBSCRIPTION_TOKEN_SECONDS, type Entitlement } from './token.js';

/** Looks the purchase up at Dodo and returns a fresh signed entitlement, or why not. */
export async function issueFor(ids: { paymentId?: string; subscriptionId?: string }): Promise<{ token: string; entitlement: Entitlement } | { error: string }> {
  let subscriptionId = ids.subscriptionId;
  if (ids.paymentId) {
    const p = await getPayment(ids.paymentId);
    if (p.subscription_id) subscriptionId = p.subscription_id;
    else {
      if (p.status !== 'succeeded') return { error: 'That payment has not completed.' };
      const tier = tierForProduct(p.product_cart?.[0]?.product_id);
      if (tier !== 'appeal_kit_single') return { error: 'That payment is not a ClaimBack purchase.' };
      const entitlement: Entitlement = { tier, ref: p.payment_id, customer: p.customer.customer_id, caseId: p.metadata?.case_id || undefined };
      return { token: sign(entitlement), entitlement };
    }
  }
  if (!subscriptionId) return { error: 'No purchase reference.' };
  const s = await getSubscription(subscriptionId);
  const tier = tierForProduct(s.product_id);
  if (!tier || tier === 'appeal_kit_single') return { error: 'That subscription is not a ClaimBack plan.' };
  if (!keepsAccess(s.status)) return { error: `Your subscription is ${s.status.replace('_', ' ')}.` };
  const entitlement: Entitlement = { tier, ref: s.subscription_id, customer: s.customer.customer_id, exp: Math.floor(Date.now() / 1000) + SUBSCRIPTION_TOKEN_SECONDS };
  return { token: sign(entitlement), entitlement };
}
