import "dotenv/config";

import express from "express";
import morgan from "morgan";
import movieRouter from "./routes/movies.js";
import authRouter from "./routes/auth.js";
import * as movieModel from "./models/movieModel.js";
import notFoundHandler from "./middleware/notFoundHandler.js";
import errorHandler from "./middleware/errorHandler.js";

const app = express();
const PORT = process.env.PORT || 3000;

// Parse JSON request bodies before the routes
app.use(express.json());

// Morgan logs every request in a compact "dev" format
app.use(morgan("dev"));

// GET /health/database — verifies the Postgres connection
app.get("/health/database", async (req, res, next) => {
  try {
    const databaseTime = await movieModel.databaseTime();
    res.status(200).json({ status: "ok", databaseTime });
  } catch (error) {
    next(error);
  }
});

app.use("/auth", authRouter);
app.use("/movies", movieRouter);

app.use(notFoundHandler);
app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`Movie API running on http://localhost:${PORT}`);
});
