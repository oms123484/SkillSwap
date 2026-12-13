import { Link } from "react-router-dom";
import { ArrowRight, Users, BookOpen } from "lucide-react";
import Navbar from "../components/Navbar";
import "../styles/Home.css";
import ExploreSkills from "../components/ExploreSkills";
import HowItWorks from "../components/HowItWorks";
import Community from "../components/Community";
import Footer from "../components/Footer";
import { useEffect, useState } from "react";
import API from "../services/api";

const Home = () => {
  const [stats, setStats] = useState({
    communityMembers: 0,
    skillsShared: 0,
    hoursExchanged: 0,
  });

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const response = await API.get("/stats");
        setStats(response.data);
      } catch (error) {
        console.error("Failed to fetch homepage stats:", error);
      }
    };

    fetchStats();
  }, []);
  return (
    <div className="home">
      <Navbar />

      <section className="hero">
        <div className="hero-content">
          <div className="hero-tag">
            <Users size={15} />A community built on sharing
          </div>

          <h1>
            Share what you know.
            <br />
            Learn what you <span>love.</span>
          </h1>

          <p className="hero-description">
            Everyone has something valuable to teach. Connect with people,
            exchange skills, and grow together without spending a fortune.
          </p>

          <div className="hero-buttons">
            <Link to="/register" className="primary-button">
              Start Swapping <ArrowRight size={17} />
            </Link>

            <a href="#explore" className="secondary-button">
              <BookOpen size={17} />
              Explore Skills
            </a>
          </div>

          <div className="hero-stats">
            <div>
              <div className="stat-number">
                {stats.communityMembers.toLocaleString()}+
              </div>
              <div className="stat-label">Community Members</div>
            </div>

            <div>
              <div className="stat-number">
                {stats.skillsShared.toLocaleString()}+
              </div>
              <div className="stat-label">Skills Shared</div>
            </div>

            <div>
              <div className="stat-number">
                {stats.hoursExchanged.toLocaleString()}+
              </div>
              <div className="stat-label">Hours Exchanged</div>
            </div>
          </div>
        </div>

        <div className="hero-visual">
          <img
            className="hero-image"
            src="https://images.unsplash.com/photo-1521737711867-e3b97375f902?w=900"
            alt="People collaborating and learning together"
          />

          <div className="floating-card">
            <strong>Learn. Teach. Repeat.</strong>
            <p>Your next skill partner is waiting.</p>
          </div>
        </div>
      </section>
      <ExploreSkills />
      <HowItWorks />
      <Community />
      <Footer />
    </div>
  );
};

export default Home;
