
import { Link } from "react-router-dom";
import "../styles/NotFound.css";

const NotFound = () => {
  return (
    <div className="not-found-page">
      <div className="not-found-content">
        <span className="not-found-code">404</span>
        <h1>Page not found</h1>
        <p>
          Looks like this page doesn't exist or may have been moved.
        </p>

        <Link to="/" className="not-found-button">
          Back to Home
        </Link>
      </div>
    </div>
  );
};

export default NotFound;
