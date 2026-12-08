import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { getCategoryVisual, productImageFallback } from '../utils/productImage';

export default function CustomerDashboard() {
  const { user } = useAuth();
  const [cart, setCart] = useState({ items: [], totalQuantity: 0 });
  const [orders, setOrders] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([api.get('/cart'), api.get('/orders'), api.get('/categories')])
      .then(([cartResponse, orderResponse, categoryResponse]) => {
        setCart(cartResponse.data);
        setOrders(orderResponse.data);
        setCategories(categoryResponse.data);
      })
      .catch(requestError => setError(requestError.response?.data?.message || 'Unable to load your dashboard'))
      .finally(() => setLoading(false));
  }, []);

  const recentOrders = orders.slice(0, 4);

  return (
    <div className="container py-4 py-lg-5">
      {error && <div className="alert alert-danger" role="alert">{error}</div>}
      <section className="customer-hero mb-4">
        <span className="hero-eyebrow">YOUR FRESHMART</span>
        <h1 className="mt-2">Welcome, {user?.name || 'shopper'}</h1>
        <p className="mb-3">Fresh groceries and everyday essentials, ready when you are.</p>
        <div className="d-flex flex-wrap gap-2">
          <Link className="btn btn-success" to="/products">Browse products</Link>
          <Link className="btn btn-outline-success" to="/orders">Track an order</Link>
        </div>
      </section>
      <div className="row g-3 mb-4">
        <div className="col-6 col-lg-4">
          <Link to="/orders" className="stat-card stat-card-link">
            <span aria-hidden="true">▤</span><div><small>Your orders</small><strong>{loading ? '—' : orders.length}</strong></div>
          </Link>
        </div>
        <div className="col-6 col-lg-4">
          <Link to="/cart" className="stat-card stat-card-link">
            <span aria-hidden="true">🛒</span><div><small>Items in cart</small><strong>{loading ? '—' : cart.totalQuantity}</strong></div>
          </Link>
        </div>
        <div className="col-12 col-lg-4">
          <Link to="/profile" className="stat-card stat-card-link">
            <span aria-hidden="true">✓</span><div><small>Account</small><strong>Customer</strong></div>
          </Link>
        </div>
      </div>
      <div className="row g-4">
        <div className="col-lg-8">
          <section className="panel h-100 category-showcase-panel">
            <div className="dashboard-section-title category-showcase-header">
              <div>
                <span className="category-eyebrow">EXPLORE AISLES</span>
                <h2>Shop by category</h2>
              </div>
              <Link className="category-view-all" to="/products">
                All products <span aria-hidden="true">→</span>
              </Link>
            </div>
            {loading ? (
              <div className="row g-3" aria-busy="true">
                {Array.from({ length: 6 }).map((_, index) => (
                  <div className="col-6 col-md-4" key={index}>
                    <div className="category-showcase-skeleton" />
                  </div>
                ))}
              </div>
            ) : categories.length ? (
              <div className="row g-3">
                {categories.map(category => {
                  const visual = getCategoryVisual(category.name, category.description);
                  return (
                    <div className="col-6 col-md-4" key={category.id}>
                      <Link
                        className="category-showcase-card"
                        to={`/products?category=${encodeURIComponent(category.name)}`}
                      >
                        <div className="category-showcase-media">
                          <img
                            src={visual.image}
                            onError={event => { event.currentTarget.src = productImageFallback; }}
                            alt={category.name}
                            loading="lazy"
                          />
                        </div>
                        <div className="category-showcase-body">
                          <div className="category-showcase-text">
                            <strong>{category.name}</strong>
                            <span>{visual.tagline}</span>
                          </div>
                          <span className="category-showcase-arrow" aria-hidden="true">→</span>
                        </div>
                      </Link>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-muted mb-0">Categories will appear when products are available.</p>
            )}
          </section>
        </div>
        <div className="col-lg-4">
          <section className="panel h-100">
            <div className="dashboard-section-title"><h2>Your account</h2></div>
            <p className="mb-2"><strong>{user?.email}</strong></p>
            <p className="mb-2">{user?.mobile || 'Add a mobile number to your profile for delivery updates.'}</p>
            <p className="small text-muted mb-3">{user?.address || 'No default delivery address saved yet.'}</p>
            <Link className="btn btn-outline-success btn-sm" to="/profile">Manage profile</Link>
          </section>
        </div>
        <div className="col-12">
          <section className="panel">
            <div className="dashboard-section-title"><h2>Recent orders</h2><Link to="/orders">View order history</Link></div>
            {loading ? (
              <p className="text-muted mb-0">Loading recent orders…</p>
            ) : recentOrders.length ? (
              <div className="table-responsive">
                <table className="table align-middle mb-0">
                  <thead><tr><th>Order</th><th>Date</th><th>Amount</th><th>Status</th></tr></thead>
                  <tbody>
                    {recentOrders.map(order => (
                      <tr key={order.id}>
                        <td className="fw-semibold"><Link to="/orders">{order.order_number}</Link></td>
                        <td>{new Date(order.order_date).toLocaleDateString('en-IN')}</td>
                        <td>₹{Number(order.total_amount).toFixed(2)}</td>
                        <td><span className={`status-badge ${order.status === 'Cancelled' ? 'status-badge-danger' : ''}`}>{order.status}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="empty-state">
                <p className="mb-3">No orders yet. Your order tracking will appear here after checkout.</p>
                <Link className="btn btn-success" to="/products">Start shopping</Link>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
