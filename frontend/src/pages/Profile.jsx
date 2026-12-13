
import { useEffect, useState } from "react";
import API from "../services/api";
import "../styles/Profile.css";
import { useNavigate, useParams } from "react-router-dom";

const Profile = () => {
  const { userId } = useParams();
  const navigate = useNavigate();

  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [isEditing, setIsEditing] = useState(false);

  const [formData, setFormData] = useState({
    name: "",
    bio: "",
    location: "",
  });

  const [saving, setSaving] = useState(false);

  const [mySkills, setMySkills] = useState({
    skillsToTeach: [],
    skillsToLearn: [],
  });

  const [ratingData, setRatingData] = useState({
    averageRating: 0,
    totalReviews: 0,
  });

  const [reviews, setReviews] = useState([]);

  const currentUser = JSON.parse(
    localStorage.getItem("user") || "null"
  );

  const isOwnProfile = !userId || userId === currentUser?.id;

  // Generate profile initials
  const initials = (profile?.name || "User")
    .trim()
    .split(/\s+/)
    .map((word) => word[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  // Fetch user's skills
  useEffect(() => {
    if (userId) return;

    const fetchMySkills = async () => {
      try {
        const response = await API.get("/skills/my-skills");

        setMySkills({
          skillsToTeach: response.data.skillsToTeach || [],
          skillsToLearn: response.data.skillsToLearn || [],
        });
      } catch (error) {
        console.error("Failed to fetch skills:", error);
      }
    };

    fetchMySkills();
  }, [userId]);

  // Fetch reviews and rating
  useEffect(() => {
    const fetchReviews = async () => {
      try {
        const targetUserId = userId || currentUser?.id;

        if (!targetUserId) return;

        const [ratingResponse, reviewsResponse] = await Promise.all([
          API.get(`/reviews/user/${targetUserId}/average`),
          API.get(`/reviews/user/${targetUserId}`),
        ]);

        setRatingData(ratingResponse.data);
        setReviews(reviewsResponse.data.reviews || []);
      } catch (error) {
        console.error("Failed to fetch reviews:", error);
      }
    };

    fetchReviews();
  }, [userId, currentUser?.id]);

  // Fetch profile
  useEffect(() => {
    const fetchProfile = async () => {
      try {
        setLoading(true);
        setError("");

        const response = userId
          ? await API.get(`/auth/public/${userId}`)
          : await API.get("/auth/profile");

        const user = response.data.user;

        setProfile(user);

        // Public profile API returns populated skills.
        // Own profile skills are fetched separately.
        if (userId) {
          setMySkills({
            skillsToTeach: user.skillsToTeach || [],
            skillsToLearn: user.skillsToLearn || [],
          });
        }

        setFormData({
          name: user.name || "",
          bio: user.bio || "",
          location: user.location || "",
        });
      } catch (error) {
        console.error("Profile fetch error:", error);
        setError("Unable to load profile.");
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, [userId]);

  // Update profile
  const handleUpdateProfile = async (e) => {
    e.preventDefault();

    try {
      setSaving(true);

      const response = await API.put("/auth/profile", formData);

      setProfile(response.data.user);
      setIsEditing(false);

      alert("Profile updated successfully!");
    } catch (error) {
      console.error("Profile update error:", error);
      alert(
        error.response?.data?.message ||
          "Failed to update profile."
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <p>Loading profile...</p>;
  if (error) return <p>{error}</p>;
  if (!profile) return <p>Profile not found.</p>;

  return (
    <div className="profile-page">
      {/* Profile Header */}
      <div className="profile-header">
        <div className="profile-avatar">
          <span>{initials}</span>
        </div>

        <div className="profile-header-info">
          <span className="profile-label">
            {isOwnProfile ? "YOUR ACCOUNT" : "COMMUNITY MEMBER"}
          </span>

          <h1>
            {isOwnProfile
              ? "My Profile"
              : `${profile.name}'s Profile`}
          </h1>

          {isOwnProfile && (
            <p className="profile-email">
              {profile.email || currentUser?.email || ""}
            </p>
          )}

          {!isOwnProfile && (
            <button onClick={() => navigate(`/messages/${userId}`)}>
              Message
            </button>
          )}
        </div>
      </div>

      {/* Profile Information */}
      <div className="profile-details">
        <p>{profile.bio || "No bio added yet."}</p>

        <p>
          <strong>Location:</strong>{" "}
          {profile.location || "Location not added yet."}
        </p>
      </div>

      {/* Skills */}
      <div className="profile-skills">
        <div>
          <h2>Skills I Teach</h2>

          {mySkills.skillsToTeach.length > 0 ? (
            <div className="skill-tags">
              {mySkills.skillsToTeach.map((skill) => (
                <span key={skill._id}>
                  {skill.name}
                </span>
              ))}
            </div>
          ) : (
            <p>No teaching skills added yet.</p>
          )}
        </div>

        <div>
          <h2>Skills I Want to Learn</h2>

          {mySkills.skillsToLearn.length > 0 ? (
            <div className="skill-tags">
              {mySkills.skillsToLearn.map((skill) => (
                <span key={skill._id}>
                  {skill.name}
                </span>
              ))}
            </div>
          ) : (
            <p>No learning skills added yet.</p>
          )}
        </div>
      </div>

      {/* Reputation */}
      <div className="profile-reputation">
        <h2>My Reputation</h2>

        <div className="rating-summary">
          <h3>
            ⭐ {Number(ratingData.averageRating || 0).toFixed(1)} / 5
          </h3>

          <p>{ratingData.totalReviews || 0} Reviews</p>
        </div>
      </div>

      {/* Received Reviews */}
      <div className="received-reviews">
        <h2>Reviews from Others</h2>

        {reviews.length === 0 ? (
          <p>No reviews received yet.</p>
        ) : (
          <div className="reviews-list">
            {reviews.map((review) => (
              <div className="review-card" key={review._id}>
                <div className="review-card-header">
                  <h3>
                    {review.reviewer?.name || "Anonymous"}
                  </h3>

                  <span>⭐ {review.rating}/5</span>
                </div>

                <p>
                  {review.comment || "No written feedback."}
                </p>

                <small>
                  {new Date(review.createdAt).toLocaleDateString()}
                </small>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Edit Profile */}
      {isOwnProfile && (
        <>
          <button onClick={() => setIsEditing(!isEditing)}>
            {isEditing ? "Close Edit" : "Edit Profile"}
          </button>

          {isEditing && (
            <form
              onSubmit={handleUpdateProfile}
              className="profile-form"
            >
              <div className="form-group">
                <label>Name</label>

                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      name: e.target.value,
                    })
                  }
                  required
                />
              </div>

              <div className="form-group">
                <label>Bio</label>

                <textarea
                  value={formData.bio}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      bio: e.target.value,
                    })
                  }
                  rows={4}
                />
              </div>

              <div className="form-group">
                <label>Location</label>

                <input
                  type="text"
                  value={formData.location}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      location: e.target.value,
                    })
                  }
                />
              </div>

              <button type="submit" disabled={saving}>
                {saving ? "Saving..." : "Save Changes"}
              </button>
            </form>
          )}
        </>
      )}
    </div>
  );
};

export default Profile;
