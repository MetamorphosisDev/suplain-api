
import { pool } from "../config/db.js";
import { hashPassword, comparePassword } from "../utils/password.js";
import { generateAccessToken, verifyAccessToken } from "../utils/jwt.js";
import type { RegisterInput, LoginInput } from "../validations/auth.validation.js";

export async function registerUser(data: RegisterInput) {
  const { username, email, password, gender, phone_number } = data;

  const check = await pool.query(
    "SELECT id FROM users WHERE email = $1 OR username = $2",
    [email, username]
  );

  if (check.rows.length) {
    throw new Error("Email atau username sudah digunakan");
  }

  const passwordHash = await hashPassword(password);

  const result = await pool.query(
    `INSERT INTO users (username, email, password_hash, gender, phone_number)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING id, username, email, role`,
    [username, email, passwordHash, gender, phone_number ?? null]
  );

  const user = result.rows[0];

  const token = generateAccessToken({
    userId: user.id,
    role: user.role,
  });

  return { user, token };
}

export async function loginUser(data: LoginInput) {
  const { email, password } = data;

  const result = await pool.query(
    "SELECT * FROM users WHERE email = $1",
    [email]
  );

  const user = result.rows[0];

  if (!user || !user.is_active) {
    throw new Error("Email atau password salah");
  }

  const valid = await comparePassword(password, user.password_hash);

  if (!valid) {
    throw new Error("Email atau password salah");
  }

  const token = generateAccessToken({
    userId: user.id,
    role: user.role,
  });

  return {
    user: {
      id: user.id,
      username: user.username,
      email: user.email,
      role: user.role,
    },
    token,
  };
}

export function verifyToken(token: string) {
  return verifyAccessToken(token);
}
