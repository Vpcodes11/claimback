# ClaimBack

Self-help tools for US patients appealing health insurance denials: decode a denial letter, estimate the
appeal deadline, draft the appeal packet (appeal letter, doctor's letter-of-medical-necessity template,
claim-file request, external review request, phone script), check hospital bills, and track outcomes.

**Privacy by design:** all case data lives in the user's browser (localStorage). The only server code is a
few Vercel functions in `api/` that create Dodo Payments checkouts and sign purchase tokens. No health
information is sent to a server.

ClaimBack is not a law firm and does not give legal or medical advice (see `/terms`).

## Plans

| Plan | Price | Unlocks |
| --- | --- | --- |
| Free | $0 | Decoder, deadlines, claim-file request letter, phone script, rules explorer |
| Appeal Kit | $29 one-time | All letters + PDF/Word downloads for one case |
| Family | $12/mo or $99/yr | All letters for every case, bill checker, household members |
| Advocate | $49/mo | Family + client management for professional advocates |

Purchases are stored as signed tokens in the browser (`src/services/entitlement.ts`). Subscriptions are
re-checked with Dodo on every load, so cancelled plans stop. A buyer on a new device uses "Restore purchase"
with the payment or subscription ID from their Dodo receipt.

## Deploy (Vercel)

1. Import the repo in Vercel (framework: Vite). `api/*.ts` deploy as serverless functions automatically.
2. In Dodo Payments create four products and copy their IDs:
   Appeal Kit ($29 one-time), Family monthly ($12), Family yearly ($99), Advocate monthly ($49).
3. Set the environment variables from `.env.example` in Vercel (generate `ENTITLEMENT_SECRET` with
   `openssl rand -hex 32`; never change it after launch or existing purchases stop validating).
4. Fill in every `[ADD: …]` on `/terms`, `/privacy` and `/refunds` (or set the `VITE_LEGAL_*` variables).
5. Check `https://<domain>/api/health` reports `billing: true` and `entitlements: true`, then buy the
   Appeal Kit with a Dodo test card in `test_mode`.

## Develop

```bash
npm install        # .npmrc sets legacy-peer-deps (works around an npm resolver bug with vitest's peers)
npm run dev        # UI only; use `npx vercel dev` to run the api/ functions too
npm test
npm run build
```
