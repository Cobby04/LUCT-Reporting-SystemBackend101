const express = require('express');
const router = express.Router();
const db = require('../config/database'); // Your database connection

// ✅ SUBMIT RATING - Perfect for your table structure
router.post('/', async (req, res) => {
    try {
        const { report_id, user_id, rating, comments } = req.body;

        console.log('Received rating data:', { report_id, user_id, rating, comments });

        // Validate required fields
        if (!report_id || !user_id || !rating) {
            return res.status(400).json({
                success: false,
                error: 'Missing required fields: report_id, user_id, and rating are required'
            });
        }

        // Validate rating range
        if (rating < 1 || rating > 5) {
            return res.status(400).json({
                success: false,
                error: 'Rating must be between 1 and 5'
            });
        }

        // Check if user already rated this report
        const checkQuery = 'SELECT * FROM the_rate WHERE report_id = $1 AND user_id = $2';
        const checkResult = await db.query(checkQuery, [report_id, user_id]);

        if (checkResult.rows.length > 0) {
            return res.status(400).json({
                success: false,
                error: 'You have already rated this report'
            });
        }

        // Insert into the_rate table - PERFECT MATCH FOR YOUR TABLE STRUCTURE
        const insertQuery = `
            INSERT INTO the_rate (report_id, user_id, rating, comments, created_at)
            VALUES ($1, $2, $3, $4, NOW())
            RETURNING *
        `;
        
        const values = [report_id, user_id, rating, comments || null];
        console.log('Executing query:', insertQuery, 'with values:', values);

        const result = await db.query(insertQuery, values);
        
        console.log('Rating saved successfully:', result.rows[0]);

        res.json({
            success: true,
            message: 'Rating saved successfully to database',
            data: result.rows[0]
        });

    } catch (error) {
        console.error('Database error:', error);
        res.status(500).json({ 
            success: false,
            error: 'Database error: ' + error.message
        });
    }
});

// ✅ GET RATINGS FOR PRINCIPAL LECTURER (View all ratings)
router.get('/', async (req, res) => {
    try {
        const query = `
            SELECT 
                r.*,
                u.name as user_name,
                u.role as user_role,
                rep.course_name,
                rep.course_code,
                rep.topic_taught,
                rep.date_of_lecture,
                lect.name as lecturer_name
            FROM the_rate r
            JOIN users u ON r.user_id = u.id
            JOIN reports rep ON r.report_id = rep.id
            JOIN users lect ON rep.lecturer_id = lect.id
            ORDER BY r.created_at DESC
        `;
        
        const result = await db.query(query);
        
        res.json({
            success: true,
            data: result.rows
        });

    } catch (error) {
        console.error('Database error:', error);
        res.status(500).json({ 
            success: false,
            error: 'Failed to fetch ratings: ' + error.message
        });
    }
});

// ✅ GET STUDENT'S OWN RATINGS
router.get('/my-ratings/:userId', async (req, res) => {
    try {
        const { userId } = req.params;

        const query = `
            SELECT 
                r.*,
                rep.course_name,
                rep.course_code,
                rep.topic_taught,
                rep.date_of_lecture,
                lect.name as lecturer_name
            FROM the_rate r
            JOIN reports rep ON r.report_id = rep.id
            JOIN users lect ON rep.lecturer_id = lect.id
            WHERE r.user_id = $1
            ORDER BY r.created_at DESC
        `;
        
        const result = await db.query(query, [userId]);
        
        res.json({
            success: true,
            data: result.rows
        });

    } catch (error) {
        console.error('Database error:', error);
        res.status(500).json({ 
            success: false,
            error: 'Failed to fetch ratings: ' + error.message
        });
    }
});

// ✅ GET AVAILABLE REPORTS FOR STUDENT TO RATE
router.get('/available-reports/:userId', async (req, res) => {
    try {
        const { userId } = req.params;

        const query = `
            SELECT 
                r.*,
                u.name as lecturer_name,
                c.name as course_name
            FROM reports r
            JOIN users u ON r.lecturer_id = u.id
            LEFT JOIN courses c ON r.course_code = c.code
            WHERE r.date_of_lecture >= CURRENT_DATE - INTERVAL '30 days'
            AND NOT EXISTS (
                SELECT 1 FROM the_rate tr 
                WHERE tr.report_id = r.id AND tr.user_id = $1
            )
            ORDER BY r.date_of_lecture DESC
            LIMIT 20
        `;
        
        const result = await db.query(query, [userId]);
        
        res.json({
            success: true,
            data: result.rows
        });

    } catch (error) {
        console.error('Database error:', error);
        res.status(500).json({ 
            success: false,
            error: 'Failed to fetch available reports: ' + error.message
        });
    }
});

// ✅ GET RATING STATISTICS FOR PRINCIPAL LECTURER
router.get('/statistics', async (req, res) => {
    try {
        const statsQuery = `
            SELECT 
                COUNT(*) as total_ratings,
                AVG(rating) as average_rating,
                COUNT(DISTINCT user_id) as unique_students,
                COUNT(DISTINCT report_id) as rated_reports
            FROM the_rate
        `;
        
        const statsResult = await db.query(statsQuery);
        
        const distributionQuery = `
            SELECT 
                rating,
                COUNT(*) as count
            FROM the_rate
            GROUP BY rating
            ORDER BY rating DESC
        `;
        
        const distributionResult = await db.query(distributionQuery);
        
        res.json({
            success: true,
            data: {
                summary: statsResult.rows[0],
                distribution: distributionResult.rows
            }
        });

    } catch (error) {
        console.error('Database error:', error);
        res.status(500).json({ 
            success: false,
            error: 'Failed to fetch statistics: ' + error.message
        });
    }
});

// ✅ CHECK IF USER CAN RATE A SPECIFIC REPORT
router.get('/can-rate/:reportId/:userId', async (req, res) => {
    try {
        const { reportId, userId } = req.params;

        const query = `
            SELECT EXISTS(
                SELECT 1 FROM the_rate 
                WHERE report_id = $1 AND user_id = $2
            ) as already_rated
        `;
        
        const result = await db.query(query, [reportId, userId]);
        
        res.json({
            success: true,
            canRate: !result.rows[0].already_rated
        });

    } catch (error) {
        console.error('Database error:', error);
        res.status(500).json({ 
            success: false,
            error: 'Failed to check rating status: ' + error.message
        });
    }
});

module.exports = router;