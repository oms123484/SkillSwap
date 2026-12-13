import { useState } from "react";
import { Link,useNavigate } from "react-router-dom";
import { ArrowRight, BookOpen } from "lucide-react";
import "../styles/Auth.css";
import API from "../services/api";

const Login = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      const response = await API.post("/auth/login", {
        email,
        password,
      });

      const { token, user } = response.data;

      localStorage.setItem("token", token);
      localStorage.setItem("user", JSON.stringify(user));

      navigate("/dashboard", { replace: true });

    } catch (error) {
      console.error("Login failed:", error.response?.data);

      alert(error.response?.data?.message || "Invalid email or password.");
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <Link to="/" className="auth-logo">
          <span className="logo-icon">S</span>
          SkillSwap
        </Link>

        <div className="auth-heading">
          <span className="auth-label">WELCOME BACK</span>
          <h1>
            Good to see you <span>again.</span>
          </h1>
          <p>Log in to continue your learning journey.</p>
        </div>

        <form onSubmit={handleSubmit} className="auth-form">
          <div className="form-group">
            <label>Email address</label>
            <input
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label>Password</label>
            <input
              type="password"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <button type="submit" className="auth-submit">
            Log In <ArrowRight size={17} />
          </button>
        </form>

        <p className="auth-switch">
          Don't have an account? <Link to="/register">Join SkillSwap</Link>
        </p>

        <div className="auth-note">
          <BookOpen size={17} />
          <span>Your next learning opportunity is waiting.</span>
        </div>
      </div>
    </div>
  );
};

export default Login;
