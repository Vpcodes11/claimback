import { json } from './_lib/http.js';

export function GET() {
  return json({
    ok: true,
    billing: Boolean(process.env.DODO_PAYMENTS_API_KEY && process.env.DODO_PRODUCT_APPEAL_KIT),
    entitlements: (process.env.ENTITLEMENT_SECRET || '').length >= 32,
  });
}
