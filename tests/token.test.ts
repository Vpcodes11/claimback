import { describe, it, expect, beforeAll } from 'vitest';
import { sign, verify } from '../api/_lib/token';
import { decode } from '../src/services/entitlement';

describe('entitlement tokens', () => {
  beforeAll(() => {
    process.env.ENTITLEMENT_SECRET = 'x'.repeat(40);
  });

  it('round-trips and is readable by the client', () => {
    const t = sign({ tier: 'family', ref: 'sub_123', customer: 'cus_1', exp: 2_000_000_000 });
    expect(verify(t)?.tier).toBe('family');
    expect(decode(t)?.ref).toBe('sub_123');
  });

  it('rejects edited tokens', () => {
    const t = sign({ tier: 'appeal_kit_single', ref: 'pay_1', customer: 'cus_1' });
    const [, sig] = t.split('.');
    const forged = Buffer.from(JSON.stringify({ tier: 'advocate', ref: 'pay_1', customer: 'cus_1' })).toString('base64url') + '.' + sig;
    expect(verify(forged)).toBeNull();
    expect(verify('garbage')).toBeNull();
  });
});
