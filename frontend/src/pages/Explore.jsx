import { useState, useEffect } from "react";
import {
  Search,
  Code,
  Palette,
  Languages,
  Music,
  Camera,
  Briefcase,
  ArrowRight,
  Monitor,
  TrendingUp,
  BookOpen,
  Dumbbell,
  Utensils,
  Heart,
  BriefcaseBusiness,
  GraduationCap,
} from "lucide-react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";

import "../styles/Explore.css";
import API from "../services/api";

const categoryIcons = {
  Programming: Code,
  Technology: Monitor,
  Design: Palette,
  Languages: Languages,
  Music: Music,
  Photography: Camera,
  Business: BriefcaseBusiness,
  Marketing: TrendingUp,
  Education: GraduationCap,
  Academics: BookOpen,
  Fitness: Dumbbell,
  Cooking: Utensils,
  Lifestyle: Heart,
  Personal: Heart,
};

const Explore = () => {
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState("All Skills");
  const [skills, setSkills] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  // Read search query from dashboard URL
  useEffect(() => {
    const searchQuery = searchParams.get("search") || "";
    setSearch(searchQuery);
  }, [searchParams]);

  const categories = [
    { name: "All Skills", icon: Briefcase },
    ...Array.from(new Set(skills.map((skill) => skill.category))).map(
      (name) => ({
        name,
        icon: categoryIcons[name] || Briefcase,
      }),
    ),
  ];

  // Fetch all available skills
  useEffect(() => {
    const fetchSkills = async () => {
      try {
        const response = await API.get("/skills");
        setSkills(response.data.skills || []);
      } catch (error) {
        console.error("Failed to fetch skills:", error);
        setError("Unable to load skills. Please try again.");
      } finally {
        setLoading(false);
      }
    };

    fetchSkills();
  }, []);

  // Filter skills by search and category
  const filteredSkills = skills.filter((skill) => {
    const matchesSearch = skill.name
      .toLowerCase()
      .includes(search.toLowerCase());

    const matchesCategory =
      activeCategory === "All Skills" || skill.category === activeCategory;

    return matchesSearch && matchesCategory;
  });

  return (
    <div className="explore-page">
      <header className="explore-header">
        <Link to="/dashboard" className="back-link">
          ← Back to Dashboard
        </Link>

        <span className="explore-tag">DISCOVER SOMETHING NEW</span>

        <h1>
          Explore <span>Skills.</span>
        </h1>

        <p>
          Find something you're curious about and meet people who can teach you.
        </p>

        <div className="explore-search">
          <Search size={20} />

          <input
            type="text"
            placeholder="Search for a skill..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </header>

      <main className="explore-content">
        <div className="category-list">
          {categories.map((category) => {
            const Icon = category.icon;

            return (
              <button
                key={category.name}
                className={`category-button ${
                  activeCategory === category.name ? "selected" : ""
                }`}
                onClick={() => setActiveCategory(category.name)}
              >
                <Icon size={17} />
                {category.name}
              </button>
            );
          })}
        </div>

        <div className="explore-results-heading">
          <div>
            <h2>Skills to explore</h2>
            <p>{filteredSkills.length} skills found</p>
          </div>
        </div>

        <div className="skills-grid">
          {loading ? (
            <p>Loading skills...</p>
          ) : error ? (
            <p className="no-skills">{error}</p>
          ) : filteredSkills.length > 0 ? (
            filteredSkills.map((skill) => (
              <article className="explore-skill-card" key={skill._id}>
                <span className="skill-category">{skill.category}</span>

                <h3>{skill.name}</h3>

                <p>
                  Discover this skill and connect with people who can teach you.
                </p>

                <span className="skill-level">Community learning</span>

                <button
                  className="skill-action"
                  onClick={() => navigate(`/teachers/${skill._id}`)}
                >
                  Find a teacher <ArrowRight size={16} />
                </button>
              </article>
            ))
          ) : (
            <div className="no-skills">
              <h3>No skills found</h3>
              <p>Try another search or category.</p>
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default Explore;
