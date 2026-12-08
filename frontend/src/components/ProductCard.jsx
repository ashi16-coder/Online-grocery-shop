import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { Link, useNavigate } from 'react-router-dom';
import { useState } from 'react';
import {
  getProductImage,
  productImageFallback
} from '../utils/productImage';

export default function ProductCard({ product, onAdded }) {
  const { user } = useAuth();
  const { refreshCart } = useCart();
  const navigate = useNavigate();

  const [adding, setAdding] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  const stock = Number(product.stock_quantity || 0);

  const hasDiscount =
    product.discount_price &&
    Number(product.discount_price) < Number(product.price);

  const effectivePrice = Number(
    product.effective_price ||
    product.discount_price ||
    product.price
  );

  const discountPercent = hasDiscount
    ? Math.round(
        ((Number(product.price) - Number(product.discount_price)) /
          Number(product.price)) * 100
      )
    : 0;

  const addToCart = async () => {
    if (!user) {
      navigate('/login');
      return;
    }

    if (user.role !== 'customer' || stock < 1) return;

    setAdding(true);
    setError('');
    setFeedback('');

    try {
      await api.post('/cart/add', {
        productId: product.id,
        quantity: 1
      });

      await refreshCart();

      setFeedback('Added to cart successfully');

      if (onAdded) onAdded();

    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Unable to add product. Please try again.'
      );
    } finally {
      setAdding(false);
    }
  };

  return (
    <article className="card product-card h-100">

      <Link
        to={`/products/${product.id}`}
        className="product-image-wrap d-block"
      >
        {hasDiscount && (
          <span className="discount-badge">
            {discountPercent}% OFF
          </span>
        )}

        <img
          src={getProductImage(product.image_url)}
          onError={event => {
            event.currentTarget.onerror = null;
            event.currentTarget.src = productImageFallback;
          }}
          className="card-img-top"
          alt={product.name}
          loading="lazy"
        />
      </Link>

      <div className="card-body d-flex flex-column">

        <small className="text-success fw-semibold">
          {product.category || 'Groceries'}
        </small>

        <h5 className="card-title mt-2">
          <Link
            to={`/products/${product.id}`}
            className="product-title-link"
          >
            {product.name}
          </Link>
        </h5>

        <div className="mt-auto">

          <div className="d-flex align-items-center gap-2 flex-wrap">
            <strong className="text-success fs-5">
              ₹{effectivePrice.toFixed(2)}
            </strong>

            {hasDiscount && (
              <del className="text-muted small">
                ₹{Number(product.price).toFixed(2)}
              </del>
            )}
          </div>

          <small className={stock > 0 ? 'stock-in' : 'stock-out'}>
            {stock > 0 ? '✓ In Stock' : 'Currently Unavailable'}
          </small>

          <button
            type="button"
            className="btn btn-success w-100 mt-3"
            disabled={stock < 1 || adding}
            onClick={addToCart}
          >
            {adding
              ? 'Adding...'
              : stock < 1
                ? 'Out of Stock'
                : '🛒 Add to Cart'}
          </button>

          {feedback && (
            <small className="text-success d-block mt-2" role="status">
              ✓ {feedback}
            </small>
          )}

          {error && (
            <small className="text-danger d-block mt-2" role="alert">
              {error}
            </small>
          )}

        </div>
      </div>
    </article>
  );
}