import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';

const trackingStages = ['Order Placed', 'Confirmed', 'Packed', 'Out for Delivery', 'Delivered'];
const statusFilters = [
  ['all', 'All'],
  ['active', 'Active'],
  ['Delivered', 'Delivered'],
  ['Cancelled', 'Cancelled']
];

function OrderProgress({ status }) {
  if (status === 'Cancelled') {
    return <p className="order-cancelled mb-0" role="status">This order was cancelled.</p>;
  }
  const activeStage = trackingStages.indexOf(status);
  return (
    <ol className="order-progress" aria-label={`Order progress: ${status}`}>
      {trackingStages.map((stage, index) => (
        <li className={index <= activeStage ? 'is-complete' : ''} key={stage}>
          <span aria-hidden="true">{index < activeStage ? '✓' : index + 1}</span>
          <small>{stage}</small>
        </li>
      ))}
    </ol>
  );
}

export default function Orders() {
  const [orders, setOrders] = useState([]);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [filter, setFilter] = useState('all');
  const [cancellingId, setCancellingId] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const response = await api.get('/orders');
      setOrders(response.data);
      setError('');
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to load orders');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    if (!selectedOrder) return undefined;
    const onKeyDown = event => {
      if (event.key === 'Escape') setSelectedOrder(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedOrder]);

  const cancel = async id => {
    if (!window.confirm('Cancel this order?')) return;
    setCancellingId(id);
    setError('');
    try {
      await api.put(`/orders/${id}/status`, { status: 'Cancelled' });
      if (selectedOrder?.id === id) setSelectedOrder(null);
      await load();
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to cancel order');
    } finally {
      setCancellingId(null);
    }
  };

  const view = async id => {
    try {
      const response = await api.get(`/orders/${id}`);
      setSelectedOrder(response.data);
      setError('');
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to load order details');
    }
  };

  const filteredOrders = orders.filter(order => {
    if (filter === 'all') return true;
    if (filter === 'active') return !['Delivered', 'Cancelled'].includes(order.status);
    return order.status === filter;
  });

  return (
    <div className="container py-4 py-lg-5">
      <div className="section-heading">
        <div><small>ORDER HISTORY</small><h1 className="h2 mb-0">Track your orders</h1></div>
        <button type="button" className="btn btn-outline-success" onClick={load} disabled={loading}>{loading ? 'Loading…' : '↻ Refresh'}</button>
      </div>
      {error && <div className="alert alert-danger" role="alert">{error}</div>}
      {orders.length > 0 && (
        <div className="d-flex flex-wrap gap-2 mb-4" role="group" aria-label="Filter orders by status">
          {statusFilters.map(([key, label]) => (
            <button
              key={key}
              type="button"
              className={`btn btn-sm ${filter === key ? 'btn-success' : 'btn-outline-success'}`}
              onClick={() => setFilter(key)}
            >
              {label}
            </button>
          ))}
        </div>
      )}
      {loading && !orders.length ? (
        <div className="panel text-center py-5" role="status">Loading your orders…</div>
      ) : !orders.length ? (
        <div className="empty-state">
          <h4>No orders yet</h4>
          <p>After checkout, order status and delivery progress will appear here.</p>
          <Link className="btn btn-success" to="/products">Start Shopping</Link>
        </div>
      ) : !filteredOrders.length ? (
        <div className="empty-state">
          <h4>No orders match this filter</h4>
          <button type="button" className="btn btn-outline-success mt-2" onClick={() => setFilter('all')}>Show all orders</button>
        </div>
      ) : (
        <div className="row g-3">
          {filteredOrders.map(order => (
            <div className="col-12" key={order.id}>
              <section className="panel order-history-card">
                <div className="order-row">
                  <div><small>ORDER</small><h5>{order.order_number}</h5><p>{new Date(order.order_date).toLocaleString('en-IN')}</p></div>
                  <div><small>AMOUNT</small><h5>₹{Number(order.total_amount).toFixed(2)}</h5></div>
                  <div><small>STATUS</small><br/><span className={`status-badge ${order.status === 'Cancelled' ? 'status-badge-danger' : ''}`}>{order.status}</span></div>
                  <button type="button" className="btn btn-outline-success btn-sm" onClick={() => view(order.id)}>Details</button>
                  {['Order Placed', 'Confirmed'].includes(order.status) && (
                    <button
                      type="button"
                      className="btn btn-outline-danger btn-sm"
                      disabled={cancellingId === order.id}
                      onClick={() => cancel(order.id)}
                    >
                      {cancellingId === order.id ? 'Cancelling…' : 'Cancel'}
                    </button>
                  )}
                </div>
                <OrderProgress status={order.status}/>
              </section>
            </div>
          ))}
        </div>
      )}
      {selectedOrder && (
        <div
          className="modal d-block"
          role="dialog"
          aria-modal="true"
          aria-labelledby="customer-order-details-title"
          style={{ backgroundColor: 'rgba(0,0,0,.5)' }}
          onClick={event => { if (event.target === event.currentTarget) setSelectedOrder(null); }}
        >
          <div className="modal-dialog modal-lg modal-dialog-scrollable">
            <div className="modal-content">
              <div className="modal-header">
                <h2 className="modal-title fs-5" id="customer-order-details-title">Order {selectedOrder.order_number}</h2>
                <button type="button" className="btn-close" aria-label="Close order details" onClick={() => setSelectedOrder(null)}/>
              </div>
              <div className="modal-body">
                <OrderProgress status={selectedOrder.status}/>
                <p className="mt-3 mb-1"><strong>Placed:</strong> {new Date(selectedOrder.order_date).toLocaleString('en-IN')}</p>
                <p className="mb-1"><strong>Delivery address:</strong> {selectedOrder.delivery_address}</p>
                <p><strong>Payment:</strong> {selectedOrder.payment?.payment_method || '-'} ({selectedOrder.payment?.status || '-'})</p>
                <div className="table-responsive">
                  <table className="table">
                    <thead><tr><th>Product</th><th>Quantity</th><th>Price</th><th>Subtotal</th></tr></thead>
                    <tbody>
                      {selectedOrder.items.map(item => (
                        <tr key={item.id}>
                          <td>{item.name}</td>
                          <td>{item.quantity}</td>
                          <td>₹{Number(item.price_at_purchase).toFixed(2)}</td>
                          <td>₹{(Number(item.price_at_purchase) * item.quantity).toFixed(2)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <p className="mb-0 text-end"><strong>Order total: ₹{Number(selectedOrder.total_amount).toFixed(2)}</strong></p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
