import pool from "../config/db.js";

const SORT_COLUMNS = { id: "id", year: "release_year", title: "title" };
const PATCH_COLUMNS = { title: "title", director: "director", year: "release_year" };

const MOVIE_COLUMNS = "id, title, director, release_year AS year";

export async function findAll({ director, year, sortBy } = {}) {
  const conditions = [];
  const values = [];

  if (director !== undefined) {
    values.push(director);
    conditions.push(`LOWER(director) = LOWER($${values.length})`);
  }

  if (year !== undefined) {
    values.push(year);
    conditions.push(`release_year = $${values.length}`);
  }

  const orderBy = SORT_COLUMNS[sortBy] || "id";

  let sql = `SELECT ${MOVIE_COLUMNS} FROM movies`;
  if (conditions.length > 0) {
    sql += ` WHERE ${conditions.join(" AND ")}`;
  }
  sql += ` ORDER BY ${orderBy}`;

  const result = await pool.query(sql, values);
  return result.rows;
}

export async function findById(id) {
  const result = await pool.query(
    `SELECT ${MOVIE_COLUMNS} FROM movies WHERE id = $1`,
    [id]
  );
  return result.rows[0] || null;
}

export async function create(movie) {
  const result = await pool.query(
    `INSERT INTO movies (title, director, release_year)
     VALUES ($1, $2, $3)
     RETURNING ${MOVIE_COLUMNS}`,
    [movie.title, movie.director, movie.year]
  );
  return result.rows[0];
}

export async function replace(id, movie) {
  const result = await pool.query(
    `UPDATE movies
     SET title = $1, director = $2, release_year = $3
     WHERE id = $4
     RETURNING ${MOVIE_COLUMNS}`,
    [movie.title, movie.director, movie.year, id]
  );
  return result.rows[0] || null;
}

export async function update(id, updates) {
  const fields = Object.keys(PATCH_COLUMNS).filter((key) => updates[key] !== undefined);
  if (fields.length === 0) return null;

  const setClauses = [];
  const values = [];
  for (const key of fields) {
    values.push(updates[key]);
    setClauses.push(`${PATCH_COLUMNS[key]} = $${values.length}`);
  }
  values.push(id);

  const result = await pool.query(
    `UPDATE movies
     SET ${setClauses.join(", ")}
     WHERE id = $${values.length}
     RETURNING ${MOVIE_COLUMNS}`,
    values
  );
  return result.rows[0] || null;
}

export async function databaseTime() {
  const result = await pool.query("SELECT NOW() AS database_time");
  return result.rows[0].database_time;
}

export async function remove(id) {
  const result = await pool.query(
    "DELETE FROM movies WHERE id = $1 RETURNING id",
    [id]
  );
  return result.rows.length > 0;
}
