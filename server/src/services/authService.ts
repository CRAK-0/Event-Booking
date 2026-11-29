import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { query } from "../db.js";

if (!process.env.JWT_SECRET) {
  throw new Error("JWT_SECRET is required");
}
const JWT_SECRET = process.env.JWT_SECRET;
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN ?? "1h";

export const registerUser = async (data: any) => {
  const passwordHash = await bcrypt.hash(data.password, 10);
  const result = await query(
    "INSERT INTO users (full_name, email, password_hash) VALUES ($1, $2, $3) RETURNING id, full_name, email, role, created_at",
    [data.full_name, data.email, passwordHash],
  );
  return result[0];
};

export const loginUser = async (data: any) => {
  const result = await query(
    "SELECT password_hash,id, role,email,created_at FROM users WHERE email = $1",
    [data.email],
  );
  if (!result[0]) return null;
  const user = result[0];
  const compare = await bcrypt.compare(data.password, user.password_hash);
  if (!compare) return null;
  const token = jwt.sign({ userId: user.id, role: user.role }, JWT_SECRET, {
    expiresIn: JWT_EXPIRES_IN,
  });
  return {
    user: {
      id: user.id,
      email: user.email,
      role: user.role,
      created_at: user.created_at,
    },
    token,
  };
};
