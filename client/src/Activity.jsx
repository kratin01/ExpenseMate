import { useState } from 'react';
import {
  ArrowDownToLine,
  BriefcaseBusiness,
  Car,
  ChevronLeft,
  ChevronRight,
  CircleDollarSign,
  Coffee,
  HeartPulse,
  House,
  Landmark,
  Monitor,
  Pencil,
  ReceiptText,
  Search,
  ShoppingBag,
  ShoppingBasket,
  Tv,
  Utensils,
  Wallet,
} from 'lucide-react';
import { exportCsv, formatDate, rupees, sum } from './ledger';

const icons = {
  Salary: Landmark,
  Food: Utensils,
  Groceries: ShoppingBasket,
  Travel: Car,
  Transport: Car,
  Shopping: ShoppingBag,
  Housing: House,
  Rent: House,
  Health: HeartPulse,
  Bills: ReceiptText,
  Freelance: Monitor,
  Entertainment: Tv,
  Business: BriefcaseBusiness,
  Coffee,
};
export function Entries({ rows, edit, empty }) {
  return rows.length ? (
    <ul className="entries">
      {rows.map((row) => {
        const income = row.type === 'income';
        const Icon = Object.hasOwn(icons, row.category)
          ? icons[row.category]
          : income
            ? CircleDollarSign
            : Wallet;
        const date = formatDate(row.date, { day: 'numeric', month: 'short', year: 'numeric' });
        return (
          <li key={row._id}>
            <button onClick={() => edit(row)} className={income ? 'income entry' : 'entry'}>
              <span className="tile">
                <Icon />
              </span>
              <span className="entry-name">
                {row.description || row.category}
                <small>
                  {row.category} · {date}
                </small>
              </span>
              <span className="entry-cat">{row.category}</span>
              <span className="entry-date">{date}</span>
              <b>
                {income ? '+' : '−'}
                {rupees(row.amount)}
              </b>
              <Pencil className="entry-edit" aria-label="Edit" />
            </button>
          </li>
        );
      })}
    </ul>
  ) : (
    <div className="empty">{empty}</div>
  );
}

export default function Activity({ all, edit, initial, reset, add }) {
  const [filters, change] = useState(initial);
  const [page, go] = useState(1);
  function bind(name) {
    return {
      value: filters[name] || '',
      onChange: (e) => {
        change({ ...filters, [name]: e.target.value });
        go(1);
      },
    };
  }
  const { type, category, from, to, search } = filters;
  const invalid = from && to && from > to;
  const filtered = all.filter(
    (row) =>
      (!type || row.type === type) &&
      (!category || row.category === category) &&
      (!from || row.date.slice(0, 10) >= from) &&
      (!to || row.date.slice(0, 10) <= to) &&
      (!search ||
        [row.category, row.description, row.amount]
          .join(' ')
          .toLowerCase()
          .includes(search.trim().toLowerCase())),
  );
  const count = filtered.length;
  const pages = Math.ceil(count / 10) || 1;
  const current = Math.min(page, pages);
  const categories = [...new Set([...all.map((r) => r.category), category].filter(Boolean))].sort();
  function clear() {
    change({});
    go(1);
    reset();
  }
  return (
    <section className="panel history">
      <div className="between">
        <div className="search">
          <Search />
          <input
            aria-label="Search transactions"
            type="search"
            placeholder="Search transactions"
            {...bind('search')}
          />
        </div>
        <button className="button outline" onClick={() => exportCsv(filtered)} disabled={!count}>
          <ArrowDownToLine /> Export CSV
        </button>
      </div>
      <div className="filters">
        <label>
          Type
          <select {...bind('type')}>
            <option value="">All types</option>
            <option value="expense">Expense</option>
            <option value="income">Income</option>
          </select>
        </label>
        <label>
          Category
          <select {...bind('category')}>
            <option value="">All categories</option>
            {categories.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </label>
        <label>
          From
          <input type="date" {...bind('from')} />
        </label>
        <label>
          To
          <input type="date" {...bind('to')} />
        </label>
        <button className="link" onClick={clear}>
          Clear filters
        </button>
      </div>
      {invalid && <p role="alert">Choose an end date on or after the start date.</p>}
      <div className="counts">
        <b>
          {count} {count === 1 ? 'transaction' : 'transactions'}
        </b>
        <span>
          Income <b>{rupees(sum(filtered.filter((r) => r.type === 'income')))}</b>
        </span>
        <span>
          Expenses <b>{rupees(sum(filtered.filter((r) => r.type === 'expense')))}</b>
        </span>
      </div>
      <Entries
        rows={filtered.slice((current - 1) * 10, current * 10)}
        edit={edit}
        empty={
          all.length ? (
            <>
              No matching transactions.
              <button className="link" onClick={clear}>
                Clear filters
              </button>
            </>
          ) : (
            <>
              Start your history with an income or expense.
              <button className="link" onClick={add}>
                Add transaction
              </button>
            </>
          )
        }
      />
      {pages > 1 && (
        <div className="pagination">
          <button
            aria-label="Previous page"
            className="icon"
            disabled={current === 1}
            onClick={() => go(current - 1)}
          >
            <ChevronLeft />
          </button>
          Page {current} of {pages}
          <button
            aria-label="Next page"
            className="icon"
            disabled={current === pages}
            onClick={() => go(current + 1)}
          >
            <ChevronRight />
          </button>
        </div>
      )}
    </section>
  );
}
