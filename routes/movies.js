const express = require("express");
const {
  getMovies,
  getMovieById,
  addMovie,
  replaceMovie,
  updateMovie,
  deleteMovie,
} = require("../controllers/movieController");
const validateMovieId = require("../middleware/validateMovieId");

const router = express.Router();

router.get("/", getMovies);
router.get("/:id", validateMovieId, getMovieById);
router.post("/", addMovie);
router.put("/:id", validateMovieId, replaceMovie);
router.patch("/:id", validateMovieId, updateMovie);
router.delete("/:id", validateMovieId, deleteMovie);

module.exports = router;
