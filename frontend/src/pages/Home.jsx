import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import ProductCard from '../components/ProductCard';
import { produceHeroImage } from '../utils/productImage';

const benefits = [
  {
    icon: '🚚',
    title: 'Fast Delivery',
    text: 'Fresh groceries delivered conveniently to your doorstep.'
  },
  {
    icon: '🌱',
    title: 'Fresh Quality',
    text: 'Carefully selected products for your everyday needs.'
  },
  {
    icon: '🔒',
    title: 'Secure Shopping',
    text: 'Enjoy a smooth and secure shopping experience.'
  }
];

const categoryIcons = ['🥬', '🍎', '🥛', '🍞', '🥕', '🍚'];

export default function Home() {
  const [products, setProducts] = useState([]);
  const [bestSelling, setBestSelling] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadHome = async () => {
      try {
        const [productRes, bestRes, categoryRes] = await Promise.all([
          api.get('/products'),
          api.get('/products/best-selling'),
          api.get('/categories')
        ]);

        setProducts(productRes.data);
        setBestSelling(bestRes.data);
        setCategories(categoryRes.data);
      } catch (error) {
        console.error('Unable to load homepage data:', error);
      } finally {
        setLoading(false);
      }
    };

    loadHome();
  }, []);

  return (
    <>
      {/* HERO SECTION */}
      <section className="hero-section">
        <div className="container">
          <div className="row align-items-center g-5">
            <div className="col-lg-6">
              <span className="hero-eyebrow">
                ✨ FRESHNESS AT YOUR DOORSTEP
              </span>

              <h1>
                Good food.
                <br />
                <span>Better living.</span>
              </h1>

              <p>
                Discover farm-fresh fruits, vegetables and everyday
                essentials. Quality groceries, honest prices and
                convenient delivery.
              </p>

              <div className="hero-buttons">
                <Link to="/products" className="btn btn-success btn-lg">
                  Shop Now <span>→</span>
                </Link>

                <Link to="/products" className="btn btn-outline-success btn-lg">
                  Explore Products
                </Link>
              </div>

              <div className="hero-trust">
                <span>✓ Fresh Quality</span>
                <span>✓ Great Prices</span>
                <span>✓ Easy Shopping</span>
              </div>
            </div>

            <div className="col-lg-6 text-center">
              <div className="hero-visual">
                <img
                  className="hero-image"
                  src={produceHeroImage}
                  alt="Fresh fruits and vegetables"
                />

                <div className="hero-floating-card">
                  <span>🥬</span>
                  <div>
                    <strong>Fresh every day</strong>
                    <small>Quality you can trust</small>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CATEGORIES */}
      <section className="container py-5">
        <div className="section-heading">
          <div>
            <small>SHOP BY CATEGORY</small>
            <h2>What are you looking for?</h2>
            <p>Explore our everyday grocery essentials.</p>
          </div>

          <Link to="/products" className="category-view-all">
            View all →
          </Link>
        </div>

        <div className="row g-3">
          {categories.map((category, index) => (
            <div className="col-6 col-md-4 col-lg-3" key={category.id}>
              <Link
                className="category-card"
                to={`/products?category=${encodeURIComponent(category.name)}`}
              >
                <span>{categoryIcons[index % categoryIcons.length]}</span>
                <strong>{category.name}</strong>
                <small>Explore products →</small>
              </Link>
            </div>
          ))}
        </div>
      </section>

      {/* BEST SELLERS */}
      <section className="bg-light-green py-5">
        <div className="container">
          <div className="section-heading">
            <div>
              <small>CUSTOMER FAVOURITES</small>
              <h2>Best-selling Products</h2>
              <p>Discover what shoppers love the most.</p>
            </div>

            <Link to="/products" className="category-view-all">
              Shop all →
            </Link>
          </div>

          {loading ? (
            <div className="home-loading">Loading best sellers...</div>
          ) : bestSelling.length > 0 ? (
            <div className="row g-4">
              {bestSelling.slice(0, 4).map(product => (
                <div className="col-6 col-md-4 col-lg-3" key={product.id}>
                  <ProductCard product={product} />
                </div>
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <h5>Our best sellers are coming soon!</h5>
              <p>Explore our available products in the meantime.</p>
              <Link to="/products" className="btn btn-success">
                Browse Products
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* PROMOTIONAL BANNER */}
      <section className="container py-5">
        <div className="fresh-promo">
          <div className="promo-content">
            <small>YOUR DAILY GROCERY PARTNER</small>
            <h2>Make every meal a little fresher.</h2>
            <p>
              Everything you need for a fresh and happy home,
              just a few clicks away.
            </p>
            <Link to="/products" className="btn btn-light">
              Start Shopping →
            </Link>
          </div>

          <div className="promo-decoration">🥑</div>
        </div>
      </section>

      {/* FEATURED PRODUCTS */}
      <section className="container py-5">
        <div className="section-heading">
          <div>
            <small>HANDPICKED FOR YOU</small>
            <h2>Featured Products</h2>
            <p>Everyday essentials, all in one place.</p>
          </div>

          <Link to="/products" className="category-view-all">
            View all →
          </Link>
        </div>

        {loading ? (
          <div className="home-loading">Loading products...</div>
        ) : products.length > 0 ? (
          <div className="row g-4">
            {products.slice(0, 8).map(product => (
              <div className="col-6 col-md-4 col-lg-3" key={product.id}>
                <ProductCard product={product} />
              </div>
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <h5>No products available right now.</h5>
            <p>Please check back soon.</p>
          </div>
        )}
      </section>

      {/* BENEFITS */}
      <section className="home-benefits-section py-5">
        <div className="container">
          <div className="section-heading">
            <div>
              <small>WHY CHOOSE FRESHMART?</small>
              <h2>A better way to shop groceries.</h2>
            </div>
          </div>

          <div className="row g-4">
            {benefits.map(item => (
              <div className="col-md-4" key={item.title}>
                <div className="offer-card">
                  <span>{item.icon}</span>
                  <div>
                    <h5>{item.title}</h5>
                    <p>{item.text}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}