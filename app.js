require("dotenv").config();

const express = require("express");
const morgan = require("morgan");
const pool = require("./config/db");
const movieRouter = require("./routes/movies");
const notFoundHandler = require("./middleware/notFoundHandler");
const errorHandler = require("./middleware/errorHandler");

const app = express();
const PORT = process.env.PORT || 3000;

// Parse JSON request bodies before the routes
app.use(express.json());

// Morgan logs every request in a compact "dev" format
app.use(morgan("dev"));

// GET /health/database — verifies the Postgres connection
app.get("/health/database", async (req, res, next) => {
  try {
    const result = await pool.query("SELECT NOW() AS database_time");
    res.status(200).json({ status: "ok", databaseTime: result.rows[0].database_time });
  } catch (error) {
    next(error);
  }
});

app.use("/movies", movieRouter);

app.use(notFoundHandler);
app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`Movie API running on http://localhost:${PORT}`);
});
