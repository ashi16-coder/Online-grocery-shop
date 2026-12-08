import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { getProductImage, productImageFallback } from '../utils/productImage';

export default function ProductDetails() {
  const { id } = useParams();
  const { user } = useAuth();
  const { refreshCart } = useCart();
  const navigate = useNavigate();

  const [product, setProduct] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    setQuantity(1);

    api.get(`/products/${id}`)
      .then(response => {
        if (active) setProduct(response.data);
      })
      .catch(requestError => {
        if (active) {
          setProduct(null);
          setError(requestError.response?.data?.message || 'Unable to load product');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => { active = false; };
  }, [id]);

  const addToCart = async () => {
    if (!user) return navigate('/login');
    if (user.role !== 'customer') return;

    setError('');
    setAdding(true);

    try {
      await api.post('/cart/add', {
        productId: product.id,
        quantity
      });
      await refreshCart();
      navigate('/cart');
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to add product to cart');
    } finally {
      setAdding(false);
    }
  };

  if (loading) {
    return (
      <div className="container py-5 text-center">
        <div className="spinner-border text-success" role="status">
          <span className="visually-hidden">Loading...</span>
        </div>
        <p className="mt-3 text-muted">Loading fresh products...</p>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="container py-5">
        <div className="alert alert-warning">
          {error || 'Product not found'}
        </div>
        <Link to="/products" className="btn btn-outline-success">
          Back to products
        </Link>
      </div>
    );
  }

  const hasDiscount =
    Number(product.discount_price) > 0 &&
    Number(product.discount_price) < Number(product.price);

  const price = Number(hasDiscount ? product.discount_price : product.price);
  const originalPrice = Number(product.price);
  const savings = hasDiscount ? originalPrice - price : 0;
  const discountPercent = hasDiscount
    ? Math.round((savings / originalPrice) * 100)
    : 0;

  const stock = Math.max(0, Number(product.stock_quantity) || 0);

  return (
    <div className="product-details-page">
      <div className="container py-4 py-md-5">

        <nav className="product-breadcrumb mb-4" aria-label="breadcrumb">
          <Link to="/">Home</Link>
          <span>/</span>
          <Link to="/products">Products</Link>
          <span>/</span>
          <span>{product.name}</span>
        </nav>

        {error && (
          <div className="alert alert-danger" role="alert">
            {error}
          </div>
        )}

        <div className="product-details-card">
          <div className="row g-0">

            <div className="col-lg-6">
              <div className="product-details-image">
                {hasDiscount && (
                  <span className="details-discount-badge">
                    {discountPercent}% OFF
                  </span>
                )}

                <img
                  src={getProductImage(product.image_url)}
                  onError={event => {
                    event.currentTarget.onerror = null;
                    event.currentTarget.src = productImageFallback;
                  }}
                  alt={product.name}
                />
              </div>
            </div>

            <div className="col-lg-6">
              <div className="product-details-info">

                <span className="product-category-label">
                  {product.category}
                </span>

                <h1>{product.name}</h1>

                <p className="product-description">
                  {product.description || 'Fresh quality products, carefully selected for your everyday needs.'}
                </p>

                <div className="product-details-price">
                  <strong>₹{price.toFixed(2)}</strong>

                  {hasDiscount && (
                    <>
                      <del>₹{originalPrice.toFixed(2)}</del>
                      <span className="saving-label">
                        Save ₹{savings.toFixed(2)}
                      </span>
                    </>
                  )}
                </div>

                <div className={`product-availability ${stock > 0 ? 'available' : 'unavailable'}`}>
                  <span className="availability-dot"></span>
                  {stock > 0 ? `${stock} items available` : 'Currently unavailable'}
                </div>

                <hr />

                <label htmlFor="product-quantity" className="form-label fw-semibold">
                  Select quantity
                </label>

                <div className="product-purchase-actions">
                  <input
                    id="product-quantity"
                    className="form-control quantity-input"
                    type="number"
                    min="1"
                    max={stock}
                    value={quantity}
                    onChange={event => {
                      const value = Number(event.target.value) || 1;
                      setQuantity(Math.max(1, Math.min(value, stock || 1)));
                    }}
                    disabled={stock < 1 || adding}
                  />

                  <button
                    type="button"
                    className="btn btn-success product-add-button"
                    onClick={addToCart}
                    disabled={stock < 1 || user?.role === 'admin' || adding}
                  >
                    {adding
                      ? 'Adding...'
                      : stock < 1
                        ? 'Out of Stock'
                        : 'Add to Cart'}
                  </button>
                </div>

                {user?.role === 'admin' && (
                  <small className="text-muted d-block mt-2">
                    Admin accounts cannot add products to the cart.
                  </small>
                )}

                <Link to="/products" className="continue-shopping-link">
                  ← Continue shopping
                </Link>

                <div className="product-trust-info">
                  <div>✓ Quality products</div>
                  <div>✓ Easy ordering</div>
                  <div>✓ Fresh shopping experience</div>
                </div>

              </div>
            </div>

          </div>
        </div>
      </div>
    </div>
  );
}