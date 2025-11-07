const express = require('express');
const pool = require('../config/database');
const router = express.Router();

// Test route
router.get('/test', (req, res) => {
  res.json({ message: '✅ Reports endpoint working!' });
});

// GET all reports (UPDATED COLUMN NAMES)
router.get('/', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT 
        r.*, 
        c.class_name, 
        c.course_name, 
        c.course_code,
        c.venue,
        c.scheduled_time,
        c.registered_students,
        u.name as lecturer_name 
      FROM reports r 
      JOIN classes c ON r.class_id = c.id 
      JOIN users u ON r.created_by = u.id
      ORDER BY r.created_at DESC
    `);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// CREATE new report (UPDATED COLUMN NAMES)
router.post('/', async (req, res) => {
  try {
    const {
      class_id,
      reporting_week,                    // CHANGED
      date_of_lecture,
      student_present,                   // CHANGED
      topic_covered,                     // CHANGED
      learning_outcomes,
      recommendations,                   // CHANGED
      created_by
    } = req.body;

    const result = await pool.query(
      `INSERT INTO reports 
       (class_id, reporting_week, date_of_lecture, student_present, 
        topic_covered, learning_outcomes, recommendations, created_by) 
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
      [class_id, reporting_week, date_of_lecture, student_present,
       topic_covered, learning_outcomes, recommendations, created_by]
    );

    res.status(201).json({
      message: 'Report created successfully',
      report: result.rows[0]
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;