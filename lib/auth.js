
import { SignJWT, jwtVerify } from "jose";

const secret = process.env.JWT_SECRET;

if (!secret) {
  throw new Error("JWT_SECRET در فایل env.local تعریف نشده است.");
}

const key = new TextEncoder().encode(secret);

export async function createToken(user) {
  return new SignJWT({
    userId: user._id.toString(),
    role: user.role,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(key);
}

export async function verifyToken(token) {
  const { payload } = await jwtVerify(token, key);
  return payload;
}
