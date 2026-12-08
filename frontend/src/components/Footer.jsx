import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Footer() {
  const { user } = useAuth();

  return (
    <footer className="fresh-footer">
      <div className="container">

        <div className="row g-4 footer-main">

          {/* Brand Section */}
          <div className="col-lg-5 col-md-6">
            <Link to="/" className="footer-brand">
              <span className="footer-brand-mark">F</span>
              <span>Fresh<span>Mart</span></span>
            </Link>

            <p className="footer-description">
              Freshness delivered to your doorstep!
              Shop your everyday essentials with ease
              and enjoy quality products at great prices.
            </p>

            <div className="footer-tagline">
              Fresh Choices. Happy Homes.
            </div>
          </div>

          {/* Quick Links */}
          <div className="col-lg-3 col-md-6">
            <h5 className="footer-heading">Quick Links</h5>

            <div className="footer-links">
              {user?.role === 'customer' ? (
                <>
                  <Link to="/products">Shop Products</Link>
                  <Link to="/orders">My Orders</Link>
                  <Link to="/profile">My Profile</Link>
                </>
              ) : user?.role === 'admin' ? (
                <Link to="/admin">Admin Dashboard</Link>
              ) : (
                <>
                  <Link to="/login">Sign In</Link>
                  <Link to="/register">Create Account</Link>
                  <Link to="/products">Explore Products</Link>
                </>
              )}

              {user?.role !== 'admin' && (
                <>
                  <Link to="/about">About Us</Link>
                  <Link to="/contact">Contact Us</Link>
                </>
              )}
            </div>
          </div>

          {/* Contact */}
          <div className="col-lg-4 col-md-6">
            <h5 className="footer-heading">Get in Touch</h5>

            <div className="footer-contact-item">
              <span>✉</span>
              <p>hello@freshmart.com</p>
            </div>

            <div className="footer-contact-item">
              <span>☎</span>
              <p>+91 98765 43210</p>
            </div>

            <div className="footer-contact-item">
              <span>⌖</span>
              <p>FreshMart Street, India</p>
            </div>
          </div>

        </div>

        <div className="footer-bottom">
          <p>
            © {new Date().getFullYear()} FreshMart.
            All rights reserved.
          </p>

          <p>Made with care for your everyday shopping.</p>
        </div>

      </div>
    </footer>
  );
}