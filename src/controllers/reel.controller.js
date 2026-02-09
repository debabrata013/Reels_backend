const { pool } = require('../config/db');

const uploadReel = async (req, res, next) => {
    try {
        if (!req.file) {
            return res.status(400).json({ status: 'error', message: 'No video file uploaded' });
        }

        const userId = req.user.id;
        const { caption, category, tags } = req.body;

        // In local storage, the URL is the relative path
        // In production, you would upload to S3 here and get the remote URL
        const videoUrl = `/uploads/reels/${req.file.filename}`;

        // Parse tags if sent as string
        let validTags = tags;
        if (!tags) validTags = JSON.stringify([]);
        else if (Array.isArray(tags)) validTags = JSON.stringify(tags);
        // If it's a string, we assume it's valid JSON or a plain string we might want to array-ify

        // Default values
        const popularityScore = 0; // New reels start at 0
        const durationSeconds = 15; // Mock duration since we aren't analyzing video metadata

        const [result] = await pool.query(`
            INSERT INTO reels 
            (user_id, video_url, caption, category, tags, popularity_score, duration_seconds)
            VALUES (?, ?, ?, ?, ?, ?, ?)
        `, [userId, videoUrl, caption, category || 'uncategorized', validTags, popularityScore, durationSeconds]);

        res.status(201).json({
            status: 'success',
            data: {
                id: result.insertId,
                video_url: videoUrl,
                caption,
                category
            }
        });

    } catch (error) {
        next(error);
    }
};

const getUserReels = async (req, res, next) => {
    try {
        const userId = req.params.userId;
        const [reels] = await pool.query(`
            SELECT 
                r.id, r.user_id, r.video_url, r.thumbnail_url, r.caption, 
                r.category, r.tags, r.popularity_score, r.created_at,
                r.view_count, r.like_count,
                u.username, u.avatar_url
            FROM reels r
            JOIN users u ON r.user_id = u.id
            WHERE r.user_id = ?
            ORDER BY r.created_at DESC
        `, [userId]);

        res.json({
            status: 'success',
            data: reels
        });
    } catch (error) {
        next(error);
    }
};

const toggleLike = async (req, res, next) => {
    try {
        const userId = req.user.id;
        const reelId = req.params.reelId;

        // Check if already liked
        const [existing] = await pool.query(
            'SELECT id FROM user_events WHERE user_id = ? AND reel_id = ? AND event_type = "like"',
            [userId, reelId]
        );

        let liked = false;
        let diff = 0;

        const connection = await pool.getConnection();
        await connection.beginTransaction();

        try {
            if (existing.length > 0) {
                // Unlike
                await connection.query(
                    'DELETE FROM user_events WHERE id = ?',
                    [existing[0].id]
                );
                await connection.query(
                    'UPDATE reels SET like_count = GREATEST(like_count - 1, 0) WHERE id = ?',
                    [reelId]
                );
                liked = false;
                diff = -1;
            } else {
                // Like
                await connection.query(
                    'INSERT INTO user_events (user_id, reel_id, event_type) VALUES (?, ?, "like")',
                    [userId, reelId]
                );
                await connection.query(
                    'UPDATE reels SET like_count = like_count + 1 WHERE id = ?',
                    [reelId]
                );
                liked = true;
                diff = 1;
            }

            await connection.commit();

            // Fire and forget context update if it was a 'like' action
            if (liked) {
                const contextService = require('../services/context.service');
                contextService.buildUserContext(userId).catch(console.error);
            }

            // Get updated count
            const [rows] = await pool.query('SELECT like_count FROM reels WHERE id = ?', [reelId]);
            const newCount = rows[0] ? rows[0].like_count : 0;

            res.json({
                status: 'success',
                data: {
                    liked,
                    like_count: newCount
                }
            });

        } catch (err) {
            await connection.rollback();
            throw err;
        } finally {
            connection.release();
        }

    } catch (error) {
        next(error);
    }
};

const getComments = async (req, res, next) => {
    try {
        const reelId = req.params.reelId;
        const [comments] = await pool.query(`
            SELECT c.id, c.text, c.created_at, u.username, u.avatar_url
            FROM comments c
            JOIN users u ON c.user_id = u.id
            WHERE c.reel_id = ?
            ORDER BY c.created_at DESC
        `, [reelId]);

        res.json({
            status: 'success',
            data: comments
        });
    } catch (error) {
        next(error);
    }
};

const addComment = async (req, res, next) => {
    try {
        const userId = req.user.id;
        const reelId = req.params.reelId;
        const { text } = req.body;

        if (!text || text.trim().length === 0) {
            return res.status(400).json({ status: 'error', message: 'Comment text is required' });
        }

        const [result] = await pool.query(
            'INSERT INTO comments (user_id, reel_id, text) VALUES (?, ?, ?)',
            [userId, reelId, text]
        );

        // Fetch the created comment with user details
        const [newComment] = await pool.query(`
            SELECT c.id, c.text, c.created_at, u.username, u.avatar_url
            FROM comments c
            JOIN users u ON c.user_id = u.id
            WHERE c.id = ?
        `, [result.insertId]);

        res.status(201).json({
            status: 'success',
            data: newComment[0]
        });

    } catch (error) {
        next(error);
    }
};

module.exports = {
    uploadReel,
    getUserReels,
    toggleLike,
    getComments,
    addComment
};
