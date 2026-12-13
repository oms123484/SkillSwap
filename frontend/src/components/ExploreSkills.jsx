import {
    Code2,
    Palette,
    Languages,
    Music2,
    Camera,
    BriefcaseBusiness,
    ArrowUpRight
} from "lucide-react";

import "../styles/ExploreSkills.css";

const categories = [
    {
        title: "Programming",
        description: "Build something amazing with code.",
        skills: "React · Python · Java",
        icon: Code2,
        color: "programming"
    },
    {
        title: "Design",
        description: "Turn your creative ideas into reality.",
        skills: "UI/UX · Figma · Canva",
        icon: Palette,
        color: "design"
    },
    {
        title: "Languages",
        description: "Learn a language, connect with people.",
        skills: "English · Spanish · French",
        icon: Languages,
        color: "languages"
    },
    {
        title: "Music",
        description: "Discover the musician within you.",
        skills: "Guitar · Piano · Singing",
        icon: Music2,
        color: "music"
    },
    {
        title: "Photography",
        description: "Capture moments and tell stories.",
        skills: "Portrait · Editing · Lighting",
        icon: Camera,
        color: "photography"
    },
    {
        title: "Business",
        description: "Learn skills to grow your ideas.",
        skills: "Marketing · Finance · Sales",
        icon: BriefcaseBusiness,
        color: "business"
    }
];

const ExploreSkills = () => {
    return (
        <section className="explore-section" id="explore">

            <div className="explore-heading">
                <div>
                    <span className="section-label">
                        EXPLORE POSSIBILITIES
                    </span>

                    <h2>
                        Find something worth <span>learning.</span>
                    </h2>

                    <p>
                        From coding to creativity, discover skills
                        shared by people just like you.
                    </p>
                </div>

                <a href="/register" className="view-all-link">
                    Explore all skills <ArrowUpRight size={18} />
                </a>
            </div>

            <div className="skills-grid">
                {categories.map((category) => {
                    const Icon = category.icon;

                    return (
                        <div
                            className="skill-card"
                            key={category.title}
                        >
                            <div className={`skill-icon ${category.color}`}>
                                <Icon size={25} />
                            </div>

                            <h3>{category.title}</h3>

                            <p>{category.description}</p>

                            <div className="skill-card-bottom">
                                <span>{category.skills}</span>
                                <ArrowUpRight size={18} />
                            </div>
                        </div>
                    );
                })}
            </div>

        </section>
    );
};

export default ExploreSkills;
