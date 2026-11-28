import { body, json } from './_lib/http.js';
import { issueFor } from './_lib/issue.js';
import { verify } from './_lib/token.js';

/** Refreshes a subscription token against Dodo (called on app load). One-time kits never expire. */
export async function POST(req: Request) {
  const e = verify((await body<{ token?: string }>(req)).token);
  if (!e) return json({ error: 'Invalid token.' }, 401);
  if (e.tier === 'appeal_kit_single') return json({ entitlement: e });
  try {
    const r = await issueFor({ subscriptionId: e.ref });
    return 'error' in r ? json({ ...r, expired: true }, 402) : json(r);
  } catch (err) {
    console.error('entitlement refresh failed', err);
    // Dodo unreachable: keep the current token until it expires.
    return json({ entitlement: e, stale: true });
  }
}
