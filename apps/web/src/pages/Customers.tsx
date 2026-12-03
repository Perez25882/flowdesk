import { useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { useCustomers, type Customer } from '@/hooks/useCustomers';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { Avatar, Chip, Icon } from '@/components/ember/kit';
import { ago } from '@/components/messages/ConversationList';
import CustomerInsights from '@/components/customers/CustomerInsights';
import CustomerProfile from '@/pages/CustomerProfile';
import { customerLabel, formatCurrency } from '@/lib/utils';
import '@/styles/ember/customers.css';

type Filter = 'all' | 'regular' | 'owes' | 'blocked';
const FILTERS: [Filter, string][] = [['all', 'All'], ['regular', 'Regulars'], ['owes', 'Owes money'], ['blocked', 'Blocked']];
// The API pages at 20 by default, so a full page of debtors may mean more.
const PAGE = 20;

/** The one chip a row has room for: money owed first, then blocked, then regular, then their first tag. */
function rowChip(customer: Customer): React.JSX.Element | null {
  if (customer.outstandingBalance > 0) return <Chip tone="pend">Owes {formatCurrency(customer.outstandingBalance)}</Chip>;
  if (customer.blacklisted) return <Chip tone="canc">Blocked</Chip>;
  if (customer.vip) return <Chip tone="done">Regular</Chip>;
  return customer.tags[0] ? <Chip tone="proc">{customer.tags[0]}</Chip> : null;
}

/**
 * Customers, as the approved mock: the list on the left and the customer
 * picked from it on the right. With nobody picked the right side shows the
 * patterns across all of them. On a phone it is one or the other.
 */
export default function CustomersPage(): React.JSX.Element {
  const { id } = useParams<{ id: string }>();
  const [params] = useSearchParams();
  const [filter, setFilter] = useState<Filter>('all');
  const [search, setSearch] = useState('');
  const [tag, setTag] = useState('');
  const query = useDebouncedValue(search.trim(), 250);
  const list = useCustomers(query || undefined, tag.trim() || undefined, filter === 'owes');
  const owing = useCustomers(undefined, undefined, true);
  const rows = list.data?.filter((c) => (filter === 'regular' ? c.vip : filter === 'blocked' ? c.blacklisted : true));
  const owingCount = owing.data?.length ?? 0;
  const patterns = !id && params.get('view') === 'patterns';
  const filtered = filter !== 'all' || query.length > 0 || tag.trim().length > 0;

  return (
    <div className={`em-page em-cust${id || patterns ? ' open' : ''}`}>
      <section className="card list" aria-label="Customer list">
        <div className="lh">
          <div className="hrow">
            <h1>Customers</h1>
            <Link className="lnk" to="/customers?view=patterns" aria-current={patterns ? 'page' : undefined}>Patterns</Link>
          </div>
          <div className="em-seg" role="tablist" aria-label="Show">
            {FILTERS.map(([value, label]) => (
              <button key={value} type="button" role="tab" aria-selected={filter === value} onClick={() => setFilter(value)}>
                {label}
                {value === 'owes' && owingCount > 0 && <em className="hot">{owingCount >= PAGE ? `${PAGE}+` : owingCount}</em>}
              </button>
            ))}
          </div>
          <label className="em-search">
            <Icon name="search" size={17} />
            <input type="search" value={search} onChange={(event) => setSearch(event.target.value)}
              placeholder="Search name or phone" aria-label="Search customers by name or number" />
          </label>
          <label className="tagf">
            Tag
            <input value={tag} onChange={(event) => setTag(event.target.value)} placeholder="any" aria-label="Filter customers by tag" />
          </label>
        </div>

        <div className="rows">
          {list.isPending && <p className="msg" role="status">Loading customers…</p>}
          {list.isError && (
            <p className="msg" role="alert">Customers could not load.<button type="button" onClick={() => void list.refetch()}>Try again</button></p>
          )}
          {rows && rows.length === 0 && (
            <div className="msg">
              <b>{filtered ? 'No matches' : 'No customers yet'}</b>
              {filtered ? 'Try part of a name, or the last digits of a number.' : 'Customers appear the first time someone messages you.'}
              {filtered && <button type="button" onClick={() => { setFilter('all'); setSearch(''); setTag(''); }}>Clear filters</button>}
            </div>
          )}
          {rows?.map((customer) => {
            const name = customerLabel(customer);
            return (
              <Link key={customer.id} to={`/customers/${customer.id}`} className="cr" aria-current={customer.id === id ? 'page' : undefined}>
                <Avatar name={name} size={38} />
                <span className="cx">
                  <b>{name}</b>
                  <small>{customer.totalOrders} order{customer.totalOrders === 1 ? '' : 's'} · {formatCurrency(customer.totalSpend).replace(/\.00$/, '')}</small>
                </span>
                <span className="ce">
                  {customer.lastInteractionAt && <span className="mono">{ago(customer.lastInteractionAt)}</span>}
                  {rowChip(customer)}
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      <section className="card side pro" aria-label={id ? 'Customer' : 'Patterns'}>
        {id ? <CustomerProfile key={id} id={id} /> : <CustomerInsights />}
      </section>
    </div>
  );
}
