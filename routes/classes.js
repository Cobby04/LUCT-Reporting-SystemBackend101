const express = require('express');
const pool = require('../config/database');
const router = express.Router();

// Test route
router.get('/test', (req, res) => {
  res.json({ message: '✅ Classes endpoint working!' });
});

// GET all classes (UPDATED to match your table)
router.get('/', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT * FROM classes ORDER BY class_name
    `);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// CREATE new class (UPDATED to match your table)
router.post('/', async (req, res) => {
  try {
    const {
      class_name,
      faculty_name,
      registered_students,  // CHANGED from total_registered_students
      venue,
      scheduled_time,
      course_name,
      course_code
    } = req.body;

    const result = await pool.query(
      `INSERT INTO classes 
       (class_name, faculty_name, registered_students, venue, 
        scheduled_time, course_name, course_code) 
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
      [class_name, faculty_name, registered_students, venue,
       scheduled_time, course_name, course_code]
    );

    res.status(201).json({
      message: 'Class created successfully',
      class: result.rows[0]
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET class by ID (UPDATED)
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query(
      'SELECT * FROM classes WHERE id = $1',
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Class not found' });
    }

    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;