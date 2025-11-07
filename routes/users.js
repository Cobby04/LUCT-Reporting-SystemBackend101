const express = require('express');
const pool = require('../config/database');
const router = express.Router();

// Test route
router.get('/test', (req, res) => {
  res.json({ message: '✅ Users endpoint working!' });
});

// GET all users (without passwords for security)
router.get('/', async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT id, email, name, role, faculty, created_at FROM users ORDER BY name'
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET users by role
router.get('/role/:role', async (req, res) => {
  try {
    const { role } = req.params;
    const result = await pool.query(
      'SELECT id, email, name, role, faculty FROM users WHERE role = $1 ORDER BY name',
      [role]
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET user by ID
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query(
      'SELECT id, email, name, role, faculty, created_at FROM users WHERE id = $1',
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;