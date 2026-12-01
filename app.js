require("dotenv").config();

const express = require("express");
const morgan = require("morgan");
const pool = require("./db");

const app = express();
const PORT = process.env.PORT || 3000;

// Parse JSON request bodies before the routes
app.use(express.json());

// Morgan logs every request in a compact "dev" format
app.use(morgan("dev"));

// Validation rules from the assignment
function validateMovie(body, partial = false) {
  const errors = [];
  const maximumYear = new Date().getFullYear() + 5;

  if (!partial && body.title === undefined) errors.push("title is required");
  if (body.title !== undefined && (typeof body.title !== "string" || body.title.trim().length === 0)) {
    errors.push("title must be a non-empty string");
  }

  if (!partial && body.director === undefined) errors.push("director is required");
  if (body.director !== undefined && (typeof body.director !== "string" || body.director.trim().length === 0)) {
    errors.push("director must be a non-empty string");
  }

  if (!partial && body.year === undefined) errors.push("year is required");
  if (body.year !== undefined && (!Number.isInteger(body.year) || body.year < 1888 || body.year > maximumYear)) {
    errors.push("year must be a valid integer");
  }

  return errors;
}

// Consistent error helpers
function validationError(res, details) {
  return res.status(400).json({
    error: { code: "VALIDATION_ERROR", message: "Movie data is invalid", details }
  });
}

function movieNotFound(res) {
  return res.status(404).json({
    error: { code: "MOVIE_NOT_FOUND", message: "Movie not found" }
  });
}

function invalidId(res) {
  return res.status(400).json({
    error: { code: "INVALID_ID", message: "id must be a positive integer" }
  });
}

function parseId(req, res) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    invalidId(res);
    return null;
  }
  return id;
}

// GET /health/database — verifies the Postgres connection
app.get("/health/database", async (req, res, next) => {
  try {
    const result = await pool.query("SELECT NOW() AS database_time");
    res.status(200).json({ status: "ok", databaseTime: result.rows[0].database_time });
  } catch (error) {
    next(error);
  }
});

// GET /movies with optional director, year and sortBy query params
app.get("/movies", async (req, res, next) => {
  try {
    const { director, year, sortBy } = req.query;

    const conditions = [];
    const values = [];

    if (director !== undefined) {
      values.push(director);
      conditions.push(`LOWER(director) = LOWER($${values.length})`);
    }

    if (year !== undefined) {
      const yearNumber = Number(year);
      if (!Number.isInteger(yearNumber)) {
        return res.status(400).json({
          error: { code: "INVALID_QUERY", message: "year must be a valid integer" }
        });
      }
      values.push(yearNumber);
      conditions.push(`release_year = $${values.length}`);
    }

    const sortColumns = { id: "id", year: "release_year", title: "title" };
    const orderBy = sortBy === undefined ? "id" : sortColumns[sortBy];
    if (orderBy === undefined) {
      return res.status(400).json({
        error: { code: "INVALID_QUERY", message: "sortBy must be 'id', 'year' or 'title'" }
      });
    }

    let sql = "SELECT id, title, director, release_year AS year FROM movies";
    if (conditions.length > 0) {
      sql += ` WHERE ${conditions.join(" AND ")}`;
    }
    sql += ` ORDER BY ${orderBy}`;

    const result = await pool.query(sql, values);
    res.status(200).json(result.rows);
  } catch (error) {
    next(error);
  }
});

// GET /movies/:id
app.get("/movies/:id", async (req, res, next) => {
  const id = parseId(req, res);
  if (id === null) return;

  try {
    const result = await pool.query(
      "SELECT id, title, director, release_year AS year FROM movies WHERE id = $1",
      [id]
    );

    if (result.rows.length === 0) {
      return movieNotFound(res);
    }

    res.status(200).json(result.rows[0]);
  } catch (error) {
    next(error);
  }
});

// POST /movies
app.post("/movies", async (req, res, next) => {
  const body = req.body || {};
  const errors = validateMovie(body, false);

  if (errors.length > 0) {
    return validationError(res, errors);
  }

  try {
    const result = await pool.query(
      `INSERT INTO movies (title, director, release_year)
       VALUES ($1, $2, $3)
       RETURNING id, title, director, release_year AS year`,
      [body.title, body.director, body.year]
    );

    res.status(201).json(result.rows[0]);
  } catch (error) {
    next(error);
  }
});

// PUT /movies/:id (full replacement, keeps the id)
app.put("/movies/:id", async (req, res, next) => {
  const id = parseId(req, res);
  if (id === null) return;

  const body = req.body || {};
  const errors = validateMovie(body, false);

  if (errors.length > 0) {
    return validationError(res, errors);
  }

  try {
    const result = await pool.query(
      `UPDATE movies
       SET title = $1, director = $2, release_year = $3
       WHERE id = $4
       RETURNING id, title, director, release_year AS year`,
      [body.title, body.director, body.year, id]
    );

    if (result.rows.length === 0) {
      return movieNotFound(res);
    }

    res.status(200).json(result.rows[0]);
  } catch (error) {
    next(error);
  }
});

// PATCH /movies/:id (partial update, only provided properties)
app.patch("/movies/:id", async (req, res, next) => {
  const id = parseId(req, res);
  if (id === null) return;

  const body = req.body || {};
  const updatable = { title: "title", director: "director", year: "release_year" };

  const fields = Object.keys(updatable).filter((key) => body[key] !== undefined);
  if (fields.length === 0) {
    return validationError(res, ["at least one of title, director or year is required"]);
  }

  const errors = validateMovie(body, true);
  if (errors.length > 0) {
    return validationError(res, errors);
  }

  try {
    const setClauses = [];
    const values = [];
    for (const key of fields) {
      values.push(body[key]);
      setClauses.push(`${updatable[key]} = $${values.length}`);
    }
    values.push(id);

    const result = await pool.query(
      `UPDATE movies
       SET ${setClauses.join(", ")}
       WHERE id = $${values.length}
       RETURNING id, title, director, release_year AS year`,
      values
    );

    if (result.rows.length === 0) {
      return movieNotFound(res);
    }

    res.status(200).json(result.rows[0]);
  } catch (error) {
    next(error);
  }
});

// DELETE /movies/:id (204 with no body)
app.delete("/movies/:id", async (req, res, next) => {
  const id = parseId(req, res);
  if (id === null) return;

  try {
    const result = await pool.query(
      "DELETE FROM movies WHERE id = $1 RETURNING id",
      [id]
    );

    if (result.rows.length === 0) {
      return movieNotFound(res);
    }

    res.status(204).end();
  } catch (error) {
    next(error);
  }
});

// Unknown route handler (must come after all routes)
app.use((req, res) => {
  res.status(404).json({
    error: { code: "ROUTE_NOT_FOUND", message: "The requested route does not exist" }
  });
});

// Error handler (must be last)
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  console.error(err);

  // Malformed JSON body -> 400 instead of HTML error page
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({
      error: { code: "VALIDATION_ERROR", message: "Invalid JSON body", details: [err.message] }
    });
  }

  res.status(500).json({
    error: { code: "INTERNAL_SERVER_ERROR", message: "An unexpected server error occurred" }
  });
});

app.listen(PORT, () => {
  console.log(`Movie API running on http://localhost:${PORT}`);
});
