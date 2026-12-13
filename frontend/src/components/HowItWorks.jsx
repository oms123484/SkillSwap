import {
    UserRoundPlus,
    Users,
    GraduationCap,
    ArrowRight
} from "lucide-react";

import "../styles/HowItWorks.css";

const steps = [
    {
        number: "01",
        title: "Share your skills",
        description:
            "Add the skills you can teach and the things you would love to learn.",
        icon: UserRoundPlus
    },
    {
        number: "02",
        title: "Find your match",
        description:
            "Discover people whose learning goals match what you have to offer.",
        icon: Users
    },
    {
        number: "03",
        title: "Learn together",
        description:
            "Connect, exchange knowledge and grow together through real sessions.",
        icon: GraduationCap
    }
];

const HowItWorks = () => {
    return (
        <section className="how-section" id="how-it-works">

            <div className="how-heading">
                <span className="section-label">SIMPLE AS THAT</span>

                <h2>
                    Learning is better <span>together.</span>
                </h2>

                <p>
                    No complicated process. Just people sharing
                    what they know and learning something new.
                </p>
            </div>

            <div className="steps-grid">
                {steps.map((step) => {
                    const Icon = step.icon;

                    return (
                        <div className="step-card" key={step.number}>

                            <div className="step-top">
                                <span>{step.number}</span>

                                <div className="step-icon">
                                    <Icon size={26} />
                                </div>
                            </div>

                            <h3>{step.title}</h3>

                            <p>{step.description}</p>

                        </div>
                    );
                })}
            </div>

            <div className="how-cta">
                <span>Ready to exchange your first skill?</span>

                <a href="/register">
                    Join the community <ArrowRight size={17} />
                </a>
            </div>

        </section>
    );
};

export default HowItWorks;
