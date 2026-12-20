import jwt from 'jsonwebtoken';

export default function auth(req, res, next) {
  try {
    const token = req.header('Authorization')?.match(/^Bearer (\S+)$/i)?.[1];
    const { id } = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
    if (typeof id !== 'string' || !/^[a-f\d]{24}$/i.test(id)) throw new Error();
    req.user = { id };
  } catch {
    return res.status(401).json({ message: 'Sign in again to continue.' });
  }
  next();
}
