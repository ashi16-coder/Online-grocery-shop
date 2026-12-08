import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="container py-5 text-center">
      <h1 className="display-4">404</h1>
      <p className="lead text-muted">The page you requested could not be found.</p>
      <Link className="btn btn-success" to="/">Back to Home</Link>
    </div>
  );
}
