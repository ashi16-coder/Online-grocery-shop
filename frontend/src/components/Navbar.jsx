import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const { cartCount, resetCart } = useCart();

  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname, location.search]);

  const signOut = () => {
    resetCart();
    logout();
    navigate('/');
  };

  const navClass = ({ isActive }) =>
    `nav-link fresh-nav-link ${isActive ? 'active' : ''}`;

  return (
    <>
      <div className="store-announcement">
        Fresh groceries. Great prices. Delivered to your doorstep.
      </div>

      <nav className="navbar navbar-expand-lg fresh-navbar sticky-top">
        <div className="container">

          <Link className="navbar-brand fresh-brand" to="/">
            <span className="fresh-brand-mark">F</span>
            <span>Fresh<span className="brand-highlight">Mart</span></span>
          </Link>

          <button
            className="navbar-toggler"
            type="button"
            aria-label="Toggle navigation"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen(!menuOpen)}
          >
            <span className="navbar-toggler-icon"></span>
          </button>

          <div className={`collapse navbar-collapse ${menuOpen ? 'show' : ''}`}>
            <ul className="navbar-nav mx-auto mb-3 mb-lg-0">

              {user?.role !== 'admin' && (
                <>
                  <li className="nav-item">
                    <NavLink to="/" end className={navClass}>
                      Home
                    </NavLink>
                  </li>

                  <li className="nav-item">
                    <NavLink to="/products" className={navClass}>
                      Shop
                    </NavLink>
                  </li>

                  <li className="nav-item">
                    <NavLink to="/about" className={navClass}>
                      About Us
                    </NavLink>
                  </li>

                  <li className="nav-item">
                    <NavLink to="/contact" className={navClass}>
                      Contact
                    </NavLink>
                  </li>
                </>
              )}

              {user?.role === 'customer' && (
                <li className="nav-item">
                  <NavLink to="/orders" className={navClass}>
                    My Orders
                  </NavLink>
                </li>
              )}
            </ul>

            <div className="navbar-actions d-flex align-items-center gap-2">

              {user?.role === 'admin' && (
                <Link to="/admin" className="btn nav-dashboard-btn">
                  Admin Dashboard
                </Link>
              )}

              {user?.role === 'customer' && (
                <>
                  <Link to="/profile" className="btn nav-profile-btn">
                    Account
                  </Link>

                  <Link to="/cart" className="btn nav-cart-btn">
                    🛒 Cart
                    <span className="nav-cart-badge">
                      {cartCount || 0}
                    </span>
                  </Link>
                </>
              )}

              {!user && (
                <>
                  <Link to="/login" className="nav-signin">
                    Sign In
                  </Link>

                  <Link to="/register" className="btn nav-register-btn">
                    Create Account
                  </Link>
                </>
              )}

              {user && (
                <button
                  className="btn nav-logout-btn"
                  onClick={signOut}
                >
                  Logout
                </button>
              )}

            </div>
          </div>
        </div>
      </nav>
    </>
  );
}