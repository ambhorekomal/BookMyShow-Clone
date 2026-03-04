import * as theaterService from '../services/theaterService.js';

export async function getTheaters(req, res) {
  try {
    const theaters = await theaterService.getAllTheaters();
    return res.json(theaters);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}

export async function createTheater(req, res) {
  try {
    const theater = await theaterService.createTheater(req.body);
    return res.status(201).json(theater);
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
}
