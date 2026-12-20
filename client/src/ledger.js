import api from './api/axiosConfig.js';

export const localPreview =
  import.meta.env.DEV && import.meta.env.VITE_GOOGLE_LOCAL !== 'true' &&
  ['localhost', '127.0.0.1'].includes(window.location.hostname);

export const rupees = (value) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
    minimumFractionDigits: Number.isInteger(value) ? 0 : 2,
  }).format(value);
export const paise = (n) => Math.round(n * 100);
export const sum = (rows) => rows.reduce((n, row) => n + paise(row.amount), 0) / 100;
export const pad = (n) => String(n).padStart(2, '0');
export function today() {
  const d = new Date();
  return [d.getFullYear(), pad(d.getMonth() + 1), pad(d.getDate())].join('-');
}
export function shift(month, delta) {
  const [year, m] = month.split('-').map(Number);
  const d = new Date(Date.UTC(year, m - 1 + delta, 1));
  if (d.getUTCFullYear() > 9999) return '9999-12';
  return d.toISOString().slice(0, 7);
}
export const formatDate = (day, options) =>
  new Date(day.slice(0, 10) + 'T12:00:00Z').toLocaleDateString('en-IN', { timeZone: 'UTC', ...options });
export const monthName = (month) => formatDate(month + '-01', { month: 'long', year: 'numeric' });
export const newest = (a, b) => b.date.localeCompare(a.date) || b._id.localeCompare(a._id);
export const errorText = (e) =>
  e.response?.data?.message ||
  e.response?.data?.error ||
  'Could not reach XpenseMate. Check your connection and try again.';

export async function loadRows(signal) {
  const records = new Map();
  let page = 1;
  while (true) {
    const { data } = await api.get('/transactions', { params: { limit: 250, page }, signal });
    for (const row of data.transactions) records.set(row._id, row);
    if (page >= data.totalPages) break;
    page++;
  }
  return [...records.values()];
}

export function csv(rows) {
  const escape = (value) => {
    let text = String(value ?? '');
    if (/^[\s\uFEFF]*[=+@-]/.test(text) || /^[\r\n\t]/.test(text)) text = "'" + text;
    return '"' + text.replaceAll('"', '""') + '"';
  };
  return (
    '\uFEFFDate,Type,Category,Description,Amount (INR)\r\n' +
    rows
      .map((row) =>
        [row.date.slice(0, 10), row.type, row.category, row.description, row.amount.toFixed(2)]
          .map(escape)
          .join(','),
      )
      .join('\r\n')
  );
}

export function exportCsv(rows) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([csv(rows)], { type: 'text/csv;charset=utf-8' }));
  a.download = 'XpenseMate-' + today() + '.csv';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1500);
}

export function sampleRows() {
  const month = today().slice(0, 7);
  const day = Number(today().slice(-2));
  const records = [
    [1, 'Salary', 'Monthly salary', 72000, 'income'],
    [1, 'Housing', 'Apartment rent', 12500],
    [2, 'Groceries', 'Weekly groceries', 1850],
    [3, 'Travel', 'Metro recharge', 850],
    [5, 'Bills', 'Home internet', 999],
    [6, 'Food', 'Dinner with friends', 1640],
    [7, 'Shopping', 'Running shoes', 3290],
    [9, 'Travel', 'Train tickets', 1760],
    [10, 'Bills', 'Electricity bill', 1640],
    [11, 'Groceries', 'Farmers market', 1260],
    [12, 'Food', 'Team lunch', 980],
    [14, 'Shopping', 'Bookshop', 740],
    [15, 'Freelance', 'Illustration project', 8500, 'income'],
    [16, 'Food', 'The coffee house', 320],
    [17, 'Bills', 'Mobile recharge', 549],
    [18, 'Travel', 'Uber ride', 365],
    [19, 'Groceries', 'Fresh produce', 1250],
    [20, 'Food', 'Blue Tokai Coffee', 285],
  ];
  return [0, -1, -2, -3, -4, -5]
    .flatMap((offset) =>
      records.map(([d, category, description, amount, type = 'expense'], i) => ({
        _id: 'sample-' + offset + '-' + pad(i),
        type,
        category,
        description,
        date: shift(month, offset) + '-' + pad(Math.ceil((d * (offset ? 28 : day)) / 20)),
        amount: offset ? Math.round(amount * [1, 1.17, 0.82, 1.25, 0.93, 0.74][-offset]) : amount,
      })),
    )
    .sort(newest);
}
