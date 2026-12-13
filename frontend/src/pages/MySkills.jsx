import { useEffect, useState } from "react";
import { Plus, BookOpen, GraduationCap, Trash2 } from "lucide-react";
import API from "../services/api";
import { Link } from "react-router-dom";
import "../styles/MySkills.css";

const MySkills = () => {
    const [skills, setSkills] = useState([]);
    const [skillName, setSkillName] = useState("");
    const [skillType, setSkillType] = useState("teach");
    const [loading, setLoading] = useState(true);
    const [availableSkills, setAvailableSkills] = useState([]);

    useEffect(() => {
        fetchSkills();
        fetchAvailableSkills();
    }, []);

    const fetchSkills = async () => {
        try {
            setLoading(true);

            const response = await API.get("/skills/my-skills");

            setSkills([
                ...response.data.skillsToTeach.map((skill) => ({
                    ...skill,
                    type: "teach",
                })),
                ...response.data.skillsToLearn.map((skill) => ({
                    ...skill,
                    type: "learn",
                })),
            ]);
        } catch (error) {
            console.error("Failed to fetch skills:", error);
        } finally {
            setLoading(false);
        }
    };

    const fetchAvailableSkills = async () => {
        try {
            const response = await API.get("/skills");
            setAvailableSkills(response.data.skills);
        } catch (error) {
            console.error("Failed to fetch available skills:", error);
        }
    };

    const addSkill = async (e) => {
        e.preventDefault();

        if (!skillName) {
            alert("Please select a skill");
            return;
        }

        try {
            const endpoint =
                skillType === "teach" ? "/skills/teach" : "/skills/learn";

            await API.post(endpoint, {
                skillId: skillName,
            });

            setSkillName("");
            await fetchSkills();

            alert("Skill added successfully!");
        } catch (error) {
            console.error(error);
            alert(error.response?.data?.message || "Failed to add skill");
        }
    };

    const handleRemoveSkill = async (skillId, type) => {
        const confirmed = window.confirm(
            "Are you sure you want to remove this skill?",
        );

        if (!confirmed) return;

        try {
            await API.delete(`/skills/${skillId}?type=${type}`);
            await fetchSkills();
            alert("Skill removed successfully!");
        } catch (error) {
            console.error(error);
            alert(error.response?.data?.message || "Failed to remove skill");
        }
    };

    return (
        <div className="my-skills-page">
            <Link to="/dashboard" className="back-link">
                ← Dashboard
            </Link>

            <header className="my-skills-header">
                <span>YOUR PERSONAL SKILL SPACE</span>
                <h1>
                    My <em>Skills</em>
                </h1>
                <p>Share what you know and discover what you'd love to learn.</p>
            </header>

            <form className="add-skill-form" onSubmit={addSkill}>
                <select
                    value={skillType}
                    onChange={(e) => setSkillType(e.target.value)}
                >
                    <option value="teach">I can teach</option>
                    <option value="learn">I want to learn</option>
                </select>
                <select
                    value={skillName}
                    onChange={(e) => setSkillName(e.target.value)}
                    required
                >
                    <option value="">Select a skill</option>

                    {availableSkills.map((skill) => (
                        <option key={skill._id} value={skill._id}>
                            {skill.name} ({skill.category})
                        </option>
                    ))}
                </select>

                <button type="submit">
                    <Plus size={18} /> Add Skill
                </button>
            </form>

            {loading ? (
                <p>Loading your skills...</p>
            ) : (
                <div className="my-skills-grid">
                    <section className="my-skill-section">
                        <h2>
                            <BookOpen size={20} /> Skills I Can Teach
                        </h2>

                        {skills.filter((s) => s.type === "teach").length === 0 ? (
                            <p className="skills-empty">No teaching skills added yet.</p>
                        ) : (
                            skills
                                .filter((s) => s.type === "teach")
                                .map((skill) => (
                                    <div className="my-skill-item" key={skill._id}>
                                        <span>
                                            {skill.name}
                                            <small> ({skill.category})</small>
                                        </span>

                                        <span className="skill-type-label">Teaching</span>

                                        <button
                                            type="button"
                                            onClick={() => handleRemoveSkill(skill._id, "teach")}
                                            title="Remove skill"
                                        >
                                            <Trash2 size={16} />
                                        </button>
                                    </div>
                                ))
                        )}
                    </section>

                    <section className="my-skill-section">
                        <h2>
                            <GraduationCap size={20} /> Skills I Want to Learn
                        </h2>

                        {skills.filter((s) => s.type === "learn").length === 0 ? (
                            <p className="skills-empty">No learning skills added yet.</p>
                        ) : (
                            skills
                                .filter((s) => s.type === "learn")
                                .map((skill) => (
                                    <div className="my-skill-item" key={skill._id}>
                                        <span>
                                            {skill.name}
                                            <small> ({skill.category})</small>
                                        </span>

                                        <span className="skill-type-label learn-label">Learning</span>

                                        <button
                                            type="button"
                                            onClick={() => handleRemoveSkill(skill._id, "learn")}
                                            title="Remove skill"
                                        >
                                            <Trash2 size={16} />
                                        </button>
                                    </div>
                                ))
                        )}
                    </section>
                </div>
            )}
        </div>
    );
};

export default MySkills;
