
const sendVerificationEmail = async (email, verificationLink) => {
    if (!process.env.RESEND_API_KEY) {
        throw new Error("Email verification is currently disabled. RESEND_API_KEY is not configured.");
    }

    const { Resend } = require("resend");
    const resend = new Resend(process.env.RESEND_API_KEY);

    const { data, error } = await resend.emails.send({
        from: "SkillSwap <onboarding@resend.dev>",
        to: email,
        subject: "Verify your SkillSwap email",
        html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto;">
                <h2>Welcome to SkillSwap!</h2>
                <p>Thanks for joining our community.</p>
                <p>Please verify your email address by clicking below:</p>
                <a href="${verificationLink}"
                   style="display: inline-block; padding: 12px 20px; background: #244c3b; color: white; text-decoration: none; border-radius: 6px;">
                    Verify Email
                </a>
                <p>This verification link expires in 24 hours.</p>
            </div>
        `,
    });

    if (error) {
        throw new Error(error.message);
    }

    return data;
};

module.exports = { sendVerificationEmail };
