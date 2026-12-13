import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, Check, X } from "lucide-react";
import API from "../services/api";
import "../styles/ReceivedRequests.css";

const ReceivedRequests = () => {
  const navigate = useNavigate();
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchRequests = async () => {
      try {
        const response = await API.get("/exchanges/received");
        setRequests(response.data.requests);
      } catch (error) {
        console.error("Failed to fetch requests:", error);
        setError("Unable to load received requests.");
      } finally {
        setLoading(false);
      }
    };

    fetchRequests();
  }, []);
  const handleAccept = async (requestId) => {
    try {
      await API.put(`/exchanges/${requestId}/accept`);

      setRequests((prevRequests) =>
        prevRequests.map((request) =>
          request._id === requestId
            ? { ...request, status: "accepted" }
            : request,
        ),
      );

      alert("Exchange request accepted!");
    } catch (error) {
      console.error("Accept request error:", error);
      alert(error.response?.data?.message || "Failed to accept request.");
    }
  };

  const handleReject = async (requestId) => {
    try {
      await API.put(`/exchanges/${requestId}/reject`);

      setRequests((prevRequests) =>
        prevRequests.map((request) =>
          request._id === requestId
            ? { ...request, status: "rejected" }
            : request,
        ),
      );

      alert("Exchange request rejected!");
    } catch (error) {
      console.error("Reject request error:", error);
      alert(error.response?.data?.message || "Failed to reject request.");
    }
  };
  return (
    <div className="received-page">
      <Link to="/dashboard" className="back-link">
        <ArrowLeft size={17} /> Back to Dashboard
      </Link>

      <header className="received-header">
        <span>YOUR CONNECTIONS</span>
        <h1>Received Requests</h1>
        <p>People are interested in exchanging skills with you.</p>
      </header>

      <main className="received-content">
        {loading ? (
          <p>Loading requests...</p>
        ) : error ? (
          <p>{error}</p>
        ) : requests.length > 0 ? (
          <div className="received-grid">
            {requests.map((request) => (
              <article className="received-card" key={request._id}>
                <h2>{request.sender.name}</h2>
                <button
                  className="received-profile-btn"
                  onClick={() => navigate(`/profile/${request.sender._id}`)}
                >
                  View Profile
                </button>
                <p>{request.message || "No message provided."}</p>

                <div className="request-skills">
                  <p>
                    <strong>Offering:</strong> {request.offeredSkill.name}
                  </p>

                  <p>
                    <strong>Wants to learn:</strong>{" "}
                    {request.requestedSkill.name}
                  </p>
                </div>

                <span className={`request-status ${request.status}`}>
                  {request.status}
                </span>
                {request.status === "pending" && (
                  <div className="request-actions">
                    <button
                      className="accept-btn"
                      onClick={() => handleAccept(request._id)}
                    >
                      <Check size={16} />
                      Accept
                    </button>

                    <button
                      className="reject-btn"
                      onClick={() => handleReject(request._id)}
                    >
                      <X size={16} />
                      Reject
                    </button>
                  </div>
                )}
              </article>
            ))}
          </div>
        ) : (
          <p>No received requests yet.</p>
        )}
      </main>
    </div>
  );
};

export default ReceivedRequests;
