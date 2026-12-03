import pool from "../config/db.js";

const USER_COLUMNS = "id, email, password_hash, role, created_at";

export async function findByEmail(email) {
  const result = await pool.query(
    `SELECT ${USER_COLUMNS} FROM users WHERE email = $1`,
    [email]
  );
  return result.rows[0] || null;
}

export async function findById(id) {
  const result = await pool.query(
    `SELECT ${USER_COLUMNS} FROM users WHERE id = $1`,
    [id]
  );
  return result.rows[0] || null;
}

export async function create({ email, passwordHash }) {
  const result = await pool.query(
    `INSERT INTO users (email, password_hash)
     VALUES ($1, $2)
     RETURNING id, email, role, created_at`,
    [email, passwordHash]
  );
  return result.rows[0];
}
