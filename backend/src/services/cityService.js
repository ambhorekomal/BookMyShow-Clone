import pool from '../config/database.js';

export async function getAllCities() {
  const { rows } = await pool.query('SELECT * FROM cities ORDER BY name');
  return rows;
}

export async function addCity(name) {
  const { rows } = await pool.query(
    'INSERT INTO cities (name) VALUES ($1) RETURNING *',
    [name.trim()]
  );
  return rows[0];
}
