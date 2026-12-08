import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import { useCart } from '../context/CartContext';
import { getProductImage, productImageFallback } from '../utils/productImage';

const FREE_DELIVERY_THRESHOLD = 499;

export default function Cart() {
  const { refreshCart } = useCart();
  const [cart, setCart] = useState({ items: [], subtotal: 0, totalQuantity: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const response = await api.get('/cart');
      setCart(response.data);
      setError('');
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to load your cart. Please refresh and try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const update = async (item, quantity) => {
    setBusy(true);
    try {
      await api.put(`/cart/update/${item.id}`, { quantity });
      await Promise.all([load(), refreshCart()]);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to update this item.');
    } finally {
      setBusy(false);
    }
  };

  const remove = async item => {
    setBusy(true);
    try {
      await api.delete(`/cart/remove/${item.id}`);
      await Promise.all([load(), refreshCart()]);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to remove this item.');
    } finally {
      setBusy(false);
    }
  };

  const clear = async () => {
    if (!window.confirm('Clear all items from your cart?')) return;
    setBusy(true);
    try {
      await api.delete('/cart/clear');
      await Promise.all([load(), refreshCart()]);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to clear your cart.');
    } finally {
      setBusy(false);
    }
  };

  const parseDate = value => {
    if (!value) return null;
    const parsed = new Date(value);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  };
  const formatDate = value => {
    const d = parseDate(value);
    return d ? d.toLocaleDateString('en-IN', { day: '2-digit', month: '2-digit', year: 'numeric' }) : '';
  };
  const formatTime = value => {
    const d = parseDate(value);
    return d ? d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : '';
  };

  const subtotal = Number(cart.subtotal || 0);
  const delivery = subtotal >= FREE_DELIVERY_THRESHOLD ? 0 : 49;
  const amountForFreeDelivery = Math.max(0, FREE_DELIVERY_THRESHOLD - subtotal);
  const hasStockIssue = cart.items.some(item => item.quantity > item.stock_quantity);

  return (
    <div className="container py-4 py-lg-5">
      <div className="section-heading">
        <div><small>YOUR BASKET</small><h1 className="h2 mb-0">Shopping cart</h1></div>
        <Link to="/products">Continue shopping</Link>
      </div>
      {error && <div className="alert alert-danger" role="alert">{error}</div>}
      {loading ? (
        <div className="panel text-center py-5" role="status">Loading your cart…</div>
      ) : !cart.items.length ? (
        <div className="empty-state">
          <h4>Your cart is empty</h4>
          <p className="text-muted">Browse fresh groceries and add items to get started.</p>
          <Link className="btn btn-success" to="/products">Continue Shopping</Link>
        </div>
      ) : (
        <div className="row g-4">
          <div className="col-lg-8">
            {cart.items.map(item => (
              <div className="cart-item" key={item.id}>
                <Link to={`/products/${item.product_id}`}>
                  <img src={getProductImage(item.image_url)} onError={event => { event.currentTarget.src = productImageFallback; }} alt={item.name}/>
                </Link>
                <div className="cart-info">
                  <small>{item.category}</small>
                  <h5><Link to={`/products/${item.product_id}`} className="product-title-link">{item.name}</Link></h5>
                  <strong>₹{Number(item.price_at_addition).toFixed(2)}</strong>
                  {parseDate(item.added_at) && (
                    <div className="added-time">
                      <time dateTime={parseDate(item.added_at).toISOString()}>Added {formatDate(item.added_at)} at {formatTime(item.added_at)}</time>
                    </div>
                  )}
                  {item.stock_quantity < item.quantity && (
                    <small className="text-danger d-block mt-1">
                      {item.stock_quantity > 0 ? `Only ${item.stock_quantity} left in stock` : 'Currently out of stock'}
                    </small>
                  )}
                </div>
                <div className="quantity-control" aria-label={`Quantity for ${item.name}`}>
                  <button type="button" aria-label={`Decrease ${item.name}`} onClick={() => update(item, item.quantity - 1)} disabled={busy || item.quantity <= 1}>−</button>
                  <span>{item.quantity}</span>
                  <button type="button" aria-label={`Increase ${item.name}`} onClick={() => update(item, item.quantity + 1)} disabled={busy || item.quantity >= item.stock_quantity}>+</button>
                </div>
                <div className="cart-actions">
                  <div><small className="text-muted d-block">Subtotal</small><strong>₹{(Number(item.price_at_addition) * item.quantity).toFixed(2)}</strong></div>
                  <button type="button" onClick={() => remove(item)} disabled={busy}>Remove</button>
                </div>
              </div>
            ))}
            <div className="d-flex justify-content-between mt-3">
              <Link className="btn btn-outline-success" to="/products">Continue shopping</Link>
              <button type="button" className="btn btn-link text-danger" onClick={clear} disabled={busy}>Clear cart</button>
            </div>
          </div>
          <div className="col-lg-4">
            <div className="order-summary">
              <h4>Order Summary</h4>
              <div className="delivery-note">
                {delivery === 0 ? (
                  <span className="text-success fw-semibold">✓ Free delivery unlocked</span>
                ) : (
                  <span className="text-muted">Add <strong>₹{amountForFreeDelivery.toFixed(2)}</strong> more for free delivery</span>
                )}
              </div>
              <div><span>Subtotal ({cart.totalQuantity} items)</span><strong>₹{subtotal.toFixed(2)}</strong></div>
              <div><span>Delivery</span><strong>{delivery ? `₹${delivery}` : 'Free'}</strong></div>
              <hr/>
              <div className="total"><span>Total</span><strong>₹{(subtotal + delivery).toFixed(2)}</strong></div>
              {hasStockIssue ? (
                <div className="alert alert-warning py-2 px-3 small mt-3 mb-0">Adjust out-of-stock quantities before checkout.</div>
              ) : (
                <Link className="btn btn-success w-100 mt-3" to="/checkout">Proceed to Checkout</Link>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
