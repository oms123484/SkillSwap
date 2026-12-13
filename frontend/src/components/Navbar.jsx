
import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Menu, X } from "lucide-react";
import "../styles/Navbar.css";

const Navbar = () => {
    const [isMenuOpen, setIsMenuOpen] = useState(false);

    const closeMenu = () => {
        setIsMenuOpen(false);
    };

    return (
        <nav className="navbar">
            <div className="nav-container">

                <Link to="/" className="nav-logo" onClick={closeMenu}>
                    <span className="logo-icon">S</span>
                    <span>SkillSwap</span>
                </Link>

                <div className={`nav-links ${isMenuOpen ? "active" : ""}`}>
                    <Link to="/" className="nav-link" onClick={closeMenu}>
                        Home
                    </Link>

                    <a
                        href="/#explore"
                        className="nav-link"
                        onClick={closeMenu}
                    >
                        Explore Skills
                    </a>

                    <a
                        href="/#how-it-works"
                        className="nav-link"
                        onClick={closeMenu}
                    >
                        How It Works
                    </a>

                    <a
                        href="/#community"
                        className="nav-link"
                        onClick={closeMenu}
                    >
                        Community
                    </a>
                </div>

                <div className={`nav-actions ${isMenuOpen ? "active" : ""}`}>
                    <Link
                        to="/login"
                        className="login-link"
                        onClick={closeMenu}
                    >
                        Log in
                    </Link>

                    <Link
                        to="/register"
                        className="join-button"
                        onClick={closeMenu}
                    >
                        Join Community <ArrowRight size={16} />
                    </Link>
                </div>

                <button
                    className="mobile-menu"
                    aria-label={isMenuOpen ? "Close menu" : "Open menu"}
                    aria-expanded={isMenuOpen}
                    onClick={() => setIsMenuOpen(!isMenuOpen)}
                >
                    {isMenuOpen ? <X size={24} /> : <Menu size={24} />}
                </button>

            </div>
        </nav>
    );
};

export default Navbar;
