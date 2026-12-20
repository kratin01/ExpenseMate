import jwt from 'jsonwebtoken';
import { hash, compare } from 'bcryptjs';
import User from '../models/User.model.js';
import { googleIdentity } from '../google.js';

const profile = (user) => ({
  id: user.id,
  _id: user.id,
  name: user.name,
  email: user.email,
  googleLinked: Boolean(user.googleSub),
  monthlyBudget: user.monthlyBudget || 0,
});
const normalize = (value) => (typeof value === 'string' ? value.trim().toLowerCase() : '');
const byEmail = (email) => User.findOne({ email }).collation({ locale: 'en', strength: 2 });
const conflict = (res) =>
  res.status(409).json({
    message:
      'This email already has an account. Sign in with your password, then connect Google in Account.',
  });

function session(res, user, code = 200) {
  const token = jwt.sign({ id: user.id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '12h',
  });
  return res.status(code).json({ token, user: profile(user) });
}

export async function register(req, res) {
  const { name, password } = req.body || {};
  const email = normalize(req.body?.email);
  if (
    typeof name !== 'string' ||
    !name.trim() ||
    name.trim().length > 100 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
    email.length > 254 ||
    typeof password !== 'string' ||
    password.length < 8 ||
    Buffer.byteLength(password) > 72
  ) {
    return res
      .status(400)
      .json({
        message: 'Enter a name, a valid email and a password of at least 8 characters (up to 72 bytes).',
      });
  }
  const duplicate = () =>
    res.status(409).json({ message: 'This account already exists. Try signing in.' });
  if (await byEmail(email)) return duplicate();
  try {
    const user = await User.create({ name: name.trim(), email, password: await hash(password, 12) });
    return session(res, user, 201);
  } catch (error) {
    if (error.code === 11000) return duplicate();
    throw error;
  }
}

export async function login(req, res) {
  const { email, password } = req.body || {};
  const invalid = () =>
    res.status(401).json({ message: 'Check your email and password, or use Google.' });
  if (!normalize(email) || typeof password !== 'string') return invalid();
  // Prefer the exact address for legacy accounts with different casing.
  const user =
    (await User.findOne({ email: email.trim() }).select('+password +googleSub')) ||
    (await byEmail(normalize(email)).select('+password +googleSub'));
  if (!user?.password || !(await compare(password, user.password))) return invalid();
  return session(res, user);
}

export async function google(req, res) {
  let identity;
  try {
    identity = await googleIdentity(req.body?.credential);
  } catch {
    return res
      .status(400)
      .json({ message: 'Google sign-in expired or could not be verified. Refresh and try again.' });
  }
  const { sub, name, email } = identity;
  const existing = await User.findOne({ googleSub: sub }).select('+googleSub');
  try {
    if (req.user) {
      const me = await User.findById(req.user.id).select('+password +googleSub');
      if (
        !me?.password ||
        typeof req.body.password !== 'string' ||
        !(await compare(req.body.password, me.password))
      ) {
        return res.status(403).json({ message: 'Check your current password.' });
      }
      if (normalize(me.email) !== email || existing || me.googleSub) {
        return res
          .status(409)
          .json({ message: 'Choose an unlinked Google account with your XpenseMate email.' });
      }
      const linked = await User.findOneAndUpdate(
        { _id: me._id, googleSub: { $exists: false } },
        { $set: { googleSub: sub } },
        { new: true },
      ).select('+googleSub');
      if (!linked) return conflict(res);
      return res.json(profile(linked));
    }
    if (existing) return session(res, existing);
    // An email match alone cannot grant access to existing financial history.
    if (await byEmail(email)) return conflict(res);
    return session(res, await User.create({ name, email, googleSub: sub }), 201);
  } catch (error) {
    if (error.code === 11000) return conflict(res);
    throw error;
  }
}

export async function getCurrentUser(req, res) {
  const user = await User.findById(req.user.id).select('+googleSub');
  if (!user) return res.status(401).json({ message: 'Sign in again to continue.' });
  res.json(profile(user));
}

export async function setBudget(req, res) {
  const amount = req.body?.monthlyBudget;
  if (
    !Number.isFinite(amount) ||
    amount < 0 ||
    amount > 9999999999 ||
    Number(amount.toFixed(2)) !== amount
  ) {
    return res
      .status(400)
      .json({ message: 'Use a positive amount with up to two decimal places, or zero to remove.' });
  }
  const user = await User.findByIdAndUpdate(
    req.user.id,
    { $set: { monthlyBudget: amount } },
    { new: true },
  ).select('+googleSub');
  if (!user) return res.status(401).json({ message: 'Sign in again to continue.' });
  res.json(profile(user));
}
