import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import api from '../services/api';
import ProductCard from '../components/ProductCard';

export default function Products() {
  const [params, setParams] = useSearchParams();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState(params.get('search') || '');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const response = await api.get('/products', {
        params: Object.fromEntries(params)
      });
      setProducts(response.data);
      setError('');
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ||
        'Unable to load products. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  }, [params]);

  useEffect(() => {
    setSearch(params.get('search') || '');

    api.get('/categories')
      .then(response => setCategories(response.data))
      .catch(requestError =>
        setError(requestError.response?.data?.message || 'Unable to load categories.')
      );

    load();
  }, [params, load]);

  const setFilter = (key, value) => {
    const next = new URLSearchParams(params);
    const normalized = typeof value === 'string' ? value.trim() : value;

    normalized ? next.set(key, normalized) : next.delete(key);
    setParams(next);
  };

  const handleSearchSubmit = event => {
    event.preventDefault();
    setFilter('search', search);
  };

  const clearFilters = () => {
    setSearch('');
    setParams({});
  };

  const hasActiveFilters = Boolean(
    params.get('search') ||
    params.get('category') ||
    params.get('sort') ||
    params.get('availability') ||
    params.get('discount')
  );

  return (
    <div className="products-page">
      <div className="container py-4 py-lg-5">

        {/* Page Heading */}
        <div className="products-hero mb-4">
          <div>
            <span className="products-eyebrow">FRESHNESS AT YOUR DOORSTEP</span>
            <h1>Explore Our Products</h1>
            <p>
              Everything you need for your everyday shopping,
              fresh and ready for you.
            </p>
          </div>

          <div className="products-count">
            <strong>{loading ? '...' : products.length}</strong>
            <span>Products</span>
          </div>
        </div>

        {error && (
          <div className="alert alert-danger" role="alert">
            {error}
          </div>
        )}

        {/* Search and Filters */}
        <div className="products-filter-panel mb-4">

          <form className="products-search" onSubmit={handleSearchSubmit}>
            <span className="search-symbol">⌕</span>
            <input
              aria-label="Search products"
              value={search}
              onChange={event => setSearch(event.target.value)}
              placeholder="Search for fruits, vegetables, groceries..."
            />
            <button type="submit">Search</button>
          </form>

          <div className="products-filter-grid">

            <select
              aria-label="Filter by category"
              className="form-select"
              value={params.get('category') || ''}
              onChange={event => setFilter('category', event.target.value)}
            >
              <option value="">All Categories</option>
              {categories.map(category => (
                <option key={category.id} value={category.name}>
                  {category.name}
                </option>
              ))}
            </select>

            <select
              aria-label="Sort products"
              className="form-select"
              value={params.get('sort') || ''}
              onChange={event => setFilter('sort', event.target.value)}
            >
              <option value="">Sort By</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
            </select>

            <select
              aria-label="Filter by availability"
              className="form-select"
              value={params.get('availability') || ''}
              onChange={event => setFilter('availability', event.target.value)}
            >
              <option value="">All Availability</option>
              <option value="in">In Stock</option>
              <option value="out">Out of Stock</option>
            </select>

            <select
              aria-label="Filter by discount"
              className="form-select"
              value={params.get('discount') || ''}
              onChange={event => setFilter('discount', event.target.value)}
            >
              <option value="">All Prices</option>
              <option value="true">Discounted Products</option>
            </select>

          </div>

          {hasActiveFilters && (
            <button
              type="button"
              className="clear-filters"
              onClick={clearFilters}
            >
              ✕ Clear all filters
            </button>
          )}
        </div>

        {/* Product Heading */}
        <div className="products-result-heading">
          <div>
            <h2>Our Fresh Collection</h2>
            <p>Discover quality products for your home.</p>
          </div>
          {!loading && (
            <span>{products.length} results</span>
          )}
        </div>

        {/* Products */}
        {loading ? (
          <div className="products-loading" role="status">
            <div className="spinner-border text-success"></div>
            <p>Finding fresh products for you...</p>
          </div>
        ) : (
          <>
            <div className="row g-3 g-md-4">
              {products.map(product => (
                <div className="col-6 col-md-4 col-lg-3" key={product.id}>
                  <ProductCard product={product} onAdded={load} />
                </div>
              ))}
            </div>

            {!products.length && !error && (
              <div className="products-empty">
                <div className="empty-icon">🛒</div>
                <h3>No products found</h3>
                <p>
                  We couldn't find products matching your search.
                  Try another search or change your filters.
                </p>
                <button
                  type="button"
                  className="btn btn-success"
                  onClick={clearFilters}
                >
                  Explore All Products
                </button>
              </div>
            )}
          </>
        )}

      </div>
    </div>
  );
}