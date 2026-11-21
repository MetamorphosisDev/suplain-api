import crypto from "node:crypto";
import { env } from "../config/env.js";

interface SignaturePayload {
  order_id: string;
  status_code: string;
  gross_amount: string;
  signature_key: string;
}

export const verifyMidtransSignature = (
  payload: SignaturePayload
): boolean => {
  const signature = crypto
    .createHash("sha512")
    .update(
      payload.order_id +
      payload.status_code +
      payload.gross_amount +
      env.MIDTRANS_SERVER_KEY
    )
    .digest("hex");

  const receivedSignature = Buffer.from(
    payload.signature_key,
    "hex"
  );

  const expectedSignature = Buffer.from(signature, "hex");

  if (receivedSignature.length !== expectedSignature.length) {
    return false;
  }

  return crypto.timingSafeEqual(
    receivedSignature,
    expectedSignature
  );
};