
import midtransClient from "midtrans-client";
import { env } from "./env.js";

export const snap = new midtransClient.Snap({
  isProduction: env.MIDTRANS_IS_PRODUCTION,
  serverKey: env.MIDTRANS_SERVER_KEY,
  clientKey: env.MIDTRANS_CLIENT_KEY,
});

interface MidtransTransactionApi {
  status(orderId: string): Promise<Record<string, unknown>>;

  notification(
    notification: Record<string, unknown>
  ): Promise<Record<string, unknown>>;

  refund(
    transactionId: string,
    parameters: Record<string, unknown>
  ): Promise<Record<string, unknown>>;
}

export const midtransTransaction = (
  snap as unknown as { transaction: MidtransTransactionApi }
).transaction;
