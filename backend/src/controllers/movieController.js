import * as movieService from '../services/movieService.js';

export async function getMovies(req, res) {
  try {
    const movies = await movieService.getAllMovies();
    return res.json(movies);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}

export async function addMovie(req, res) {
  try {
    const movie = await movieService.addMovie(req.body);
    return res.status(201).json(movie);
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
}
