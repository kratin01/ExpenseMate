import { useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, ChevronRight, Pencil, Target } from 'lucide-react';
import { Waves } from './Welcome';
import { formatDate, monthName, paise, rupees, shift, sum } from './ledger';

function Budget({ amount, spent, edit }) {
  const left = (paise(amount) - paise(spent)) / 100;
  const percent = amount ? Math.floor((paise(spent) * 100) / paise(amount)) : 0;
  return (
    <section className="panel budget">
      <div className="between">
        <h2>
          <Target /> Monthly budget
        </h2>
        {amount > 0 && (
          <button className="icon" aria-label="Edit monthly budget" onClick={edit}>
            <Pencil />
          </button>
        )}
      </div>
      {amount ? (
        <>
          <div className="budget-row">
            <strong>{rupees(Math.abs(left))}</strong> {left < 0 ? 'over budget' : 'left'}
          </div>
          <div className={'meter ' + (left < 0 ? 'over' : percent >= 80 ? 'near' : '')}>
            <div style={{ width: Math.min(100, percent) + '%' }} />
          </div>
          <div className="between caption">
            <span>
              {rupees(spent)} of {rupees(amount)}
            </span>
            <b>{percent}%</b>
          </div>
        </>
      ) : (
        <>
          <p>Set a spending limit and see how much you have left each month.</p>
          <button className="link" onClick={edit}>
            Set a budget <ChevronRight />
          </button>
        </>
      )}
    </section>
  );
}

function Trend({ all, month, onMonth }) {
  const [highlight, setHighlight] = useState(null);
  const periods = Array.from({ length: 6 }, (_, i) => shift(month, i - 5));
  const values = periods.map((key) =>
    sum(all.filter((row) => row.type === 'expense' && row.date.startsWith(key))),
  );
  const peak = Math.max(...values);
  const step = Math.pow(10, Math.floor(Math.log10(peak || 1)) - 1);
  const axis = Math.ceil((peak || 1) / (4 * step)) * 4 * step;
  const index = highlight ?? 5;
  const compact = (n) =>
    new Intl.NumberFormat('en-IN', { notation: 'compact', maximumFractionDigits: 1 }).format(n);
  return (
    <section className="panel trend">
      <div className="between">
        <h2>Spending trend</h2>
        <span className="caption">Last 6 months</span>
      </div>
      <div className="trend-value">
        {rupees(values[index])} <small>{monthName(periods[index])}</small>
      </div>
      <div className="plot">
        <div className="grid" aria-hidden="true">
          {[4, 3, 2, 1, 0].map((n) => (
            <span key={n}>{compact((n * axis) / 4)}</span>
          ))}
        </div>
        <div className="columns">
          {periods.map((key, i) => (
            <button
              key={key}
              aria-label={monthName(key) + ' expenses ' + rupees(values[i])}
              className={index === i ? 'selected' : ''}
              onPointerEnter={() => setHighlight(i)}
              onPointerLeave={() => setHighlight(null)}
              onFocus={() => setHighlight(i)}
              onBlur={() => setHighlight(null)}
              onClick={() => {
                setHighlight(null);
                onMonth(key);
              }}
            >
              <span style={{ height: (values[i] / axis) * 100 + '%' }} />
              <small>{formatDate(key + '-01', { month: 'short' })}</small>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}

const colors = ['#17624d', '#aecf58', '#f6ae56', '#e47858', '#92b5ea', '#cfb1e2'];
function Breakdown({ rows, spent, drill }) {
  const categories = new Map();
  for (const row of rows) {
    if (row.type === 'expense')
      categories.set(row.category, (categories.get(row.category) || 0) + paise(row.amount));
  }
  const groups = [...categories].sort((a, b) => b[1] - a[1]);
  const parts = groups.map(([name, amount], i) => ({
    name,
    amount: amount / 100,
    percent: (100 * amount) / paise(spent),
    color: colors[i % colors.length],
  }));
  let end = 0;
  const stops = parts.map(({ color, percent }) => {
    const start = end;
    end += percent;
    return color + ' ' + start + '% ' + end + '%';
  });
  return (
    <section className="panel breakdown">
      <h2>Spending by category</h2>
      {spent ? (
        <div className="split">
          <div className="ring" style={{ background: 'conic-gradient(' + stops.join(',') + ')' }}>
            <div>
              <small>Spent</small>
              <b>{rupees(spent)}</b>
            </div>
          </div>
          <div className="legend">
            {parts.map(({ name, amount, percent, color }) => (
              <button key={name} title={name + ' · ' + rupees(amount)} onClick={() => drill(name)}>
                <i style={{ background: color }} />
                <span>{name}</span>
                <b>{percent < 1 ? '<1' : Math.round(percent)}%</b>
                <ChevronRight />
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="empty">Add an expense to see your spending by category.</div>
      )}
    </section>
  );
}

export default function Overview({ rows, all, month, budget, edit, onMonth, drill }) {
  const income = sum(rows.filter((r) => r.type === 'income'));
  const spent = sum(rows.filter((r) => r.type === 'expense'));
  const net = (paise(income) - paise(spent)) / 100;
  return (
    <>
      <div className="top-grid">
        <section className="balance panel">
          <Waves />
          <div>
            <div className="net">
              <span>Net balance</span>
              <strong>{rupees(net)}</strong>
            </div>
            <div className="amounts">
              <div>
                <span>
                  <ArrowDownLeft />
                  Income
                </span>
                <b>{rupees(income)}</b>
              </div>
              <div>
                <span>
                  <ArrowUpRight />
                  Expenses
                </span>
                <b>{rupees(spent)}</b>
              </div>
            </div>
          </div>
        </section>
        <Budget amount={budget} spent={spent} edit={edit} />
      </div>
      <div className="charts">
        <Trend all={all} month={month} onMonth={onMonth} />
        <Breakdown rows={rows} spent={spent} drill={drill} />
      </div>
    </>
  );
}
