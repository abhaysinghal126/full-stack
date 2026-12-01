import * as movieModel from "../models/movieModel.js";

function movieNotFound(res) {
  return res.status(404).json({
    error: { code: "MOVIE_NOT_FOUND", message: "Movie not found" },
  });
}

export async function getMovies(req, res) {
  const { director, year, sortBy } = req.query;
  const filters = {};

  if (director !== undefined) filters.director = director;

  if (year !== undefined) {
    const yearNumber = Number(year);
    if (year.trim() === "" || !Number.isInteger(yearNumber)) {
      return res.status(400).json({
        error: { code: "INVALID_QUERY", message: "year must be a valid integer" },
      });
    }
    filters.year = yearNumber;
  }

  if (sortBy !== undefined) {
    if (!["id", "year", "title"].includes(sortBy)) {
      return res.status(400).json({
        error: { code: "INVALID_QUERY", message: "sortBy must be 'id', 'year' or 'title'" },
      });
    }
    filters.sortBy = sortBy;
  }

  const movies = await movieModel.findAll(filters);
  res.status(200).json(movies);
}

export async function getMovieById(req, res) {
  const movie = await movieModel.findById(res.locals.movieId);
  if (!movie) return movieNotFound(res);
  res.status(200).json(movie);
}

export async function addMovie(req, res) {
  const movie = await movieModel.create(req.body);
  res.status(201).location(`/movies/${movie.id}`).json(movie);
}

export async function replaceMovie(req, res) {
  const movie = await movieModel.replace(res.locals.movieId, req.body);
  if (!movie) return movieNotFound(res);
  res.status(200).json(movie);
}

export async function updateMovie(req, res) {
  const movie = await movieModel.update(res.locals.movieId, req.body);
  if (!movie) return movieNotFound(res);
  res.status(200).json(movie);
}

export async function deleteMovie(req, res) {
  const deleted = await movieModel.remove(res.locals.movieId);
  if (!deleted) return movieNotFound(res);
  res.status(204).end();
}
