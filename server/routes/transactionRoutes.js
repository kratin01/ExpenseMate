import { Router } from 'express';
const router = Router();
import auth from '../middlewares/auth.js';
import {
  createTransaction,
  getTransactions,
  getSummary,
  getOverallSummary,
  updateTransaction,
  deleteTransaction,
} from '../controllers/transactionController.js';

function validateEntry(req, res, next) {
  const { amount, category, type, date, description } = req.body || {};
  const creating = req.method === 'POST';
  if (creating || amount !== undefined) {
    const value = Number(amount);
    if (
      !['number', 'string'].includes(typeof amount) ||
      !Number.isFinite(value) ||
      value <= 0 ||
      value > 9999999999 ||
      Number(value.toFixed(2)) !== value
    ) {
      return res.status(400).json({ message: 'Enter a positive amount with up to two decimal places.' });
    }
  }
  if (
    (creating || category !== undefined) &&
    (typeof category !== 'string' || !category.trim() || category.trim().length > 60)
  ) {
    return res.status(400).json({ message: 'Enter a category of up to 60 characters.' });
  }
  if ((creating || type !== undefined) && !['income', 'expense'].includes(type)) {
    return res.status(400).json({ message: 'Choose income or expense.' });
  }
  if (description !== undefined && (typeof description !== 'string' || description.length > 300)) {
    return res.status(400).json({ message: 'Limit the description to 300 characters.' });
  }
  if (
    date !== undefined &&
    (typeof date !== 'string' ||
      !Number.isFinite(Date.parse(date)) ||
      (date.length === 10 && new Date(date).toISOString().slice(0, 10) !== date))
  ) {
    return res.status(400).json({ message: 'Enter a valid date.' });
  }
  next();
}

router.use(auth);
router.post('/', validateEntry, createTransaction);
router.get('/', getTransactions);
router.get('/summary', getSummary);
router.get('/overall-summary', getOverallSummary);
router.put('/:id', validateEntry, updateTransaction);
router.delete('/:id', deleteTransaction);

export default router;
