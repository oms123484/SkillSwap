import { Link } from "react-router-dom";
import { ArrowRight, Heart } from "lucide-react";
import "../styles/Footer.css";

const Footer = () => {
  return (
    <footer className="footer">
      <div className="footer-container">
        <div className="footer-main">
          <div className="footer-brand">
            <Link to="/" className="footer-logo">
              <span className="logo-icon">S</span>
              <span>SkillSwap</span>
            </Link>

            <p>
              Learn something new. Share what you know.
              Grow together with a community that believes
              knowledge is better when shared.
            </p>
          </div>

          <div className="footer-links">
            <h4>Explore</h4>
            <a href="#explore">Browse Skills</a>
            <a href="#how-it-works">How It Works</a>
            <a href="#community">Our Community</a>
          </div>

          <div className="footer-links">
            <h4>Get Started</h4>
            <Link to="/register">Create Account</Link>
            <Link to="/login">Log In</Link>
          </div>
        </div>

        <div className="footer-bottom">
          <p>© 2026 SkillSwap. All rights reserved.</p>
          <p>
            Made with <Heart size={14} /> for curious minds.
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
