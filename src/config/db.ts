import pg from "pg";
import { readFileSync } from "node:fs";
import { env } from "./env.js";

const { Pool } = pg;

export const pool = new Pool({
  connectionString: env.DATABASE_URL,
  ssl: {
    ca: readFileSync("./certs/ca.pem", "utf8"),
    rejectUnauthorized: true,
  },
});