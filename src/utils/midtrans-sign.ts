import crypto from "node:crypto";
import { env } from "../config/env.js";

interface SignaturePayload {
  order_id: string;
  status_code: string;
  gross_amount: string;
  signature_key: string;
}

const matchesSignature = (
  payload: SignaturePayload,
  secret: string
): boolean => {
  if (!secret || !/^[a-f0-9]{128}$/i.test(payload.signature_key)) {
    return false;
  }

  const expected = crypto
    .createHash("sha512")
    .update(
      payload.order_id +
        payload.status_code +
        payload.gross_amount +
        secret,
      "utf8"
    )
    .digest();

  const received = Buffer.from(payload.signature_key, "hex");
  return (
    received.length === expected.length &&
    crypto.timingSafeEqual(received, expected)
  );
};

/**
 * Midtrans notification signature:
 * SHA512(order_id + status_code + gross_amount + SignatureSecretKey).
 *
 * The previous key is accepted only as a temporary rotation bridge. Remove
 * MIDTRANS_PREVIOUS_SIGNATURE_SECRET_KEY after old notification retries stop.
 */
export const verifyMidtransSignature = (
  payload: SignaturePayload
): boolean => {
  const secrets = [
    env.MIDTRANS_SIGNATURE_SECRET_KEY,
    env.MIDTRANS_PREVIOUS_SIGNATURE_SECRET_KEY,
  ].filter((secret): secret is string => secret.length > 0);

  return secrets.some((secret) => matchesSignature(payload, secret));
};
