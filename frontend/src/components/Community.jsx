import { ArrowRight, Heart, Users } from "lucide-react";
import { Link } from "react-router-dom";
import "../styles/Community.css";

const Community = () => {
    return (
        <section className="community-section" id="community">

            <div className="community-content">
                <span className="section-label">
                    MORE THAN JUST SKILLS
                </span>

                <h2>
                    Good things happen when
                    <span> people share.</span>
                </h2>

                <p>
                    SkillSwap is about people helping people.
                    Share your knowledge, meet curious minds,
                    and build meaningful connections along the way.
                </p>

                <div className="community-points">
                    <div>
                        <Users size={19} />
                        A welcoming learning community
                    </div>

                    <div>
                        <Heart size={19} />
                        Knowledge without boundaries
                    </div>
                </div>

                <Link to="/register" className="community-button">
                    Become a member <ArrowRight size={17} />
                </Link>
            </div>

            <div className="community-image">
                <img
                    src="https://images.unsplash.com/photo-1528605248644-14dd04022da1?w=900"
                    alt="Friends sharing ideas around a table"
                />
            </div>

        </section>
    );
};

export default Community;
