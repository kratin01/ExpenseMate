import { useEffect, useRef, useState } from 'react';
import { CheckCircle2, LogOut, ScanLine, Trash2, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from './api/axiosConfig';
import GoogleButton from './GoogleButton';
import { errorText, localPreview, rupees, today } from './ledger';

const categories = {
  expense: [
    'Food',
    'Groceries',
    'Travel',
    'Shopping',
    'Bills',
    'Housing',
    'Health',
    'Entertainment',
    'Education',
    'Other',
  ],
  income: ['Salary', 'Freelance', 'Business', 'Investments', 'Gift', 'Other'],
};

export default function Editor({
  mode,
  item,
  month,
  user,
  demo,
  close,
  changed,
  update,
  exit,
  onError,
}) {
  const dialog = useRef(null);
  const [busy, wait] = useState(false);
  const [error, report] = useState('');
  const [confirm, ask] = useState(false);
  const [scanned, scan] = useState(false);
  const [password, setPassword] = useState('');
  const [limit, setLimit] = useState(user.monthlyBudget || '');
  const [fields, set] = useState({
    type: item?.type || 'expense',
    amount: item?.amount || '',
    category: item?.category || '',
    description: item?.description || '',
    date: item?.date.slice(0, 10) || (month === today().slice(0, 7) ? today() : month + '-01'),
  });
  function bind(key) {
    return { value: fields[key], onChange: (e) => set({ ...fields, [key]: e.target.value }) };
  }
  useEffect(() => {
    const node = dialog.current;
    node.showModal();
    return () => node.close();
  }, []);

  async function run(action) {
    if (busy) return;
    report('');
    wait(true);
    try {
      await action();
    } catch (e) {
      onError(e);
      report(errorText(e));
    } finally {
      wait(false);
    }
  }
  async function upload(file) {
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) return report('Choose a receipt up to 10 MB.');
    const body = new FormData();
    body.append('receipt', file);
    await run(async () => {
      const { data } = await api.post('/receipts/extract', body);
      set({ ...data, date: data.dateDetected === false ? today() : data.date?.slice(0, 10) || today() });
      scan(
        data.dateDetected === false
          ? 'No date found. We used today’s date. Review the receipt before saving.'
          : 'Check the amount, category and date before saving.',
      );
    });
  }
  function save(e) {
    e.preventDefault();
    if (!fields.category.trim()) return report('Choose or enter a category.');
    run(async () => {
      const values = {
        ...fields,
        amount: Number(fields.amount),
        category: fields.category.trim(),
        description: fields.description.trim(),
      };
      const row = demo
        ? { ...values, _id: item?._id || crypto.randomUUID() }
        : (
            await (item
              ? api.put('/transactions/' + item._id, values)
              : api.post('/transactions', values))
          ).data;
      changed(row);
      toast.success(item ? 'Transaction updated' : 'Transaction added');
      close();
    });
  }
  function remove() {
    run(async () => {
      if (!demo) await api.delete('/transactions/' + item._id);
      changed(item, true);
      toast.success('Transaction deleted');
      close();
    });
  }
  function budget(value) {
    run(async () => {
      const monthlyBudget = Number(value);
      update(
        demo ? { ...user, monthlyBudget } : (await api.put('/auth/budget', { monthlyBudget })).data,
      );
      toast.success(monthlyBudget ? 'Monthly budget saved' : 'Monthly budget removed');
      close();
    });
  }
  function link(credential) {
    if (!password) return report('Enter your current password before choosing a Google account.');
    run(async () => {
      update((await api.post('/auth/google/link', { password, credential })).data);
      toast.success('Google account connected');
      close();
    });
  }
  const title =
    mode === 'budget'
      ? 'Monthly budget'
      : mode === 'account'
        ? 'Account'
        : confirm
          ? 'Delete transaction?'
          : item
            ? 'Edit transaction'
            : 'Add transaction';
  return (
    <dialog
      ref={dialog}
      aria-labelledby="dialog-title"
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) close();
      }}
    >
      <div className="between">
        <h2 id="dialog-title">{title}</h2>
        <button className="icon" disabled={busy} aria-label="Close" onClick={close}>
          <X />
        </button>
      </div>
      {mode === 'account' ? (
        <div className="settings">
          <div>
            <b>{user.name}</b>
            <p>{demo ? 'Sample transactions and changes reset when you leave the demo.' : user.email}</p>
          </div>
          {demo ? (
            <Link to="/register" className="button dark">
              Create an account
            </Link>
          ) : user.googleLinked ? (
            <div className="notice">
              <CheckCircle2 /> Google connected
            </div>
          ) : localPreview ? (
            <p>Google linking is available on the live site. Your preview account stays local.</p>
          ) : (
            <>
              <div>
                <h3>Connect Google</h3>
                <p>Confirm your password and choose the Google account with the same email.</p>
              </div>
              <label>
                Current password
                <input
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </label>
              <GoogleButton link busy={busy || !password} onCredential={link} />
            </>
          )}
          <button className="link" onClick={exit} disabled={busy}>
            <LogOut />
            {demo ? 'Exit demo' : 'Sign out'}
          </button>
        </div>
      ) : mode === 'budget' ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            budget(limit);
          }}
        >
          <p>Compare every month’s expenses with this limit. Income won’t change your budget.</p>
          <label>
            Spending limit (₹)
            <input
              type="number"
              inputMode="decimal"
              min="0.01"
              max="9999999999"
              step="0.01"
              placeholder="35,000"
              value={limit}
              onChange={(e) => setLimit(e.target.value)}
              required
            />
          </label>
          <button className="button dark" disabled={busy}>
            Save budget
          </button>
          {user.monthlyBudget > 0 && (
            <button type="button" className="link danger" disabled={busy} onClick={() => budget(0)}>
              Remove budget
            </button>
          )}
        </form>
      ) : confirm ? (
        <div className="settings">
          <p>
            {item.description || item.category} · {rupees(item.amount)}. This cannot be undone.
          </p>
          <div className="actions">
            <button className="button outline" disabled={busy} onClick={() => ask(false)}>
              Cancel
            </button>
            <button className="button delete" disabled={busy} onClick={remove}>
              Delete transaction
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={save}>
          {!item &&
            (demo ? (
              <small>Receipt scanning is available when you sign in.</small>
            ) : (
              <label className="scan">
                <ScanLine />
                {busy ? 'Processing…' : 'Scan receipt'}
                <small>Image or PDF · 10 MB</small>
                <input
                  type="file"
                  disabled={busy}
                  accept="image/jpeg,image/png,image/webp,application/pdf"
                  onChange={(e) => {
                    upload(e.target.files[0]);
                    e.target.value = '';
                  }}
                />
              </label>
            ))}
          {scanned && <div className="notice">{scanned}</div>}
          <div className="segmented">
            {['expense', 'income'].map((type) => (
              <button
                type="button"
                disabled={busy}
                key={type}
                aria-pressed={fields.type === type}
                onClick={() => {
                  if (fields.type !== type) set({ ...fields, type, category: '' });
                }}
              >
                {type}
              </button>
            ))}
          </div>
          <div className="pair">
            <label>
              Amount (₹)
              <input
                required
                type="number"
                inputMode="decimal"
                min="0.01"
                max="9999999999"
                step="0.01"
                placeholder="0.00"
                {...bind('amount')}
              />
            </label>
            <label>
              Date
              <input type="date" min="1900-01-01" max="9999-12-31" required {...bind('date')} />
            </label>
          </div>
          <label>
            Category
            <input
              required
              maxLength={60}
              list="categories"
              placeholder="Select or type a category"
              {...bind('category')}
            />
          </label>
          <datalist id="categories">
            {categories[fields.type].map((c) => (
              <option key={c}>{c}</option>
            ))}
          </datalist>
          <label>
            Description (optional)
            <input
              maxLength={300}
              placeholder={
                fields.type === 'expense' ? 'e.g. Lunch with friends' : 'e.g. Project payment'
              }
              {...bind('description')}
            />
          </label>
          <div className="actions">
            {item && (
              <button
                disabled={busy}
                type="button"
                className="icon danger"
                aria-label="Delete"
                onClick={() => ask(true)}
              >
                <Trash2 />
              </button>
            )}
            <button className="button dark" disabled={busy}>
              {busy ? 'Working…' : item ? 'Save changes' : 'Save transaction'}
            </button>
          </div>
        </form>
      )}
      {error && <p role="alert">{error}</p>}
    </dialog>
  );
}
