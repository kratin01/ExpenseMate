import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import auth from '../middlewares/auth.js';
process.env.JWT_SECRET = randomUUID();
process.env.GOOGLE_CLIENT_ID = 'test.apps.googleusercontent.com';
const { googleConfig, googleIdentity } = await import('../google.js');

function challenge() {
  let nonce;
  googleConfig(null, {
    set() {},
    json(config) {
      nonce = config.nonce;
    },
  });
  return nonce;
}

test('Google identity requires the configured audience, signed challenge and verified email', async () => {
  const claims = { nonce: challenge(), email: 'Test@example.org', email_verified: true, sub: '123' };
  const client = {
    async verifyIdToken({ audience }) {
      assert.equal(audience, process.env.GOOGLE_CLIENT_ID);
      return { getPayload: () => claims };
    },
  };
  assert.equal((await googleIdentity('sample', client)).email, 'test@example.org');
  claims.email_verified = false;
  await assert.rejects(googleIdentity('sample', client));
  claims.email_verified = true;
  claims.nonce = randomUUID();
  await assert.rejects(googleIdentity('sample', client));
  await assert.rejects(googleIdentity(null, client));
});

test('a Google challenge cannot be used as an account token', () => {
  let result;
  auth(
    { header: () => 'Bearer ' + challenge() },
    {
      status(code) {
        result = code;
        return this;
      },
      json() {},
    },
    () => assert.fail('expected rejection'),
  );
  assert.equal(result, 401);
});
