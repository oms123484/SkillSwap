import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import API from "../services/api";
import "../styles/SentRequests.css";

const SentRequests = () => {
  const navigate = useNavigate();
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchRequests = async () => {
      try {
        const response = await API.get("/exchanges/sent");
        setRequests(response.data.requests);
      } catch (error) {
        console.error("Failed to fetch sent requests:", error);
        setError("Unable to load sent requests.");
      } finally {
        setLoading(false);
      }
    };

    fetchRequests();
  }, []);

  return (
    <div className="sent-page">
      <Link to="/dashboard" className="back-link">
        <ArrowLeft size={17} />
        Back to Dashboard
      </Link>

      <header className="sent-header">
        <span>YOUR CONNECTIONS</span>
        <h1>Sent Requests</h1>
        <p>Track the skill exchange requests you've sent.</p>
      </header>

      <main className="sent-content">
        {loading ? (
          <p>Loading requests...</p>
        ) : error ? (
          <p>{error}</p>
        ) : requests.length > 0 ? (
          <div className="sent-grid">
            {requests.map((request) => (
              <article className="sent-card" key={request._id}>
                <h2>{request.receiver.name}</h2>
                <button
                  className="sent-profile-btn"
                  onClick={() => navigate(`/profile/${request.receiver._id}`)}
                >
                  View Profile
                </button>
                <p>{request.message || "No message provided."}</p>

                <div className="sent-skills">
                  <p>
                    <strong>Offering:</strong> {request.offeredSkill.name}
                  </p>

                  <p>
                    <strong>Want to learn:</strong>{" "}
                    {request.requestedSkill.name}
                  </p>
                </div>

                <span className={`sent-status ${request.status}`}>
                  {request.status}
                </span>
              </article>
            ))}
          </div>
        ) : (
          <p>No sent requests yet.</p>
        )}
      </main>
    </div>
  );
};

export default SentRequests;
