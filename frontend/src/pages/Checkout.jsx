import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';

export default function Checkout() {
  const { user } = useAuth();
  const { resetCart } = useCart();
  const [cart, setCart] = useState({ items: [], subtotal: 0, totalQuantity: 0 });
  const [address, setAddress] = useState(user?.address || '');
  const [paymentMethod, setPaymentMethod] = useState('COD');
  const [error, setError] = useState('');
  const [confirmation, setConfirmation] = useState(null);
  const [loading, setLoading] = useState(true);
  const [placing, setPlacing] = useState(false);

  useEffect(() => {
    api.get('/cart')
      .then(response => setCart(response.data))
      .catch(requestError => setError(requestError.response?.data?.message || 'Unable to load your cart.'))
      .finally(() => setLoading(false));
  }, []);

  const place = async () => {
    setError('');
    if (!address.trim()) {
      setError('Enter a delivery address to continue.');
      return;
    }
    setPlacing(true);
    try {
      const response = await api.post('/orders', { address: address.trim(), paymentMethod });
      setConfirmation(response.data);
      resetCart();
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to place order');
    } finally {
      setPlacing(false);
    }
  };

  const subtotal = Number(cart.subtotal || 0);
  const delivery = subtotal >= 499 ? 0 : 49;

  if (confirmation) {
    return (
      <div className="container py-5">
        <div className="confirmation">
          <div className="confirm-icon">✓</div>
          <h2>Order placed successfully!</h2>
          <p>Order number: <strong>{confirmation.orderNumber}</strong></p>
          <p>Total: <strong>₹{Number(confirmation.total).toFixed(2)}</strong></p>
          <div className="d-flex justify-content-center flex-wrap gap-2 mt-4">
            <Link className="btn btn-success" to="/orders">View My Orders</Link>
            <Link className="btn btn-outline-success" to="/products">Continue Shopping</Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container py-4 py-lg-5">
      <div className="section-heading">
        <div><small>ALMOST THERE</small><h1 className="h2 mb-0">Checkout</h1></div>
        <Link to="/cart">Back to cart</Link>
      </div>
      {error && <div className="alert alert-danger" role="alert">{error}</div>}
      {loading ? (
        <div className="panel text-center py-5" role="status">Loading your order…</div>
      ) : !cart.items.length ? (
        <div className="empty-state">
          <h4>No items to checkout</h4>
          <Link className="btn btn-success" to="/products">Continue shopping</Link>
        </div>
      ) : (
        <div className="row g-4">
          <div className="col-lg-7">
            <div className="panel">
              <h4>Delivery details</h4>
              <p className="mb-1"><strong>{user?.name}</strong>{user?.mobile ? ` · ${user.mobile}` : ''}</p>
              <label className="form-label mt-2" htmlFor="delivery-address">Delivery address</label>
              <textarea
                id="delivery-address"
                className="form-control"
                rows="3"
                value={address}
                onChange={event => setAddress(event.target.value)}
                placeholder="House/Flat no., street, landmark, city, pincode"
                required
                autoComplete="street-address"
              />
            </div>
            <div className="panel mt-3">
              <h4>Payment method</h4>
              <label className="payment-option d-block">
                <input type="radio" name="payment" value="COD" checked={paymentMethod === 'COD'} onChange={() => setPaymentMethod('COD')}/>
                <strong>Cash on Delivery</strong>
              </label>
              <div className="payment-option text-muted">
                <input type="radio" name="payment" disabled/>
                <strong>Online Payment</strong> <small>(Unavailable until a payment gateway is configured)</small>
              </div>
            </div>
          </div>
          <div className="col-lg-5">
            <div className="order-summary">
              <h4>Your order</h4>
              {cart.items.map(item => (
                <div key={item.id}>
                  <span>{item.name} × {item.quantity}</span>
                  <strong>₹{(Number(item.price_at_addition) * item.quantity).toFixed(2)}</strong>
                </div>
              ))}
              <hr/>
              <div><span>Subtotal</span><strong>₹{subtotal.toFixed(2)}</strong></div>
              <div><span>Delivery {delivery === 0 ? '(Free ₹499+)' : ''}</span><strong>{delivery ? `₹${delivery}` : 'Free'}</strong></div>
              <div className="total"><span>Total</span><strong>₹{(subtotal + delivery).toFixed(2)}</strong></div>
              <button type="button" className="btn btn-success w-100 mt-3" onClick={place} disabled={placing || !address.trim()}>
                {placing ? 'Placing order…' : 'Place order'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
