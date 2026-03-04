import pool from '../config/database.js';

export async function getAllShows() {
  const { rows } = await pool.query(
    `SELECT s.id, s.show_date, s.show_time, s.screen_number, s.price, s.total_seats,
            m.title as movie_title, t.name as theater_name
     FROM shows s
     JOIN movies m ON m.id = s.movie_id
     JOIN theaters t ON t.id = s.theater_id
     ORDER BY s.show_date DESC, s.show_time DESC`
  );
  return rows;
}

export async function getShowsByMovieId(movieId) {
  const { rows } = await pool.query(
    `SELECT s.*, t.name as theater_name, t.location as theater_location, t.city
     FROM shows s
     JOIN theaters t ON t.id = s.theater_id
     WHERE s.movie_id = $1
     ORDER BY s.show_date, s.show_time`,
    [movieId]
  );
  return rows;
}

export async function createShow(show) {
  const { movie_id, theater_id, screen_number, show_date, show_time, price, total_seats } = show;
  const { rows } = await pool.query(
    `INSERT INTO shows (movie_id, theater_id, screen_number, show_date, show_time, price, total_seats)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     RETURNING *`,
    [movie_id, theater_id, screen_number || 1, show_date, show_time, price, total_seats || 50]
  );
  return rows[0];
}

export async function getShowById(id) {
  const { rows } = await pool.query(
    `SELECT s.*, t.name as theater_name, t.location, t.city
     FROM shows s JOIN theaters t ON t.id = s.theater_id WHERE s.id = $1`,
    [id]
  );
  return rows[0];
}

export async function cancelShow(showId) {
  await pool.query('DELETE FROM shows WHERE id = $1', [showId]);
  return { success: true };
}
