import { Fragment, useCallback, useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import AdminBadge from '../../components/admin/AdminBadge';
import AdminDataTable from '../../components/admin/AdminDataTable';
import AdminEmpty from '../../components/admin/AdminEmpty';
import AdminPageHeader from '../../components/admin/AdminPageHeader';
import AdminPanel from '../../components/admin/AdminPanel';
import AdminStatCard from '../../components/admin/AdminStatCard';
import AdminToolbar from '../../components/admin/AdminToolbar';
import Select from '../../components/Select';
import { useAuth } from '../../context/AuthContext';
import { formatAdminDateTime } from '../../utils/adminFormat';
import { formatPremiumAmount } from '../../utils/premiumPricing';
import { ROUTES } from '../../routes';
import {
  CART_FILTERS,
  ORDER_STATUSES,
  ORDER_STATUS_BADGE,
  ORDER_STATUS_LABELS,
  SITE_LABELS,
  itemLines,
  nextSteps,
  parcelAddress,
} from '../../utils/shopAdmin';
import { supabase } from '../../utils/supabaseClient';

const inr = (n) => formatPremiumAmount(Number(n) || 0, 'INR');

const ORDER_COLUMNS = [
  { key: 'number', header: 'Order' },
  { key: 'buyer', header: 'Buyer' },
  { key: 'place', header: 'To' },
  { key: 'items', header: 'What' },
  { key: 'amount', header: 'Amount' },
  { key: 'status', header: 'Status' },
  { key: 'when', header: 'Placed' },
];

const CART_COLUMNS = [
  { key: 'who', header: 'Whose' },
  { key: 'items', header: 'In the cart' },
  { key: 'value', header: 'Value' },
  { key: 'site', header: 'Last on' },
  { key: 'updated', header: 'Last change' },
];

function OrderDetail({ order, busy, onMove }) {
  const steps = nextSteps(order.status);
  return (
    <div className="admin-shop-detail">
      <div>
        <h3 className="admin-panel-title">Send to</h3>
        <pre className="admin-shop-address">{parcelAddress(order)}</pre>
        <p className="admin-hint">
          {order.name} · <a href={`tel:+91${order.phone}`}>+91 {order.phone}</a>
          {order.email ? <> · <a href={`mailto:${order.email}`}>{order.email}</a></> : null}
        </p>
        <p className="admin-hint">
          <a href={`https://wa.me/91${order.phone}?text=${encodeURIComponent(`Hello ${order.name}, about your Yarn Trails order ${order.number}`)}`} target="_blank" rel="noreferrer">
            WhatsApp {order.name}
          </a>
        </p>
        {order.note ? <p className="admin-hint"><strong>Note:</strong> {order.note}</p> : null}
        <p className="admin-hint">
          UPI note to look for: <span className="admin-mono">{order.number}</span> · {inr(order.amount_inr)}
          {order.paid_claimed_at ? ` · said paid ${formatAdminDateTime(order.paid_claimed_at)}` : ''}
        </p>
      </div>
      <div>
        <h3 className="admin-panel-title">In the order</h3>
        <ul className="admin-shop-items">
          {(order.items || []).map((item, i) => (
            <li key={i}>
              <strong>{itemLines([item])[0]}</strong> · {inr(item.amount_inr ?? item.unit_inr)}
              {item.summary ? <span className="admin-hint"> {item.summary}</span> : null}
              {item.kind === 'gift' && item.gift ? (
                <span className="admin-hint"> Card from {item.gift.from}: “{item.gift.note}”</span>
              ) : null}
              {item.kind === 'print' ? <span className="admin-hint admin-mono"> book {item.bookId}</span> : null}
              {item.bookId && item.kind === 'gift' ? <span className="admin-hint admin-mono"> book {item.bookId}</span> : null}
            </li>
          ))}
        </ul>
        {steps.length ? (
          <div className="admin-actions">
            {steps.map((step) => (
              <button
                key={step.to}
                type="button"
                className={step.to === 'cancelled' || step.to === 'placed' ? 'btn-ghost' : 'btn-primary'}
                disabled={busy}
                onClick={() => {
                  if (step.to === 'cancelled' && !window.confirm(`Cancel ${order.number}?`)) return;
                  onMove(order, step.to);
                }}
              >
                {step.label}
              </button>
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
}

function AdminShop() {
  const { isAdmin } = useAuth();
  const [tab, setTab] = useState('orders');
  const [overview, setOverview] = useState(null);
  const [orders, setOrders] = useState([]);
  const [carts, setCarts] = useState([]);
  const [status, setStatus] = useState('');
  const [cartFilter, setCartFilter] = useState('all');
  const [open, setOpen] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [moving, setMoving] = useState(null);

  const fetchAll = useCallback(() => Promise.all([
    supabase.rpc('admin_shop_overview'),
    supabase.rpc('admin_list_orders', { p_status: status || null, p_user: null }),
    supabase.rpc('admin_list_carts', { p_filter: cartFilter, p_user: null }),
  ]), [status, cartFilter]);

  const apply = ([o, list, c]) => {
    const failed = o.error || list.error || c.error;
    setError(failed ? failed.message : null);
    setOverview(o.data || null);
    setOrders(Array.isArray(list.data) ? list.data : []);
    setCarts(Array.isArray(c.data) ? c.data : []);
    setLoading(false);
  };

  useEffect(() => {
    let live = true;
    fetchAll().then((results) => {
      if (live) apply(results);
    });
    return () => { live = false; };
  }, [fetchAll]);

  const load = async () => {
    setLoading(true);
    apply(await fetchAll());
  };

  const move = async (order, to) => {
    setMoving(order.id);
    setError(null);
    const { error: rpcError } = await supabase.rpc('admin_set_order_status', { p_id: order.id, p_status: to });
    setMoving(null);
    if (rpcError) {
      setError(rpcError.message);
      return;
    }
    await load();
  };

  if (!isAdmin) return <Navigate to={ROUTES.admin} replace />;

  const counts = overview?.orders || {};
  const toCheck = counts.paid_claimed ?? 0;

  return (
    <div className="admin-page admin-shop">
      <AdminPageHeader
        title="Shop"
        description="Carts and orders from book.yarntrails.com and gifts.yarntrails.com. Orders are paid by UPI: match the amount and the order number in the note, then mark it paid."
      />

      <div className="admin-stat-grid admin-stat-grid--flat">
        <AdminStatCard value={(overview?.open_carts ?? 0).toLocaleString()} label="Carts with something in" hint={`${(overview?.open_carts_signed_in ?? 0).toLocaleString()} signed in`} />
        <AdminStatCard value={inr(overview?.in_carts_inr)} label="Sitting in carts" />
        <AdminStatCard value={toCheck.toLocaleString()} label="Say paid: check UPI" hint={`${(counts.placed ?? 0).toLocaleString()} more waiting for payment`} />
        <AdminStatCard value={((counts.paid ?? 0) + (counts.packing ?? 0)).toLocaleString()} label="To pack and send" hint={`${(counts.sent ?? 0).toLocaleString()} sent`} />
        <AdminStatCard value={inr(overview?.paid_inr)} label="Paid" hint={`${inr(overview?.awaiting_payment_inr)} not paid yet`} />
      </div>

      <div className="admin-tabs" role="tablist" aria-label="Shop sections">
        <button type="button" role="tab" aria-selected={tab === 'orders'} className={`admin-tab${tab === 'orders' ? ' active' : ''}`} onClick={() => setTab('orders')}>
          Orders
        </button>
        <button type="button" role="tab" aria-selected={tab === 'carts'} className={`admin-tab${tab === 'carts' ? ' active' : ''}`} onClick={() => setTab('carts')}>
          Carts ({(overview?.open_carts ?? 0).toLocaleString()})
        </button>
      </div>

      {error ? <p className="admin-notice">{error}</p> : null}

      {tab === 'orders' ? (
        <AdminPanel padding={false}>
          <AdminToolbar
            left={(
              <Select
                id="shop-order-status"
                aria-label="Status"
                value={status}
                onChange={setStatus}
                options={[
                  { value: '', label: 'Every order' },
                  ...ORDER_STATUSES.map((s) => ({ value: s, label: `${ORDER_STATUS_LABELS[s]} (${(counts[s] ?? 0).toLocaleString()})` })),
                ]}
              />
            )}
            onRefresh={load}
          />
          {loading && orders.length === 0 ? (
            <AdminEmpty message="Loading orders…" />
          ) : orders.length === 0 ? (
            <AdminEmpty message={status ? 'No orders with this status.' : 'No orders yet.'} />
          ) : (
            <AdminDataTable
              columns={ORDER_COLUMNS}
              rows={orders}
              rowKey={(row) => row.id}
              onRowClick={(row) => setOpen(open === row.id ? null : row.id)}
              selectedRowKey={open}
              highlightRow={(row) => row.status === 'paid_claimed'}
              renderCell={(row, col) => {
                switch (col.key) {
                  case 'number':
                    return <span className="admin-mono">{row.number}</span>;
                  case 'buyer':
                    return (
                      <>
                        {row.name}
                        <span className="admin-hint"> {row.user_id ? <Link to={ROUTES.adminUser(row.user_id)} onClick={(e) => e.stopPropagation()}>{row.account_email || 'account'}</Link> : 'guest'}</span>
                      </>
                    );
                  case 'place':
                    return `${row.city} ${row.pin}`;
                  case 'items':
                    return itemLines(row.items).join(', ');
                  case 'amount':
                    return inr(row.amount_inr);
                  case 'status':
                    return <AdminBadge variant={ORDER_STATUS_BADGE[row.status] || 'neutral'}>{ORDER_STATUS_LABELS[row.status] || row.status}</AdminBadge>;
                  case 'when':
                    return formatAdminDateTime(row.created_at);
                  default:
                    return '—';
                }
              }}
            />
          )}
          {orders.filter((o) => o.id === open).map((order) => (
            <Fragment key={order.id}>
              <div className="admin-panel-title-row">
                <h2 className="admin-panel-title">Order {order.number}</h2>
                <button type="button" className="btn-ghost" onClick={() => setOpen(null)}>Close</button>
              </div>
              <OrderDetail order={order} busy={moving === order.id} onMove={move} />
            </Fragment>
          ))}
        </AdminPanel>
      ) : (
        <AdminPanel padding={false}>
          <AdminToolbar
            left={(
              <div className="admin-tabs" role="tablist" aria-label="Which carts">
                {CART_FILTERS.map((f) => (
                  <button key={f.value} type="button" role="tab" aria-selected={cartFilter === f.value} className={`admin-tab${cartFilter === f.value ? ' active' : ''}`} onClick={() => setCartFilter(f.value)}>
                    {f.label}
                  </button>
                ))}
              </div>
            )}
            onRefresh={load}
          />
          {loading && carts.length === 0 ? (
            <AdminEmpty message="Loading carts…" />
          ) : carts.length === 0 ? (
            <AdminEmpty message="No carts with anything in them." />
          ) : (
            <AdminDataTable
              columns={CART_COLUMNS}
              rows={carts}
              rowKey={(row) => row.id}
              renderCell={(row, col) => {
                switch (col.key) {
                  case 'who':
                    return row.user_id ? (
                      <Link to={ROUTES.adminUser(row.user_id)}>{row.display_name || row.email || 'Account'}</Link>
                    ) : (
                      <span className="admin-hint">Guest (not signed in)</span>
                    );
                  case 'items':
                    return itemLines(row.items).join(', ');
                  case 'value':
                    return inr(row.value_inr);
                  case 'site':
                    return SITE_LABELS[row.site_last] || '—';
                  case 'updated':
                    return formatAdminDateTime(row.updated_at);
                  default:
                    return '—';
                }
              }}
            />
          )}
          <p className="admin-hint admin-shop-footnote">Guest carts hold no name or address. They are deleted after 60 days without a change; carts that were ordered or merged into an account after 30.</p>
        </AdminPanel>
      )}
    </div>
  );
}

export default AdminShop;
