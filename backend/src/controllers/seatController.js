import * as seatService from '../services/seatManagementService.js';

export async function getSeatsByShow(req, res) {
  try {
    const showId = req.params.showId?.trim();
    const seats = await seatService.getSeatsByShowId(showId);
    return res.json(seats);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}

export async function lockSeats(req, res) {
  try {
    const { seatIds } = req.body;
    const lockOwnerId = req.body.lockOwnerId || req.body.sessionId || req.user?.id;
    if (!lockOwnerId) {
      return res.status(400).json({ error: 'lockOwnerId or sessionId required' });
    }
    const result = await seatService.lockSeats(seatIds, lockOwnerId);
    return res.json(result);
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
}

export async function createSeats(req, res) {
  try {
    const showId = req.params.showId?.trim();
    if (!showId) return res.status(400).json({ error: 'Show ID is required' });
    const layout = req.body;
    const result = await seatService.createSeatsForShow(showId, layout);
    return res.status(201).json(result);
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
}
