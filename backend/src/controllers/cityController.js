import * as cityService from '../services/cityService.js';

export async function getCities(req, res) {
  try {
    const cities = await cityService.getAllCities();
    return res.json(cities);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}

export async function addCity(req, res) {
  try {
    const { name } = req.body;
    if (!name || !String(name).trim()) {
      return res.status(400).json({ error: 'City name is required' });
    }
    const city = await cityService.addCity(name);
    return res.status(201).json(city);
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
}
