import * as showService from '../services/showService.js';

export async function getAllShows(req, res) {
  try {
    const shows = await showService.getAllShows();
    return res.json(shows);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}

export async function getShowsByMovie(req, res) {
  try {
    const { movieId } = req.params;
    const shows = await showService.getShowsByMovieId(movieId);
    return res.json(shows);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}

export async function createShow(req, res) {
  try {
    const show = await showService.createShow(req.body);
    return res.status(201).json(show);
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
}

export async function cancelShow(req, res) {
  try {
    const { showId } = req.params;
    await showService.cancelShow(showId);
    return res.json({ success: true });
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
}
