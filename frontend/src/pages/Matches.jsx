import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import API from "../services/api";
import "../styles/Matches.css";

const Matches = () => {
  const navigate = useNavigate();
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchMatches = async () => {
      try {
        const response = await API.get("/matches");

        setMatches(response.data.matches);
      } catch (error) {
        console.error("Failed to fetch matches:", error);
        setError(error.response?.data?.message || "Unable to load matches.");
      } finally {
        setLoading(false);
      }
    };

    fetchMatches();
  }, []);

  return (
    <div className="matches-page">
      <Link to="/dashboard">
        <ArrowLeft size={17} /> Back to Dashboard
      </Link>

      <header>
        <span>YOUR COMMUNITY</span>
        <h1>Skill Matches</h1>
        <p>Find people who can learn and share skills with you.</p>
      </header>

      <main>
        {loading ? (
          <p>Finding your matches...</p>
        ) : error ? (
          <p>{error}</p>
        ) : matches.length > 0 ? (
          <div className="matches-grid">
            {matches.map((user) => (
              <article key={user._id} className="match-card">
                <h2>{user.name}</h2>
                <p>{user.bio || "SkillSwap community member."}</p>
                <p>{user.location || "Location not provided"}</p>

                <h3>Can Teach</h3>
                {user.skillsToTeach.map((skill) => (
                  <span key={skill._id}>{skill.name}</span>
                ))}

                <h3>Wants to Learn</h3>
                {user.skillsToLearn.map((skill) => (
                  <span key={skill._id}>{skill.name}</span>
                ))}
                <button
                  className="match-profile-btn"
                  onClick={() => navigate(`/profile/${user._id}`)}
                >
                  View Profile
                </button>
              </article>
            ))}
          </div>
        ) : (
          <p>No mutual skill matches found yet.</p>
        )}
      </main>
    </div>
  );
};

export default Matches;
