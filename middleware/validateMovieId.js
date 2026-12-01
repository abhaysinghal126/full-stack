function validateMovieId(req, res, next) {
  const raw = req.params.id;
  const id = /^\d+$/.test(raw) ? Number(raw) : NaN;

  if (!Number.isSafeInteger(id) || id <= 0) {
    return res.status(400).json({
      error: { code: "INVALID_ID", message: "id must be a positive integer" }
    });
  }

  res.locals.movieId = id;
  next();
}

module.exports = validateMovieId;
