import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import API from "../services/api";
import "../styles/Auth.css";

const VerifyEmail = () => {
  const { token } = useParams();
  const [status, setStatus] = useState("verifying");
  const [message, setMessage] = useState("Verifying your email address...");

  useEffect(() => {
    const verify = async () => {
      try {
        const response = await API.post("/auth/verify-email", {
          token,
        });

        setMessage(response.data.message);
        setStatus("success");
      } catch (error) {
        setMessage(
          error.response?.data?.message ||
            "Verification failed. The link may have expired."
        );
        setStatus("error");
      }
    };

    verify();
  }, [token]);

  return (
    <div className="auth-page">
      <div className="auth-card">
        <Link to="/" className="auth-logo">
          <span className="logo-icon">S</span>
          SkillSwap
        </Link>

        <div className="auth-heading">
          <span className="auth-label">EMAIL VERIFICATION</span>
          <h1>
            {status === "success"
              ? "You're verified!"
              : status === "error"
                ? "Verification failed"
                : "Almost there."}
          </h1>
          <p>{message}</p>
        </div>

        {status === "success" && (
          <Link to="/login" className="auth-submit">
            Continue to Login
          </Link>
        )}

        {status === "error" && (
          <Link to="/register" className="auth-submit">
            Back to Register
          </Link>
        )}
      </div>
    </div>
  );
};

export default VerifyEmail;
