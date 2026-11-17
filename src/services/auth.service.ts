import { pool } from "../config/db.js";
import { hashPassword, comparePassword } from "../utils/password.js";
import { generateAccessToken, verifyAccessToken } from "../utils/jwt.js";
import type { RegisterInput, LoginInput } from "../validations/auth.validation.js";

export async function registerUser(data: RegisterInput) {
  const { name, email, password, phone_number, role } = data;

  const check = await pool.query(
    "SELECT id FROM users WHERE email = $1",
    [email]
  );

  if (check.rows.length > 0) {
    throw new Error("Email sudah digunakan");
  }

  const passwordHash = await hashPassword(password);

  const result = await pool.query(
    `INSERT INTO users (name, email, password_hash, phone, role)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING id, name, email, phone, role`,
    [name, email, passwordHash, phone_number ?? null, role]
  );

  const user = result.rows[0];

  const token = generateAccessToken({
    userId: user.id,
    email: user.email,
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
    email: user.email,
    role: user.role,
  });

  return {
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      role: user.role,
    },
    token,
  };
}

export function verifyToken(token: string) {
  return verifyAccessToken(token);
}
