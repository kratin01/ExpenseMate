import { OAuth2Client } from 'google-auth-library';
import { randomUUID } from 'node:crypto';
import jwt from 'jsonwebtoken';

// GIS uses the public web client ID only. No OAuth client secret is needed.
const clientId = (
  process.env.GOOGLE_CLIENT_ID ??
  '860552564029-8n7tdld4luf6nkt86bpb982d3o1fgiaj.apps.googleusercontent.com'
).trim();
const verifier = new OAuth2Client();
const audience = 'xpensemate-google';

export function googleConfig(_req, res) {
  res.set('Cache-Control', 'no-store');
  if (!clientId) return res.json({ enabled: false });
  const nonce = jwt.sign({ jti: randomUUID() }, process.env.JWT_SECRET, {
    audience,
    expiresIn: '30m',
  });
  res.json({ enabled: true, clientId, nonce });
}

export async function googleIdentity(credential, client = verifier) {
  if (!clientId || typeof credential !== 'string' || !credential || credential.length > 10000) {
    throw new Error('Missing Google credential');
  }
  const ticket = await client.verifyIdToken({ idToken: credential, audience: clientId });
  const { sub, name, email, email_verified, nonce } = ticket.getPayload();
  jwt.verify(nonce, process.env.JWT_SECRET, { audience, algorithms: ['HS256'] });
  if (
    !sub ||
    typeof sub !== 'string' ||
    email_verified !== true ||
    typeof email !== 'string' ||
    !email.includes('@')
  )
    throw new Error('Invalid identity');
  return { sub, email: email.trim().toLowerCase(), name: name?.trim() || email.split('@')[0] };
}
