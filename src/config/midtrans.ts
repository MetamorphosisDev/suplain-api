
import midtransClient from "midtrans-client";
import { env } from "./env.js";

export const snap = new midtransClient.Snap({
  isProduction: env.MIDTRANS_IS_PRODUCTION,
  serverKey: env.MIDTRANS_SERVER_KEY,
  clientKey: env.MIDTRANS_CLIENT_KEY,
});

// The official midtrans-client runtime exposes transaction.status() and
// transaction.notification() on Snap, but @types/midtrans-client 1.4.0
// omits the `transaction` member from its Snap declaration. Keep the SDK
// boundary structurally typed instead of leaking `any` into payment services.
interface MidtransTransactionApi {
  status(orderId: string): Promise<Record<string, unknown>>;
  notification(
    notification: Record<string, unknown>
  ): Promise<Record<string, unknown>>;
}

export const midtransTransaction = (
  snap as unknown as { transaction: MidtransTransactionApi }
).transaction;
