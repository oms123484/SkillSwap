import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import API from "../services/api";
import { validateSessionJoin } from "../services/sessionService";
import "../styles/ScheduleSession.css";

const ScheduleSession = () => {
  const navigate = useNavigate();

  const currentUser = JSON.parse(localStorage.getItem("user") || "null");

  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [selectedRequest, setSelectedRequest] = useState("");
  const [scheduledAt, setScheduledAt] = useState("");
  const [duration, setDuration] = useState(60);
  const [submitting, setSubmitting] = useState(false);

  const [sessions, setSessions] = useState([]);
  const [sessionsLoading, setSessionsLoading] = useState(true);

  const [reviewSession, setReviewSession] = useState(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [reviewSubmitting, setReviewSubmitting] = useState(false);

  const [reviewedSessions, setReviewedSessions] = useState(() => {
    return JSON.parse(localStorage.getItem("reviewedSessions") || "[]");
  });

  // Fetch accepted exchange requests
  useEffect(() => {
    const fetchAcceptedRequests = async () => {
      try {
        const response = await API.get("/exchanges/received");

        const acceptedRequests = response.data.requests.filter(
          (request) => request.status === "accepted",
        );

        setRequests(acceptedRequests);
      } catch (error) {
        console.error("Failed to fetch accepted requests:", error);
        setError("Unable to load accepted requests.");
      } finally {
        setLoading(false);
      }
    };

    fetchAcceptedRequests();
  }, []);

  // Fetch scheduled sessions
  useEffect(() => {
    const fetchMySessions = async () => {
      try {
        const response = await API.get("/session/my-sessions");
        setSessions(response.data.sessions);
      } catch (error) {
        console.error("Failed to fetch sessions:", error);
      } finally {
        setSessionsLoading(false);
      }
    };

    fetchMySessions();
  }, []);

  // Fetch submitted reviews
  useEffect(() => {
    const fetchMyReviews = async () => {
      try {
        const response = await API.get("/reviews/my-reviews");

        const reviewedIds = response.data.reviews.map((review) =>
          String(review.session?._id || review.session),
        );

        setReviewedSessions(reviewedIds);
      } catch (error) {
        console.error("Failed to fetch my reviews:", error);
      }
    };

    fetchMyReviews();
  }, []);

  // Join scheduled video session
  const handleJoinSession = async (sessionId) => {
    try {
      const response = await validateSessionJoin(sessionId);

      navigate(`/messages/${response.participantId}`, {
        state: {
          sessionId: response.sessionId,
        },
      });
    } catch (error) {
      alert(error.response?.data?.message || "Unable to join this session.");
    }
  };

  // Schedule a new session
  const handleSchedule = async (e) => {
    e.preventDefault();

    if (!selectedRequest || !scheduledAt || !duration) {
      alert("Please fill in all fields.");
      return;
    }

    try {
      setSubmitting(true);

      await API.post("/session/schedule", {
        exchangeRequestId: selectedRequest,
        scheduledAt: new Date(scheduledAt).toISOString(),
        duration: Number(duration),
      });

      alert("Session scheduled successfully!");

      setRequests((prevRequests) =>
        prevRequests.filter((request) => request._id !== selectedRequest),
      );

      // Refresh sessions after scheduling
      const response = await API.get("/session/my-sessions");
      setSessions(response.data.sessions);

      setSelectedRequest("");
      setScheduledAt("");
      setDuration(60);
    } catch (error) {
      console.error("Scheduling error:", error);
      alert(error.response?.data?.message || "Failed to schedule session.");
    } finally {
      setSubmitting(false);
    }
  };

  // Complete a session
  const handleComplete = async (sessionId) => {
    try {
      await API.put(`/session/${sessionId}/complete`);

      setSessions((prevSessions) =>
        prevSessions.map((session) =>
          session._id === sessionId
            ? { ...session, status: "completed" }
            : session,
        ),
      );

      alert("Session marked as completed!");
    } catch (error) {
      alert(error.response?.data?.message || "Failed to complete session.");
    }
  };

  // Cancel a session
  const handleCancel = async (sessionId) => {
    if (!window.confirm("Are you sure you want to cancel this session?")) {
      return;
    }

    try {
      await API.put(`/session/${sessionId}/cancel`);

      setSessions((prevSessions) =>
        prevSessions.map((session) =>
          session._id === sessionId
            ? { ...session, status: "cancelled" }
            : session,
        ),
      );

      alert("Session cancelled successfully!");
    } catch (error) {
      alert(error.response?.data?.message || "Failed to cancel session.");
    }
  };

  // Submit session review
  const handleSubmitReview = async (e) => {
    e.preventDefault();

    if (!reviewSession) return;

    try {
      setReviewSubmitting(true);

      await API.post(`/reviews/${reviewSession._id}`, {
        rating: Number(rating),
        comment,
      });

      alert("Review submitted successfully!");

      setReviewedSessions((prev) => [
        ...new Set([...prev, String(reviewSession._id)]),
      ]);

      setReviewSession(null);
      setRating(5);
      setComment("");
    } catch (error) {
      alert(error.response?.data?.message || "Failed to submit review.");
    } finally {
      setReviewSubmitting(false);
    }
  };

  return (
    <div className="schedule-page">
      <Link to="/dashboard" className="back-link">
        <ArrowLeft size={17} />
        Back to Dashboard
      </Link>

      <header className="schedule-header">
        <span>LEARN TOGETHER</span>
        <h1>Schedule a Session</h1>
        <p>Choose a time to start your learning journey.</p>
      </header>

      <main className="schedule-content">
        {loading ? (
          <p>Loading accepted requests...</p>
        ) : error ? (
          <p>{error}</p>
        ) : requests.length === 0 ? (
          <p>No accepted requests available for scheduling.</p>
        ) : (
          <form onSubmit={handleSchedule} className="schedule-form">
            <div className="form-group">
              <label>Select Exchange Request</label>

              <select
                value={selectedRequest}
                onChange={(e) => setSelectedRequest(e.target.value)}
                required
              >
                <option value="">Choose an accepted request</option>

                {requests.map((request) => (
                  <option key={request._id} value={request._id}>
                    {request.sender.name} — {request.offeredSkill.name}
                    {" → "}
                    {request.requestedSkill.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label>Select Date and Time</label>

              <input
                type="datetime-local"
                value={scheduledAt}
                min={new Date().toISOString().slice(0, 16)}
                onChange={(e) => setScheduledAt(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label>Session Duration</label>

              <select
                value={duration}
                onChange={(e) => setDuration(Number(e.target.value))}
              >
                <option value={30}>30 minutes</option>
                <option value={60}>1 hour</option>
                <option value={90}>1.5 hours</option>
                <option value={120}>2 hours</option>
              </select>
            </div>

            <button type="submit" disabled={submitting}>
              {submitting ? "Scheduling..." : "Schedule Session"}
            </button>
          </form>
        )}

        <section className="my-sessions-section">
          <h2>My Sessions</h2>
          <p>Track your learning sessions and their progress.</p>

          {sessionsLoading ? (
            <p>Loading your sessions...</p>
          ) : sessions.length === 0 ? (
            <p>No sessions scheduled yet.</p>
          ) : (
            <div className="sessions-list">
              {sessions.map((session) => (
                <div className="session-card" key={session._id}>
                  <h3>
                    {session.teacher.name} → {session.learner.name}
                  </h3>

                  <p>
                    <strong>Date:</strong>{" "}
                    {new Date(session.scheduledAt).toLocaleDateString()}
                  </p>

                  <p>
                    <strong>Time:</strong>{" "}
                    {new Date(session.scheduledAt).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </p>

                  <p>
                    <strong>Duration:</strong> {session.duration} minutes
                  </p>

                  <span className={`session-status ${session.status}`}>
                    {session.status}
                  </span>

                  {session.status === "scheduled" && (
                    <div className="session-actions">
                      <button
                        className="join-session-btn"
                        onClick={() => handleJoinSession(session._id)}
                      >
                        Join Video Session
                      </button>

                      <button
                        onClick={() => handleComplete(session._id)}
                        className="complete-btn"
                      >
                        Complete Session
                      </button>

                      <button
                        onClick={() => handleCancel(session._id)}
                        className="cancel-btn"
                      >
                        Cancel Session
                      </button>
                    </div>
                  )}

                  {session.status === "completed" &&
                    !reviewedSessions.includes(String(session._id)) && (
                      <button
                        className="review-btn"
                        onClick={() => setReviewSession(session)}
                      >
                        Write a Review
                      </button>
                    )}
                </div>
              ))}
            </div>
          )}

          {reviewSession && (
            <form className="review-form" onSubmit={handleSubmitReview}>
              <h3>Share Your Experience</h3>

              <p>
                Reviewing your session with{" "}
                {String(reviewSession.teacher._id) === String(currentUser?.id)
                  ? reviewSession.learner.name
                  : reviewSession.teacher.name}
              </p>

              <div className="form-group">
                <label>Rating</label>

                <select
                  value={rating}
                  onChange={(e) => setRating(Number(e.target.value))}
                >
                  <option value={5}>5 - Excellent</option>
                  <option value={4}>4 - Very Good</option>
                  <option value={3}>3 - Good</option>
                  <option value={2}>2 - Fair</option>
                  <option value={1}>1 - Poor</option>
                </select>
              </div>

              <div className="form-group">
                <label>Your Feedback</label>

                <textarea
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Share your learning experience..."
                  rows={4}
                />
              </div>

              <button type="submit" disabled={reviewSubmitting}>
                {reviewSubmitting ? "Submitting..." : "Submit Review"}
              </button>

              <button type="button" onClick={() => setReviewSession(null)}>
                Cancel
              </button>
            </form>
          )}
        </section>
      </main>
    </div>
  );
};

export default ScheduleSession;
