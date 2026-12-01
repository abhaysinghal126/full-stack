const movieModel = require("../models/movieModel");

// Validation rules (temporary — replaced by Joi in the next step)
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

async function getMovies(req, res, next) {
  try {
    const { director, year, sortBy } = req.query;
    const filters = {};

    if (director !== undefined) filters.director = director;

    if (year !== undefined) {
      const yearNumber = Number(year);
      if (year.trim() === "" || !Number.isInteger(yearNumber)) {
        return res.status(400).json({
          error: { code: "INVALID_QUERY", message: "year must be a valid integer" }
        });
      }
      filters.year = yearNumber;
    }

    if (sortBy !== undefined) {
      if (!["id", "year", "title"].includes(sortBy)) {
        return res.status(400).json({
          error: { code: "INVALID_QUERY", message: "sortBy must be 'id', 'year' or 'title'" }
        });
      }
      filters.sortBy = sortBy;
    }

    const movies = await movieModel.findAll(filters);
    res.status(200).json(movies);
  } catch (error) {
    next(error);
  }
}

async function getMovieById(req, res, next) {
  try {
    const movie = await movieModel.findById(res.locals.movieId);
    if (!movie) return movieNotFound(res);
    res.status(200).json(movie);
  } catch (error) {
    next(error);
  }
}

async function addMovie(req, res, next) {
  const errors = validateMovie(req.body || {}, false);
  if (errors.length > 0) return validationError(res, errors);

  try {
    const movie = await movieModel.create(req.body);
    res.status(201).location(`/movies/${movie.id}`).json(movie);
  } catch (error) {
    next(error);
  }
}

async function replaceMovie(req, res, next) {
  const errors = validateMovie(req.body || {}, false);
  if (errors.length > 0) return validationError(res, errors);

  try {
    const movie = await movieModel.replace(res.locals.movieId, req.body);
    if (!movie) return movieNotFound(res);
    res.status(200).json(movie);
  } catch (error) {
    next(error);
  }
}

async function updateMovie(req, res, next) {
  const body = req.body || {};
  const fields = ["title", "director", "year"].filter((key) => body[key] !== undefined);
  if (fields.length === 0) {
    return validationError(res, ["at least one of title, director or year is required"]);
  }

  const errors = validateMovie(body, true);
  if (errors.length > 0) return validationError(res, errors);

  try {
    const movie = await movieModel.update(res.locals.movieId, body);
    if (!movie) return movieNotFound(res);
    res.status(200).json(movie);
  } catch (error) {
    next(error);
  }
}

async function deleteMovie(req, res, next) {
  try {
    const deleted = await movieModel.remove(res.locals.movieId);
    if (!deleted) return movieNotFound(res);
    res.status(204).end();
  } catch (error) {
    next(error);
  }
}

module.exports = { getMovies, getMovieById, addMovie, replaceMovie, updateMovie, deleteMovie };
