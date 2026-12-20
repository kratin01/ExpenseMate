import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import connectDB from './config/db.js';
import errorHandler from './middlewares/errorHandler.js';
import authRoutes from './routes/authRoutes.js';
import transactionRoutes from './routes/transactionRoutes.js';
import receiptRoutes from './routes/receiptRoutes.js';

const app = express();
app.use(cors({ origin: process.env.CLIENT_ORIGIN || '*' }));
app.use(express.json());

app.get('/', (_req, res) => res.json({ service: 'XpenseMate API' }));

// A sleeping database can recover on the next request without a redeploy.
app.use('/api', async (_req, res, next) => {
  res.set('Cache-Control', 'no-store');
  try {
    if (!process.env.JWT_SECRET) throw new Error('JWT_SECRET is required');
    await connectDB();
    next();
  } catch {
    res.status(503).json({ message: 'The expense service is temporarily unavailable. Please retry.' });
  }
});
app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));
app.use('/api/auth', authRoutes);
app.use('/api/transactions', transactionRoutes);
app.use('/api/receipts', receiptRoutes);
app.use(errorHandler);

if (!process.env.VERCEL) {
  const port = process.env.PORT || 5000;
  app.listen(port, process.env.HOST || '0.0.0.0', () =>
    console.log('XpenseMate API listening on', port),
  );
}

export default app;
