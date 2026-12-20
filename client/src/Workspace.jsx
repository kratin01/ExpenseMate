import { useEffect, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  ListFilter,
  Plus,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { Brand } from './Welcome';
import { loadRows, monthName, newest, sampleRows, shift, today } from './ledger';
import Activity, { Entries } from './Activity';
import Editor from './Editor';
import Overview from './Overview';

export default function Workspace({ demo, user, updateUser, exit }) {
  const location = useLocation();
  const navigate = useNavigate();
  const home = demo ? '/demo' : '/dashboard';
  const history = demo ? '/demo/transactions' : '/transactions';
  const inHistory = location.pathname === history;
  const [sample, setSample] = useState({ name: 'Aarav Mehta', monthlyBudget: 42000 });
  const person = demo ? sample : user;
  const [rows, setRows] = useState(() => (demo ? sampleRows() : []));
  const [status, setStatus] = useState(demo ? 'ready' : 'loading');
  const [month, setMonth] = useState(today().slice(0, 7));
  const [modal, open] = useState(null);

  useEffect(() => {
    if (demo || status !== 'loading') return;
    const controller = new AbortController();
    loadRows(controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) {
          setRows(data);
          setStatus('ready');
        }
      })
      .catch((e) => {
        if (!controller.signal.aborted) setStatus(e.response?.status === 401 ? 'expired' : 'error');
      });
    return () => controller.abort();
  }, [demo, status]);
  useEffect(() => {
    window.scrollTo(0, 0);
    document.title = (inHistory ? 'Transactions' : 'Overview') + ' · XpenseMate';
    return () => {
      document.title = 'XpenseMate • Personal finance tracker';
    };
  }, [inHistory]);
  useEffect(() => {
    if (status === 'expired') {
      exit();
      toast.error('Your session expired. Sign in again.');
    }
  }, [status, exit]);
  if (location.pathname !== home && !inHistory) return <Navigate to={home} replace />;
  const selected = rows.filter((row) => row.date.startsWith(month));
  function changed(row, deleted) {
    setRows((old) => {
      const keep = old.filter((r) => r._id !== row._id);
      return deleted ? keep : [row, ...keep].sort(newest);
    });
    if (!deleted) setMonth(row.date.slice(0, 7));
  }
  function drill(category) {
    const [year, number] = month.split('-').map(Number);
    const to = new Date(Date.UTC(year, number, 0));
    navigate(history, {
      state: {
        from: month + '-01',
        to: to.toISOString().slice(0, 10),
        category,
        type: category ? 'expense' : '',
      },
    });
  }
  const add = () => open({ mode: 'entry' });
  const edit = (item) => open({ mode: 'entry', item });
  const initials = person.name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((n) => n[0])
    .join('')
    .toUpperCase();
  return (
    <div className="workspace">
      <header className="app-header">
        <div className="wrap">
          <Brand to={home} />
          <nav>
            <Link aria-current={!inHistory ? 'page' : undefined} to={home}>
              <LayoutGrid />
              Overview
            </Link>
            <Link aria-current={inHistory ? 'page' : undefined} to={history}>
              <ListFilter />
              Transactions
            </Link>
          </nav>
          <div className="profile">
            {demo && (
              <button className="exit" onClick={exit}>
                Exit demo
              </button>
            )}
            <button
              className="avatar"
              aria-label="Account"
              title="Account"
              onClick={() => open({ mode: 'account' })}
            >
              {initials}
            </button>
          </div>
        </div>
      </header>
      <main className="wrap desk">
        <div className="title-row">
          <h1>{inHistory ? 'Transactions' : 'Overview'}</h1>
          {!inHistory && (
            <div className="month">
              <button
                aria-label="Previous month"
                className="icon"
                disabled={month <= '1900-01'}
                onClick={() => setMonth(shift(month, -1))}
              >
                <ChevronLeft />
              </button>
              <label>
                <CalendarDays />
                {monthName(month)}
                <input
                  type="month"
                  aria-label="Select month"
                  min="1900-01"
                  max="9999-12"
                  value={month}
                  onClick={(e) => {
                    if (e.currentTarget.showPicker) {
                      e.preventDefault();
                      e.currentTarget.showPicker();
                    }
                  }}
                  onChange={(e) => {
                    if (e.target.value && e.target.validity.valid) setMonth(e.target.value);
                  }}
                />
              </label>
              <button
                aria-label="Next month"
                className="icon"
                disabled={month >= '9999-12'}
                onClick={() => setMonth(shift(month, 1))}
              >
                <ChevronRight />
              </button>
            </div>
          )}
          <button disabled={status !== 'ready'} className="button dark add" onClick={add}>
            <Plus />
            Add transaction
          </button>
        </div>
        {status !== 'ready' ? (
          <div className="panel empty" role="status">
            {status === 'error' ? (
              <>
                Couldn’t load your transactions.
                <button className="link" onClick={() => setStatus('loading')}>
                  Retry
                </button>
              </>
            ) : (
              'Loading transactions…'
            )}
          </div>
        ) : inHistory ? (
          <Activity
            key={location.key}
            all={rows}
            initial={location.state || {}}
            edit={edit}
            reset={() => {
              if (location.state) navigate(history, { replace: true });
            }}
            add={add}
          />
        ) : (
          <>
            <Overview
              rows={selected}
              all={rows}
              month={month}
              budget={person.monthlyBudget}
              edit={() => open({ mode: 'budget' })}
              onMonth={setMonth}
              drill={drill}
            />
            <section className="panel recent">
              <div className="between">
                <h2>Recent transactions</h2>
                <button className="link" onClick={() => drill()}>
                  View all <ArrowRight />
                </button>
              </div>
              <Entries
                rows={selected.slice(0, 5)}
                edit={edit}
                empty={
                  <>
                    No transactions for {monthName(month)}.
                    <button className="link" onClick={add}>
                      Add transaction
                    </button>
                  </>
                }
              />
            </section>
          </>
        )}
        {demo && (
          <p className="sample-note">
            You’re using sample data. Changes reset when you leave.{' '}
            <Link to="/register">Create an account</Link>
          </p>
        )}
      </main>
      {modal && (
        <Editor
          {...modal}
          month={inHistory && !modal.item ? today().slice(0, 7) : month}
          demo={demo}
          user={person}
          exit={exit}
          close={() => open(null)}
          changed={changed}
          update={demo ? setSample : updateUser}
          onError={(e) => {
            if (e.response?.status === 401) setStatus('expired');
          }}
        />
      )}
    </div>
  );
}
