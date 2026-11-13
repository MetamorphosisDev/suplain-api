import express, { type Request, type Response } from "express";
import router from "./routes/_index.routes.js";

const PORT = 8080;
const app = express();

app.use(express.json());

app.get("/", (_req: Request, res: Response) => {
  res.send("Pilah API is running!");
});

app.use("/api", router)

app.listen(PORT, () => {
  console.log(`Running on: http://localhost:${PORT}`);
});