import * as authService from '../services/authService.js';

export async function signup(req, res) {
  try {
    const { email, password, full_name, role } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }
    const user = await authService.signUp(email, password, full_name, role);
    return res.status(201).json({ user: user.user });
  } catch (err) {
    return res.status(400).json({ error: err.message || 'Signup failed' });
  }
}

export async function login(req, res) {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }
    const data = await authService.signIn(email, password);
    return res.json({ token: data.token, user: data.user });
  } catch (err) {
    return res.status(401).json({ error: err.message || 'Invalid credentials' });
  }
}

export async function me(req, res) {
  try {
    const profile = await authService.getProfile(req.user.id);
    if (!profile) return res.status(404).json({ error: 'User not found' });
    return res.json({ user: { id: profile.id, email: profile.email }, profile });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}
