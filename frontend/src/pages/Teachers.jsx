import { useEffect, useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { ArrowLeft, MapPin, GraduationCap } from "lucide-react";
import API from "../services/api";
import "../styles/Teachers.css";

const Teachers = () => {
  const { skillId } = useParams();
  const navigate = useNavigate();
  const [showRequestForm, setShowRequestForm] = useState(false);
  const [sendingRequest, setSendingRequest] = useState(false);
  const [selectedTeacher, setSelectedTeacher] = useState(null);
  const [teachers, setTeachers] = useState([]);
  const [skillName, setSkillName] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [mySkills, setMySkills] = useState({
    skillsToTeach: [],
    skillsToLearn: [],
  });

  const [offeredSkill, setOfferedSkill] = useState("");
  const [requestedSkill, setRequestedSkill] = useState(skillId);
  const [message, setMessage] = useState("");

  useEffect(() => {
    const fetchTeachers = async () => {
      try {
        const response = await API.get(`/matches/teachers/${skillId}`);

        setTeachers(response.data.teachers);
        setSkillName(response.data.skill);
      } catch (error) {
        console.error("Failed to fetch teachers:", error);
        setError("Unable to load teachers. Please try again.");
      } finally {
        setLoading(false);
      }
    };

    fetchTeachers();
  }, [skillId]);
  useEffect(() => {
    const fetchMySkills = async () => {
      try {
        const response = await API.get("/skills/my-skills");

        setMySkills({
          skillsToTeach: response.data.skillsToTeach,
          skillsToLearn: response.data.skillsToLearn,
        });
      } catch (error) {
        console.error("Failed to fetch your skills:", error);
      }
    };

    fetchMySkills();
  }, []);
  const handleSendRequest = async (e) => {
    e.preventDefault();

    if (!offeredSkill || !requestedSkill) {
      alert("Please select both skills.");
      return;
    }

    try {
      setSendingRequest(true);

      const response = await API.post("/exchanges/send", {
        receiverId: selectedTeacher._id,
        offeredSkill,
        requestedSkill,
        message,
      });

      alert(response.data.message || "Exchange request sent successfully!");

      setShowRequestForm(false);
      setSelectedTeacher(null);
      setOfferedSkill("");
      setMessage("");
    } catch (error) {
      console.error("Full error:", error);
      console.log("Error response:", error.response?.data);
      console.log("Status code:", error.response?.status);
      console.log("Error message:", error.message);

      alert(
        error.response?.data?.message ||
          error.message ||
          "Failed to send exchange request.",
      );
    } finally {
      setSendingRequest(false);
    }
  };
  return (
    <div className="teachers-page">
      <Link to="/explore" className="back-link">
        <ArrowLeft size={17} /> Back to Explore
      </Link>

      <header className="teachers-header">
        <span>YOUR LEARNING JOURNEY</span>
        <h1>
          Learn <em>{skillName || "Something New"}</em>
        </h1>
        <p>Connect with people who are ready to share their knowledge.</p>
      </header>

      <main className="teachers-content">
        {showRequestForm && selectedTeacher && (
          <form className="request-form" onSubmit={handleSendRequest}>
            <h2>Send Exchange Request</h2>
            <p>
              You're requesting to learn {skillName} from {selectedTeacher.name}
              .
            </p>
            <label>Skill You Can Teach</label>
            <select
              value={offeredSkill}
              onChange={(e) => setOfferedSkill(e.target.value)}
            >
              <option value="">Select a skill</option>
              {mySkills.skillsToTeach.map((skill) => (
                <option key={skill._id} value={skill._id}>
                  {skill.name}
                </option>
              ))}
            </select>

            <label>Skill You Want to Learn</label>
            <input type="text" value={skillName} disabled />

            <label>Message (Optional)</label>
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Introduce yourself and explain what you'd like to learn..."
            />
            <div className="request-form-actions">
              <button
                type="button"
                onClick={() => {
                  setShowRequestForm(false);
                  setSelectedTeacher(null);
                }}
              >
                Cancel
              </button>

              <button type="submit" disabled={sendingRequest}>
                {sendingRequest ? "Sending..." : "Send Request"}
              </button>
            </div>
          </form>
        )}
        {loading ? (
          <p>Finding teachers...</p>
        ) : error ? (
          <p>{error}</p>
        ) : teachers.length > 0 ? (
          <div className="teachers-grid">
            {teachers.map((teacher) => (
              <article className="teacher-card" key={teacher._id}>
                <h2>{teacher.name}</h2>

                <p>{teacher.bio || "A SkillSwap community member."}</p>

                <span>
                  <MapPin size={16} />
                  {teacher.location || "Location not provided"}
                </span>

                <div className="teacher-skills">
                  <GraduationCap size={17} />
                  {teacher.skillsToTeach.map((skill) => (
                    <span key={skill._id}>{skill.name}</span>
                  ))}
                </div>
                <button
                  className="teacher-profile-action"
                  onClick={() => navigate(`/profile/${teacher._id}`)}
                >
                  View Profile
                </button>
                <button
                  className="teacher-action"
                  onClick={() => {
                    setSelectedTeacher(teacher);
                    setShowRequestForm(true);
                  }}
                >
                  Send Exchange Request
                </button>
              </article>
            ))}
          </div>
        ) : (
          <p>No teachers found for this skill yet.</p>
        )}
      </main>
    </div>
  );
};

export default Teachers;
