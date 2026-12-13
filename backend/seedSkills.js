
const mongoose = require("mongoose");
const dotenv = require("dotenv");
const Skill = require("./models/Skill");

dotenv.config();

const skills = [
    // Web Development
    { name: "HTML", category: "Web Development" },
    { name: "CSS", category: "Web Development" },
    { name: "JavaScript", category: "Web Development" },
    { name: "React", category: "Web Development" },
    { name: "Node.js", category: "Web Development" },
    { name: "Express.js", category: "Web Development" },
    { name: "MongoDB", category: "Web Development" },
    { name: "TypeScript", category: "Web Development" },
    { name: "Next.js", category: "Web Development" },

    // Programming
    { name: "Python", category: "Programming" },
    { name: "Java", category: "Programming" },
    { name: "C", category: "Programming" },
    { name: "C++", category: "Programming" },
    { name: "Data Structures", category: "Programming" },
    { name: "SQL", category: "Programming" },
    { name: "Git & GitHub", category: "Programming" },

    // Data & AI
    { name: "Machine Learning", category: "Data & AI" },
    { name: "Data Analytics", category: "Data & AI" },
    { name: "Power BI", category: "Data & AI" },
    { name: "Excel", category: "Data & AI" },
    { name: "Data Visualization", category: "Data & AI" },
    { name: "Generative AI", category: "Data & AI" },

    // Design & Creativity
    { name: "UI/UX Design", category: "Design & Creativity" },
    { name: "Figma", category: "Design & Creativity" },
    { name: "Photoshop", category: "Design & Creativity" },
    { name: "Video Editing", category: "Design & Creativity" },
    { name: "Digital Illustration", category: "Design & Creativity" },

    // Communication & Professional
    { name: "Public Speaking", category: "Communication" },
    { name: "English Communication", category: "Communication" },
    { name: "Interview Preparation", category: "Professional Skills" },
    { name: "Resume Building", category: "Professional Skills" },
];

const seedSkills = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI);

        const result = await Skill.bulkWrite(
            skills.map((skill) => ({
                updateOne: {
                    filter: { name: skill.name },
                    update: { $setOnInsert: skill },
                    upsert: true,
                },
            }))
        );

        console.log("Skills seeded successfully!");
        console.log(`Inserted: ${result.upsertedCount}`);
        console.log(`Already existing: ${skills.length - result.upsertedCount}`);
    } catch (error) {
        console.error("Error seeding skills:", error);
    } finally {
        await mongoose.disconnect();
    }
};

seedSkills();
