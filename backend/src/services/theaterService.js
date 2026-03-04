import pool from '../config/database.js';

export async function getAllTheaters() {
  const { rows } = await pool.query('SELECT * FROM theaters ORDER BY name');
  return rows;
}

export async function createTheater(theater) {
  const { name, location, city, total_screens } = theater;
  const { rows } = await pool.query(
    `INSERT INTO theaters (name, location, city, total_screens)
     VALUES ($1, $2, $3, $4)
     RETURNING *`,
    [name, location, city, total_screens || 1]
  );
  return rows[0];
}
