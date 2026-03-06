// TODO: Students must implement authentication and role-based access control here.
import jwt from "jsonwebtoken";

const SECRET = process.env.JWT_SECRET || "exam-secret";

export function verifyAuth(req) {
  const authHeader = req.headers.get("authorization");

  if (!authHeader) {
    throw new Error("401");
  }

  const token = authHeader.split(" ")[1];

  if (!token) {
    throw new Error("401");
  }

  try {
    const decoded = jwt.verify(token, SECRET);
    return decoded;
  } catch (err) {
    throw new Error("401");
  }
}

export function requireAdmin(user) {
  if (user.role !== "ADMIN") {
    throw new Error("403");
  }
}