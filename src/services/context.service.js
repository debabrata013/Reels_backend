const { pool } = require('../config/db');

// Weights for different interactions
const WEIGHTS = {
    view_short: 1,    // Partial view
    view_full: 3,     // > 80% duration
    like: 5,
    share: 7,
    rewatch: 4,
    skip: -5          // Strong negative signal
};

/**
 * Builds user context by analyzing recent events.
 */
const buildUserContext = async (userId) => {
    const connection = await pool.getConnection();

    try {
        // 1. Fetch recent events with Reel metadata
        // Limit to last 500 events or 7 days to keep it fast
        const [events] = await connection.query(`
      SELECT 
        e.event_type, 
        e.watch_time_seconds, 
        r.category, 
        r.tags, 
        r.duration_seconds
      FROM user_events e
      JOIN reels r ON e.reel_id = r.id
      WHERE e.user_id = ? 
      ORDER BY e.created_at DESC 
      LIMIT 500
    `, [userId]);

        if (events.length === 0) return;

        // 2. Aggregate Signals
        const categoryScores = {};
        const tagScores = {};
        let totalWatchTime = 0;

        events.forEach(event => {
            let score = 0;
            const duration = event.duration_seconds || 15; // default safeguard
            const watchTime = event.watch_time_seconds || 0;
            const progress = watchTime / duration;

            totalWatchTime += watchTime;

            // Apply Weights
            if (event.event_type === 'view') {
                if (progress > 0.8) score = WEIGHTS.view_full;
                else score = WEIGHTS.view_short;
            } else if (event.event_type === 'skip') {
                if (watchTime < 2) score = WEIGHTS.skip; // Instant skip
            } else {
                score = WEIGHTS[event.event_type] || 0;
            }

            // Update Category Scores
            if (event.category) {
                categoryScores[event.category] = (categoryScores[event.category] || 0) + score;
            }

            // Update Tag Scores
            if (event.tags) {
                // Handle both stringified JSON and parsed Object depending on driver version
                let tags = event.tags;
                if (typeof tags === 'string') {
                    try { tags = JSON.parse(tags); } catch (e) { tags = []; }
                }

                if (Array.isArray(tags)) {
                    tags.forEach(tag => {
                        tagScores[tag] = (tagScores[tag] || 0) + score;
                    });
                }
            }
        });

        // 3. Normalize Scores (Convert to 0-1 scale or simple top list)
        // For this MVP, we store raw affinity scores which works fine for ordering.

        // Sort and limit
        const getTop = (obj, limit = 10) => {
            return Object.entries(obj)
                .sort(([, a], [, b]) => b - a)
                .slice(0, limit)
                .reduce((r, [k, v]) => ({ ...r, [k]: v }), {});
        };

        const topCategories = getTop(categoryScores);
        const topTags = Object.keys(getTop(tagScores)); // Just store stats for tags

        const avgWatchTime = events.length > 0 ? (totalWatchTime / events.length) : 0;

        // 4. Update Database (UPSERT)
        await connection.query(`
      INSERT INTO user_context 
      (user_id, preferred_categories, preferred_tags, avg_watch_time_seconds, total_reels_watched, last_active_at)
      VALUES (?, ?, ?, ?, ?, NOW())
      ON DUPLICATE KEY UPDATE
        preferred_categories = VALUES(preferred_categories),
        preferred_tags = VALUES(preferred_tags),
        avg_watch_time_seconds = VALUES(avg_watch_time_seconds),
        total_reels_watched = total_reels_watched + ?, -- Note: Logic simplification for demo
        last_active_at = NOW()
    `, [
            userId,
            JSON.stringify(topCategories),
            JSON.stringify(topTags),
            avgWatchTime,
            events.length, // total_reels_watched logic is simplified here; usually requires separate counter
            events.length  // Increment arg for update
        ]);

        console.log(`✅ Analyzed user ${userId}: ${events.length} events processed.`);

    } catch (error) {
        console.error(`❌ Error building context for user ${userId}:`, error.message);
    } finally {
        connection.release();
    }
};

module.exports = {
    buildUserContext
};
