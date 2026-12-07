import "dotenv/config";

export const env = {
  WEB_PERMISSION: process.env.WEB_PERMISSION,
  PORT: Number(process.env.PORT) || 8080,

  DATABASE_URL: process.env.DATABASE_URL ?? "",

  JWT_SECRET: process.env.JWT_SECRET ?? "",
  JWT_ACCESS_TOKEN_TTL: process.env.JWT_ACCESS_TOKEN_TTL,
  JWT_REFRESH_TOKEN_TTL: process.env.JWT_REFRESH_TOKEN_TTL,

  CLOUDINARY_CLOUD_NAME: process.env.CLOUDINARY_CLOUD_NAME ?? "",
  CLOUDINARY_API_KEY: process.env.CLOUDINARY_API_KEY ?? "",
  CLOUDINARY_API_SECRET: process.env.CLOUDINARY_API_SECRET ?? "",

  CORS_ORIGINS: (process.env.CORS_ORIGINS ?? "http://localhost:3000")
    .split(",")
    .map((origin) => origin.trim()),

  MIDTRANS_IS_PRODUCTION: process.env.MIDTRANS_IS_PRODUCTION === "true",
  MIDTRANS_SERVER_KEY: process.env.MIDTRANS_SERVER_KEY ?? "",
  MIDTRANS_CLIENT_KEY: process.env.MIDTRANS_CLIENT_KEY ?? "",
  MIDTRANS_SIGNATURE_SECRET_KEY:
    process.env.MIDTRANS_SIGNATURE_SECRET_KEY ??
    process.env.MIDTRANS_SERVER_KEY ??
    "",
  MIDTRANS_PREVIOUS_SIGNATURE_SECRET_KEY:
    process.env.MIDTRANS_PREVIOUS_SIGNATURE_SECRET_KEY ?? "",
};