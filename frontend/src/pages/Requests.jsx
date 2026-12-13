
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, Check, X, Inbox, Send } from "lucide-react";
import API from "../services/api";
import "../styles/ReceivedRequests.css";
import "../styles/SentRequests.css";

const Requests = () => {
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState("received");
  const [receivedRequests, setReceivedRequests] = useState([]);
  const [sentRequests, setSentRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchRequests = async () => {
      try {
        const [receivedResponse, sentResponse] = await Promise.all([
          API.get("/exchanges/received"),
          API.get("/exchanges/sent"),
        ]);

        setReceivedRequests(receivedResponse.data.requests || []);
        setSentRequests(sentResponse.data.requests || []);
      } catch (error) {
        console.error("Failed to fetch requests:", error);
        setError("Unable to load requests.");
      } finally {
        setLoading(false);
      }
    };

    fetchRequests();
  }, []);

  const handleAccept = async (requestId) => {
    try {
      await API.put(`/exchanges/${requestId}/accept`);

      setReceivedRequests((prev) =>
        prev.map((request) =>
          request._id === requestId
            ? { ...request, status: "accepted" }
            : request
        )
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

      setReceivedRequests((prev) =>
        prev.map((request) =>
          request._id === requestId
            ? { ...request, status: "rejected" }
            : request
        )
      );

      alert("Exchange request rejected!");
    } catch (error) {
      console.error("Reject request error:", error);
      alert(error.response?.data?.message || "Failed to reject request.");
    }
  };

  const requests =
    activeTab === "received" ? receivedRequests : sentRequests;

  const pendingReceived = receivedRequests.filter(
    (request) => request.status === "pending"
  ).length;

  return (
    <div className="received-page">
      <Link to="/dashboard" className="back-link">
        <ArrowLeft size={17} />
        Back to Dashboard
      </Link>

      <header className="received-header">
        <span>YOUR CONNECTIONS</span>
        <h1>My Requests</h1>
        <p>Manage your skill exchange connections.</p>
      </header>

      <div className="requests-tabs">
        <button
          className={`requests-tab ${
            activeTab === "received" ? "active" : ""
          }`}
          onClick={() => setActiveTab("received")}
        >
          <Inbox size={17} />
          Received Requests
          <span>{pendingReceived}</span>
        </button>

        <button
          className={`requests-tab ${
            activeTab === "sent" ? "active" : ""
          }`}
          onClick={() => setActiveTab("sent")}
        >
          <Send size={17} />
          Sent Requests
        </button>
      </div>

      <main className="received-content">
        {loading ? (
          <p>Loading requests...</p>
        ) : error ? (
          <p>{error}</p>
        ) : requests.length > 0 ? (
          <div className="received-grid">
            {requests.map((request) => {
              const isReceived = activeTab === "received";
              const person = isReceived
                ? request.sender
                : request.receiver;

              return (
                <article className="received-card" key={request._id}>
                  <h2>{person?.name || "User"}</h2>

                  <button
                    className="received-profile-btn"
                    onClick={() => navigate(`/profile/${person?._id}`)}
                    disabled={!person?._id}
                  >
                    View Profile
                  </button>

                  <p>{request.message || "No message provided."}</p>

                  <div className="request-skills">
                    <p>
                      <strong>Offering:</strong>{" "}
                      {request.offeredSkill?.name || "Skill"}
                    </p>

                    <p>
                      <strong>Wants to learn:</strong>{" "}
                      {request.requestedSkill?.name || "Skill"}
                    </p>
                  </div>

                  <span
                    className={`request-status ${request.status}`}
                  >
                    {request.status}
                  </span>

                  {isReceived && request.status === "pending" && (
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
              );
            })}
          </div>
        ) : (
          <p>
            {activeTab === "received"
              ? "No received requests yet."
              : "No sent requests yet."}
          </p>
        )}
      </main>
    </div>
  );
};

export default Requests;
