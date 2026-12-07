import crypto from "crypto";
import connectToDB from "@/lib/db";
import User from "@/models/user";
import { sendLoginAlertEmail } from "@/lib/email-service";

const RECOVERY_TOKEN_LIFETIME_MS = 60 * 60 * 1000;

interface LoginAlertDetails {
  userId: string;
  email: string;
  name: string;
  baseUrl: string;
}

export async function notifySuccessfulLogin({
  userId,
  email,
  name,
  baseUrl,
}: LoginAlertDetails): Promise<number> {
  const recoveryToken = crypto.randomBytes(32).toString("hex");
  const recoveryTokenHash = crypto.createHash("sha256").update(recoveryToken).digest("hex");
  const expiresAt = new Date(Date.now() + RECOVERY_TOKEN_LIFETIME_MS);
  await connectToDB();
  const user = await User.findByIdAndUpdate(
    userId,
    {
      $push: {
        loginRecoveryTokens: {
          $each: [{ tokenHash: recoveryTokenHash, expiresAt }],
          $slice: -20,
        },
      },
    },
    { new: true },
  )
    .select("tokenVersion")
    .lean();

  if (!user) {
    throw new Error("Cannot issue a login recovery link for a missing user.");
  }
  const tokenVersion = Number.isInteger(user.tokenVersion) ? user.tokenVersion : 0;

  try {
    const recoveryUrl = new URL("/auth/secure-account", baseUrl);
    recoveryUrl.searchParams.set("token", recoveryToken);
    const firstName = name.trim().split(/\s+/)[0] || "there";
    const sentAt = new Date().toISOString().replace("T", " ").replace(/\.\d{3}Z$/, "");
    await sendLoginAlertEmail(email, firstName, sentAt, recoveryUrl.toString());
  } catch (error) {
    console.error("Could not send the successful-login alert:", error);
  }

  return tokenVersion;
}
