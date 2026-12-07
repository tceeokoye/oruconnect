import jwt from "jsonwebtoken";
import { isSessionTokenActive } from "@/lib/auth-middleware";

export async function extractUserId(request: any): Promise<string | null> {
  if (!request || typeof request !== "object") return null;

  const cookieToken =
    request.cookies?.get?.("auth_token")?.value ||
    request.cookies?.get?.("auth")?.value;
  const authHeader = request.headers?.get?.("authorization");
  const token =
    cookieToken ||
    (authHeader?.startsWith("Bearer ") ? authHeader.substring(7) : "");

  if (!token) return null;

  let payload: jwt.JwtPayload;
  try {
    const verified = jwt.verify(token, process.env.JWT_SECRET || "secret");
    if (typeof verified === "string") return null;
    payload = verified;
  } catch {
    return null;
  }

  const userId = payload.userId || payload.sub;
  if (typeof userId !== "string") return null;

  const tokenVersion =
    payload.tokenVersion === undefined
      ? undefined
      : typeof payload.tokenVersion === "number"
        ? payload.tokenVersion
        : -1;

  return (await isSessionTokenActive(userId, tokenVersion)) ? userId : null;
}
