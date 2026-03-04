import pool from '../config/database.js';

export async function getAllMovies() {
  const { rows } = await pool.query(
    'SELECT * FROM movies ORDER BY created_at DESC'
  );
  return rows;
}

export async function addMovie(movie) {
  const { title, description, duration_minutes, poster_url, genre, rating, language } = movie;
  const { rows } = await pool.query(
    `INSERT INTO movies (title, description, duration_minutes, poster_url, genre, rating, language)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     RETURNING *`,
    [title, description, duration_minutes, poster_url || '', genre, rating, language]
  );
  return rows[0];
}

export async function getMovieById(id) {
  const { rows } = await pool.query('SELECT * FROM movies WHERE id = $1', [id]);
  return rows[0];
}
