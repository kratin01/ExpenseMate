import { Link } from 'react-router-dom';
import { createElement, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  ChartPie,
  Check,
  Eye,
  EyeOff,
  ScanLine,
  Target,
  Wifi,
} from 'lucide-react';
import api from './api/axiosConfig';
import GoogleButton from './GoogleButton';
import { errorText, localPreview } from './ledger';

export function Brand({ to = '/' }) {
  return (
    <Link to={to} className="brand">
      <img src="/mark.svg" alt="" width="37" height="37" />
      XpenseMate
    </Link>
  );
}

export function Waves() {
  return (
    <svg className="waves" viewBox="0 0 480 290" preserveAspectRatio="none" aria-hidden="true">
      {Array.from({ length: 33 }, (_, i) => (
        <path
          key={i}
          d={`M ${-90 + i * 13} 350 C ${370 + i * 6} 145 ${140 + i * 4} ${-150 + i * 12} 550 ${125 + i * 6}`}
        />
      ))}
    </svg>
  );
}

function Artwork() {
  return (
    <div className="art" aria-hidden="true">
      <div className="halo" />
      <div className="card-art">
        <Waves />
        <b>XpenseMate</b>
        <Wifi className="contactless" size={36} />
        <div className="chip" />
        <div className="dots">•••• &nbsp; •••• &nbsp; •••• &nbsp; 0624</div>
      </div>
      <div className="receipt">
        <div className="ticket-top">
          <span>Monthly recap</span>
          <Check size={20} />
        </div>
        <div>
          Income <span>₹80,500</span>
        </div>
        <div>
          Expenses <span>₹30,278</span>
        </div>
        <div className="ticket-total">
          Saved <span>₹50,222</span>
        </div>
        <div className="barcode" />
      </div>
      <div className="burst">₹</div>
      <svg className="spark" viewBox="0 0 42 46">
        <path d="M20 0Q22 20 42 23Q22 25 20 46Q18 25 0 23Q18 20 20 0Z" />
      </svg>
    </div>
  );
}

export function Welcome() {
  return (
    <div className="paper">
      <header className="welcome-header wrap">
        <Brand />
        <nav>
          <Link to="/login">Sign in</Link>
          <Link className="button dark" to="/register">
            Get started <ArrowUpRight />
          </Link>
        </nav>
      </header>
      <main className="wrap">
        <div className="hero">
          <div>
            <h1>
              Your money,
              <br />
              <em>made clear.</em>
            </h1>
            <p>
              Track everyday expenses, scan receipts and see how much you have left to spend this month.
            </p>
            <div className="actions">
              <Link className="button dark big" to="/register">
                Get started free <ArrowRight />
              </Link>
              <Link className="button outline big" to="/demo">
                Try the demo
              </Link>
            </div>
          </div>
          <Artwork />
        </div>
        <div className="features">
          {[
            [ScanLine, 'Scan a receipt', 'Check the details before you save.'],
            [Target, 'Set a monthly budget', 'See what’s left after each purchase.'],
            [ChartPie, 'Spot spending habits', 'Explore a category or export your history.'],
          ].map(([icon, title, copy]) => (
            <section key={title}>
              <div className="tile">{createElement(icon)}</div>
              <div>
                <h2>{title}</h2>
                <p>{copy}</p>
              </div>
            </section>
          ))}
        </div>
      </main>
    </div>
  );
}

export function SignIn({ register, onSession }) {
  const [visible, reveal] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function submit(endpoint, values) {
    if (busy) return;
    setError('');
    setBusy(true);
    try {
      const { data } = await api.post('/auth/' + endpoint, values);
      onSession(data);
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  }
  const title = register ? 'Create an account' : 'Welcome back';
  return (
    <main className="auth wrap">
      <section className="auth-cover">
        <Brand />
        <Artwork />
        <div>Personal finance in rupees</div>
      </section>
      <section className="auth-panel">
        <div className="auth-body">
          <h1>{title}</h1>
          <p>
            {register
              ? 'Start tracking your income and expenses.'
              : 'Sign in to your XpenseMate account.'}
          </p>
          {localPreview ? (
            <a className="button outline" target="_blank" rel="noopener noreferrer"
              href="https://expensemate-i8ru.onrender.com/login">
              Use Google on the live site <ArrowUpRight />
            </a>
          ) : (
            <GoogleButton busy={busy} onCredential={(credential) => submit('google', { credential })} />
          )}
          <div className="divider">or use email</div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              submit(register ? 'register' : 'login', Object.fromEntries(new FormData(e.currentTarget)));
            }}
          >
            {register && (
              <label>
                Name
                <input
                  name="name"
                  autoComplete="name"
                  required
                  maxLength={100}
                  placeholder="Your name"
                />
              </label>
            )}
            <label>
              Email
              <input
                type="email"
                name="email"
                autoComplete="email"
                required
                placeholder="you@example.com"
              />
            </label>
            <label>
              Password
              <span className="password">
                <input
                  type={visible ? 'text' : 'password'}
                  name="password"
                  autoComplete={register ? 'new-password' : 'current-password'}
                  required
                  minLength={register ? 8 : 1}
                  placeholder={register ? 'At least 8 characters' : 'Your password'}
                />
                <button
                  type="button"
                  className="icon"
                  aria-label={visible ? 'Hide password' : 'Show password'}
                  onClick={() => reveal(!visible)}
                >
                  {visible ? <EyeOff /> : <Eye />}
                </button>
              </span>
            </label>
            {error && <p role="alert">{error}</p>}
            <button className="button dark" disabled={busy}>
              {busy ? 'Connecting…' : register ? 'Create account' : 'Sign in'}
              <ArrowRight />
            </button>
          </form>
          <p className="switch">
            {register ? 'Already have an account?' : 'New to XpenseMate?'}{' '}
            <Link to={register ? '/login' : '/register'}>
              {register ? 'Sign in' : 'Create an account'}
            </Link>
          </p>
          <Link className="link demo-link" to="/demo">
            Try with sample data <ArrowUpRight />
          </Link>
        </div>
      </section>
    </main>
  );
}
