import { useEffect, useState } from "react";
import {
  LayoutDashboard,
  Compass,
  BookOpen,
  Users,
  MessageSquare,
  CalendarDays,
  Settings,
  LogOut,
  Bell,
  Inbox,
  Search,
  ArrowRight,
} from "lucide-react";

import API from "../services/api";
import "../styles/Dashboard.css";
import { NavLink, Link, useNavigate } from "react-router-dom";

const Dashboard = () => {
  const navigate = useNavigate();

  const [user, setUser] = useState(null);
  const [stats, setStats] = useState({
    totalMatches: 0,
    pendingRequests: 0,
    upcomingSessions: 0,
  });

  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [notifications, setNotifications] = useState([]);
  const [showNotifications, setShowNotifications] = useState(false);

  // Fetch Dashboard Data
  const fetchDashboardData = async () => {
    try {
      const [
        profileResponse,
        matchesResponse,
        receivedResponse,
        sentResponse,
        sessionsResponse,
      ] = await Promise.all([
        API.get("/auth/profile"),
        API.get("/matches"),
        API.get("/exchanges/received"),
        API.get("/exchanges/sent"),
        API.get("/session/my-sessions"),
      ]);

      const profile = profileResponse.data.user || profileResponse.data;
      setUser(profile);

      const matches = matchesResponse.data.matches || [];

      const receivedRequests = receivedResponse.data.requests || [];

      const pendingNotifications = receivedRequests.filter(
        (request) => request.status === "pending",
      );

      setNotifications(pendingNotifications);

      const sentRequests = sentResponse.data.requests || [];

      const allRequests = [...receivedRequests, ...sentRequests];

      const pendingRequests = allRequests.filter(
        (request) => request.status === "pending",
      ).length;

      const sessions = sessionsResponse.data.sessions || [];

      const upcomingSessions = sessions.filter(
        (session) =>
          session.status === "scheduled" &&
          new Date(session.scheduledAt) >= new Date(),
      ).length;

      setStats({
        totalMatches: matches.length,
        pendingRequests,
        upcomingSessions,
      });
    } catch (error) {
      console.error("Dashboard data fetch failed:", error);
    }
  };

  // Initial Dashboard Data Fetch
  useEffect(() => {
    fetchDashboardData().finally(() => setLoading(false));
  }, []);

  // Automatically Refresh Dashboard Every 30 Seconds
  useEffect(() => {
    const interval = setInterval(() => {
      fetchDashboardData();
    }, 30000);

    return () => clearInterval(interval);
  }, []);

  // Logout
  const handleLogout = async () => {
    try {
      await API.post("/auth/logout");
    } catch (error) {
      console.error("Logout request failed:", error);
    } finally {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      navigate("/login", { replace: true });
    }
  };

  // Search
  const handleSearch = (e) => {
    e.preventDefault();

    if (searchTerm.trim()) {
      navigate(`/explore?search=${encodeURIComponent(searchTerm.trim())}`);
    } else {
      navigate("/explore");
    }
  };

  return (
    <div className="dashboard-layout">
      <aside className="dashboard-sidebar">
        <div className="dashboard-logo">
          <span className="logo-icon">S</span>
          SkillSwap
        </div>

        <p className="sidebar-label">MENU</p>

        <nav className="sidebar-nav">
          <NavLink
            to="/dashboard"
            className={({ isActive }) =>
              `sidebar-link ${isActive ? "active" : ""}`
            }
          >
            <LayoutDashboard size={19} />
            <span>Dashboard</span>
          </NavLink>

          <NavLink to="/explore" className="sidebar-link">
            <Compass size={19} />
            <span>Explore Skills</span>
          </NavLink>

          <NavLink to="/my-skills" className="sidebar-link">
            <BookOpen size={19} />
            <span>My Skills</span>
          </NavLink>

          <NavLink to="/matches" className="sidebar-link">
            <Users size={19} />
            <span>My Matches</span>
          </NavLink>

          <NavLink to="/requests" className="sidebar-link">
            <MessageSquare size={19} />
            <span>Requests</span>
          </NavLink>

          <NavLink to="/sessions" className="sidebar-link">
            <CalendarDays size={19} />
            <span>Sessions</span>
          </NavLink>
        </nav>

        <div className="sidebar-bottom">
          <NavLink to="/profile" className="sidebar-link">
            <Settings size={19} />
            <span>My Profile</span>
          </NavLink>

          <button
            type="button"
            className="sidebar-link logout-button"
            onClick={handleLogout}
          >
            <LogOut size={19} />
            <span>Log out</span>
          </button>
        </div>
      </aside>

      <main className="dashboard-main">
        <header className="dashboard-header">
          <div>
            <h1>Dashboard</h1>
            <p>Your learning journey starts here.</p>
          </div>

          <div className="dashboard-header-actions">
            <Link
              to="/messages"
              className="notification-button inbox-button"
              aria-label="Open inbox"
              title="Inbox"
            >
              <Inbox size={20} />
            </Link>
            <div className="notification-wrapper">
              <button
                type="button"
                className="notification-button"
                aria-label="Notifications"
                aria-expanded={showNotifications}
                onClick={() => setShowNotifications(!showNotifications)}
              >
                <Bell size={20} />

                {notifications.length > 0 && (
                  <span className="notification-badge">
                    {notifications.length}
                  </span>
                )}
              </button>

              {showNotifications && (
                <div className="notification-dropdown">
                  <div className="notification-dropdown-header">
                    <h3>Notifications</h3>
                    <span>{notifications.length} pending</span>
                  </div>

                  {notifications.length === 0 ? (
                    <p className="no-notifications">You're all caught up!</p>
                  ) : (
                    <div className="notification-list">
                      {notifications.slice(0, 5).map((request) => (
                        <div className="notification-item" key={request._id}>
                          <div className="notification-item-icon">
                            <Users size={18} />
                          </div>

                          <div className="notification-item-content">
                            <h4>
                              {request.sender?.name || "Someone"} sent you a
                              request
                            </h4>

                            <p>
                              Offers {request.offeredSkill?.name || "a skill"} ·
                              Wants {request.requestedSkill?.name || "a skill"}
                            </p>

                            <span>
                              {new Date(request.createdAt).toLocaleDateString()}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  <button
                    type="button"
                    className="notification-view-all"
                    onClick={() => {
                      setShowNotifications(false);
                      navigate("/requests");
                    }}
                  >
                    View all requests <ArrowRight size={15} />
                  </button>
                </div>
              )}
            </div>

            <Link
              to="/profile"
              className="dashboard-avatar"
              aria-label="Open my profile"
              title="My Profile"
            >
              {user?.name?.charAt(0).toUpperCase() || "U"}
            </Link>
          </div>
        </header>

        <section className="dashboard-welcome">
          <div>
            <span className="welcome-tag">YOUR SKILLS JOURNEY</span>

            <h2>Welcome back, {user?.name?.split(" ")[0] || "Learner"}!</h2>

            <p>Ready to share something you know and learn something new?</p>
          </div>

          <div className="welcome-decoration">✦</div>
        </section>

        <section className="dashboard-stats">
          <div
            className="dashboard-stat-card clickable-card"
            onClick={() => navigate("/matches")}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                navigate("/matches");
              }
            }}
          >
            <div className="stat-icon green">
              <Users size={21} />
            </div>
            <p>Total Matches</p>
            <h3>{loading ? "..." : stats.totalMatches}</h3>
            <span>People to learn with</span>
          </div>

          <div
            className="dashboard-stat-card clickable-card"
            onClick={() => navigate("/requests")}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                navigate("/requests");
              }
            }}
          >
            <div className="stat-icon orange">
              <MessageSquare size={21} />
            </div>
            <p>Pending Requests</p>
            <h3>{loading ? "..." : stats.pendingRequests}</h3>
            <span>Waiting for a response</span>
          </div>

          <div
            className="dashboard-stat-card clickable-card"
            onClick={() => navigate("/sessions")}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                navigate("/sessions");
              }
            }}
          >
            <div className="stat-icon sage">
              <CalendarDays size={21} />
            </div>
            <p>Upcoming Sessions</p>
            <h3>{loading ? "..." : stats.upcomingSessions}</h3>
            <span>Your learning sessions</span>
          </div>
        </section>

        <section className="dashboard-explore">
          <div className="dashboard-section-heading">
            <div>
              <h2>Find your next skill</h2>
              <p>Discover people who can teach you something new.</p>
            </div>

            <button
              type="button"
              className="explore-link"
              onClick={() => navigate("/explore")}
            >
              Explore <ArrowRight size={16} />
            </button>
          </div>

          <form className="dashboard-search" onSubmit={handleSearch}>
            <Search size={19} />

            <input
              type="text"
              placeholder="What would you like to learn today?"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />

            <button type="submit" className="dashboard-search-button">
              Search
            </button>
          </form>
        </section>

        <section className="dashboard-empty">
          <div className="empty-icon">
            <BookOpen size={27} />
          </div>

          <h3>Your learning journey is waiting</h3>

          <p>
            Add skills you can teach and skills you want to learn to find your
            perfect match.
          </p>

          <button type="button" onClick={() => navigate("/my-skills")}>
            Manage My Skills
          </button>
        </section>
      </main>
    </div>
  );
};

export default Dashboard;
