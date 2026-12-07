import express, { type Request, type Response } from "express";
import { env } from "./config/env.js";
import router from "./routes/_index.routes.js";
import { notFoundMiddleware } from "./middleware/settings/not-found.middleware.js";
import { errorMiddleware } from "./middleware/settings/error.middleware.js";
import cors from "cors";

const PORT = env.PORT ?? 8080;
const app = express();

app.use(cors({
  origin: env.WEB_PERMISSION,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
}));

app.use(express.json());

app.get("/", (_req: Request, res: Response) => {
  res.send("Pilah API is running!");
});

app.use("/api", router);

app.use(notFoundMiddleware);
app.use(errorMiddleware);

app.listen(PORT, () => {
  console.log(`Running on: http://localhost:${PORT}`);
});