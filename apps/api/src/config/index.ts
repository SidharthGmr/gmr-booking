import dotenv from "dotenv";
import env from "./env";

dotenv.config();
dotenv.config({ path: `.env.${process.env.NODE_ENV || "development"}` });

const config = {
  jwt: {
    secret: process.env.JWT_SECRET || "",
    audience: process.env.JWT_AUDIENCE || "",
    issuer: process.env.JWT_ISSUER || "",
    accessExpires: process.env.JWT_ACCESS_EXPIRES || "5m",
    refreshExpires: process.env.JWT_REFRESH_EXPIRES || "30m",
    emailVerifyExpires: process.env.JWT_EMAIL_VERIFY_EXPIRES || "1d",
    passwordResetExpires: process.env.JWT_PASSWORD_RESET_EXPIRES || "1h",
  },
};

/**
 * Whether self-registration leaves an account unusable until its email is verified.
 *
 * Read through here rather than from `process.env` so there is one answer, and so the
 * reason it defaults to false lives next to the flag: `/auth/login` refuses an unverified
 * account, and this install has no mail provider configured.
 */
export const SELF_REGISTRATION_REQUIRES_EMAIL_VERIFICATION = env.REQUIRE_EMAIL_VERIFICATION;

export default config;
