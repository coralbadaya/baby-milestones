import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import AdminBadge from './AdminBadge';
import AdminPanel from './AdminPanel';
import { ROUTES } from '../../routes';
import { formatAdminDateTime } from '../../utils/adminFormat';
import { formatPremiumAmount } from '../../utils/premiumPricing';
import { ORDER_STATUS_BADGE, ORDER_STATUS_LABELS, itemLines } from '../../utils/shopAdmin';
import { supabase } from '../../utils/supabaseClient';

const inr = (n) => formatPremiumAmount(Number(n) || 0, 'INR');

/** One user's cart and orders from the shop (book. and gifts.yarntrails.com). Admins only. */
function AdminUserShop({ userId }) {
  const [cart, setCart] = useState(null);
  const [orders, setOrders] = useState([]);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!userId) return undefined;
    let cancelled = false;
    Promise.all([
      supabase.rpc('admin_list_carts', { p_filter: 'all', p_user: userId }),
      supabase.rpc('admin_list_orders', { p_status: null, p_user: userId }),
    ]).then(([c, o]) => {
      if (cancelled) return;
      const failed = c.error || o.error;
      // Before the shop migration is applied the functions do not exist: say nothing.
      if (failed) setError(/function|does not exist/i.test(failed.message) ? null : failed.message);
      setCart(Array.isArray(c.data) && c.data.length ? c.data[0] : null);
      setOrders(Array.isArray(o.data) ? o.data : []);
    });
    return () => { cancelled = true; };
  }, [userId]);

  return (
    <AdminPanel>
      <h2 className="admin-panel-title">Shop</h2>
      {error ? <p className="admin-notice">{error}</p> : null}
      <p className="admin-hint">
        <strong>Cart:</strong>{' '}
        {cart ? `${itemLines(cart.items).join(', ')} · ${inr(cart.value_inr)} · changed ${formatAdminDateTime(cart.updated_at)}` : 'empty'}
      </p>
      {orders.length ? (
        <ul className="admin-shop-items">
          {orders.map((o) => (
            <li key={o.id}>
              <span className="admin-mono">{o.number}</span> · {inr(o.amount_inr)} ·{' '}
              <AdminBadge variant={ORDER_STATUS_BADGE[o.status] || 'neutral'}>{ORDER_STATUS_LABELS[o.status] || o.status}</AdminBadge>
              <span className="admin-hint"> {itemLines(o.items).join(', ')} · {formatAdminDateTime(o.created_at)}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="admin-hint">No orders.</p>
      )}
      <p className="admin-hint"><Link to={ROUTES.adminShop}>All carts and orders</Link></p>
    </AdminPanel>
  );
}

export default AdminUserShop;
