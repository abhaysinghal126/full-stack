const express = require("express");
const morgan = require("morgan");

const app = express();
const PORT = 3000;

// Parse JSON request bodies before the routes
app.use(express.json());

// Simple logger used only while demonstrating middleware (disabled in final version)
// function simpleLogger(req, res, next) {
//   console.log(req.method, req.originalUrl);
//   next();
// }
// app.use(simpleLogger);

// Morgan logs every request in a compact "dev" format
app.use(morgan("dev"));

let movies = [
  { id: 1, title: "Inception", year: 2010, genre: "Sci-Fi" },
  { id: 2, title: "The Matrix", year: 1999, genre: "Sci-Fi" },
  { id: 3, title: "Parasite", year: 2019, genre: "Thriller" }
];

// Validation rules from the assignment
function validateMovie(body, partial = false) {
  const errors = [];
  const maximumYear = new Date().getFullYear() + 5;

  if (!partial && body.title === undefined) errors.push("title is required");
  if (body.title !== undefined && (typeof body.title !== "string" || body.title.trim().length === 0)) {
    errors.push("title must be a non-empty string");
  }

  if (!partial && body.year === undefined) errors.push("year is required");
  if (body.year !== undefined && (!Number.isInteger(body.year) || body.year < 1888 || body.year > maximumYear)) {
    errors.push("year must be a valid integer");
  }

  if (!partial && body.genre === undefined) errors.push("genre is required");
  if (body.genre !== undefined && (typeof body.genre !== "string" || body.genre.trim().length === 0)) {
    errors.push("genre must be a non-empty string");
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

// GET /movies with optional genre, minYear and sort query params
app.get("/movies", (req, res) => {
  const { genre, minYear, sort } = req.query;

  // Always work on a copy so the original array order is never changed
  let result = [...movies];

  if (genre !== undefined) {
    result = result.filter((m) => m.genre.toLowerCase() === genre.toLowerCase());
  }

  if (minYear !== undefined) {
    if (minYear.trim() === "") {
      return res.status(400).json({
        error: { code: "INVALID_QUERY", message: "minYear must be a valid integer" }
      });
    }
    const year = Number(minYear);
    if (!Number.isInteger(year)) {
      return res.status(400).json({
        error: { code: "INVALID_QUERY", message: "minYear must be a valid integer" }
      });
    }
    result = result.filter((m) => m.year >= year);
  }

  if (sort !== undefined) {
    if (sort === "year") {
      result.sort((a, b) => a.year - b.year);
    } else if (sort === "title") {
      result.sort((a, b) => a.title.localeCompare(b.title));
    } else {
      return res.status(400).json({
        error: { code: "INVALID_QUERY", message: "sort must be 'year' or 'title'" }
      });
    }
  }

  res.status(200).json(result);
});

// GET /movies/:id
app.get("/movies/:id", (req, res) => {
  const id = parseInt(req.params.id, 10);
  const movie = movies.find((m) => m.id === id);

  if (!movie) {
    return movieNotFound(res);
  }

  res.status(200).json(movie);
});

// POST /movies
app.post("/movies", (req, res) => {
  const body = req.body || {};
  const errors = validateMovie(body, false);

  if (errors.length > 0) {
    return validationError(res, errors);
  }

  const newId = movies.length > 0 ? Math.max(...movies.map((m) => m.id)) + 1 : 1;
  const newMovie = { id: newId, title: body.title, year: body.year, genre: body.genre };
  movies.push(newMovie);

  res.status(201).json(newMovie);
});

// PUT /movies/:id (full replacement, keeps the id)
app.put("/movies/:id", (req, res) => {
  const id = parseInt(req.params.id, 10);
  const index = movies.findIndex((m) => m.id === id);

  if (index === -1) {
    return movieNotFound(res);
  }

  const body = req.body || {};
  const errors = validateMovie(body, false);

  if (errors.length > 0) {
    return validationError(res, errors);
  }

  movies[index] = { id, title: body.title, year: body.year, genre: body.genre };
  res.status(200).json(movies[index]);
});

// PATCH /movies/:id (partial update, only provided properties)
app.patch("/movies/:id", (req, res) => {
  const id = parseInt(req.params.id, 10);
  const index = movies.findIndex((m) => m.id === id);

  if (index === -1) {
    return movieNotFound(res);
  }

  const body = req.body || {};
  const errors = validateMovie(body, true);

  if (errors.length > 0) {
    return validationError(res, errors);
  }

  if (body.title !== undefined) movies[index].title = body.title;
  if (body.year !== undefined) movies[index].year = body.year;
  if (body.genre !== undefined) movies[index].genre = body.genre;

  res.status(200).json(movies[index]);
});

// DELETE /movies/:id (204 with no body)
app.delete("/movies/:id", (req, res) => {
  const id = parseInt(req.params.id, 10);
  const index = movies.findIndex((m) => m.id === id);

  if (index === -1) {
    return movieNotFound(res);
  }

  movies.splice(index, 1);
  res.status(204).end();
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
