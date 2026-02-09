const { pool } = require('../config/db');

/**
 * Generates a personalized feed for a user using Recency-based Candidate Generation.
 * @param {number} userId
 * @param {number} limit - Number of items to return in this batch (default 10)
 * @param {string|null} cursor - ISO timestamp of the last item in previous batch
 */
const getFeed = async (userId, limit = 10, cursor = null) => {
    // 1. Fetch User Context (Preferences)
    const [contextRows] = await pool.query(
        'SELECT preferred_categories, preferred_tags FROM user_context WHERE user_id = ?',
        [userId]
    );

    const userContext = contextRows[0] || { preferred_categories: {}, preferred_tags: [] };
    const preferredCategories = userContext.preferred_categories || {};
    let preferredTags = userContext.preferred_tags || [];
    if (typeof preferredTags === 'string') {
        try { preferredTags = JSON.parse(preferredTags); } catch (e) { preferredTags = []; }
    }

    // 2. Fetch Candidates
    // Strategy: Mix ~30% from users I follow, ~70% discovery (or all discovery if no follows).

    // A. Get List of Following IDs
    const [follows] = await pool.query('SELECT following_id FROM follows WHERE follower_id = ?', [userId]);
    const followingIds = follows.map(f => f.following_id);

    // Calculate quotas
    // Calculate quotas
    const followingQuota = followingIds.length > 0 ? Math.ceil(limit * 0.3) : 0;
    // discoveryQuota calculated later after rewatch

    let candidates = [];

    // B. Query 1: Get Content from Following (Newer than cursor)
    if (followingIds.length > 0) {
        let followQuery = `
            SELECT 
                r.id, r.video_url, r.thumbnail_url, r.caption, 
                r.category, r.tags, r.popularity_score, r.created_at,
                u.username as creator_username, u.avatar_url as creator_avatar,
                'following' as source
            FROM reels r
            JOIN users u ON r.user_id = u.id
            LEFT JOIN user_events e ON r.id = e.reel_id AND e.user_id = ?
            WHERE r.user_id IN (?) AND e.id IS NULL
        `;
        const followParams = [userId, followingIds];

        if (cursor) {
            followQuery += ` AND r.created_at < ?`;
            followParams.push(cursor);
        }
        followQuery += ` ORDER BY r.created_at DESC LIMIT ?`;
        followParams.push(followingQuota);

        const [followingCandidates] = await pool.query(followQuery, followParams);
        candidates = candidates.concat(followingCandidates);
    }

    // B2. Query 2: Rewatch (10% - Previously Liked Content)
    const rewatchQuota = Math.ceil(limit * 0.1);

    let likedCandidates = [];
    if (rewatchQuota > 0) {
        // Fetch random reels the user has liked
        const rewatchQuery = `
            SELECT 
                r.id, r.video_url, r.thumbnail_url, r.caption, 
                r.category, r.tags, r.popularity_score, r.created_at,
                u.username as creator_username, u.avatar_url as creator_avatar,
                'rewatch' as source
            FROM user_events e
            JOIN reels r ON e.reel_id = r.id
            JOIN users u ON r.user_id = u.id
            WHERE e.user_id = ? AND e.event_type = 'like'
            ORDER BY RAND()
            LIMIT ?
        `;
        const [rows] = await pool.query(rewatchQuery, [userId, rewatchQuota]);
        likedCandidates = rows;
        candidates = candidates.concat(likedCandidates);
    }

    // C. Query 3: Discovery (General Pool)
    const discoveryQuota = Math.max(0, limit - followingQuota - likedCandidates.length);

    // We already exclude 'seen' videos.
    let discoveryQuery = `
        SELECT 
            r.id, r.video_url, r.thumbnail_url, r.caption, 
            r.category, r.tags, r.popularity_score, r.created_at,
            u.username as creator_username, u.avatar_url as creator_avatar,
             'discovery' as source
        FROM reels r
        JOIN users u ON r.user_id = u.id
        LEFT JOIN user_events e ON r.id = e.reel_id AND e.user_id = ?
        WHERE e.id IS NULL 
    `;
    const discoveryParams = [userId];

    // Explicitly exclude currently following users from "discovery" to avoid partial duplicates?
    // Actually, it's fine if they appear if they are popular, but typically we want new people.
    if (followingIds.length > 0) {
        discoveryQuery += ` AND r.user_id NOT IN (?)`;
        discoveryParams.push(followingIds);
    }
    // Also exclude liked reels from discovery to avoid duplicates
    if (likedCandidates.length > 0) {
        const likedReelIds = likedCandidates.map(r => r.id);
        discoveryQuery += ` AND r.id NOT IN (?)`;
        discoveryParams.push(likedReelIds);
    }


    if (cursor) {
        discoveryQuery += ` AND r.created_at < ?`;
        discoveryParams.push(cursor);
        discoveryQuery += ` ORDER BY r.created_at DESC LIMIT ?`;
    } else {
        // Initial load: Randomize for variety
        // FETCH LARGER POOL to allow scoring to actually find relevant content
        const candidateMultiplier = 5;
        discoveryQuery += ` ORDER BY RAND() LIMIT ?`;
        discoveryParams.push(Math.ceil((discoveryQuota + (followingQuota - candidates.length)) * candidateMultiplier));
    }

    // Only use extra limit if we aren't using cursor (because cursor implies chronological deterministic fetch)
    // Actually, relying on RAND() with cursor is weird. 
    // The current logic only uses RAND() when !cursor.
    // If cursor exists, we use exact quota.

    // NOTE: The previous logic pushed discoveryParams inside the else block for the Limit?
    // Let's correct the parameter pushing.

    /* 
       ORIGINAL:
        if (cursor) {
            ...
            discoveryQuery += ` ORDER BY r.created_at DESC LIMIT ?`;
        } else {
            ...
            discoveryQuery += ` ORDER BY RAND() LIMIT ?`;
        }
        discoveryParams.push(discoveryQuota + ...);
     */

    // FIXED:
    if (cursor) {
        discoveryParams.push(discoveryQuota + (followingQuota - candidates.length));
    }

    const [discoveryCandidates] = await pool.query(discoveryQuery, discoveryParams);
    candidates = candidates.concat(discoveryCandidates);

    // 3. Score & Re-Rank (Personalization Logic)
    const scoredReels = candidates.map(reel => {
        let score = 0;

        // Boost for 'following' source
        if (reel.source === 'following') {
            score += 0.5; // Base boost for followed content
        }

        // A. Category Match (0.4)
        const catPref = preferredCategories[reel.category] || 0;
        score += (catPref > 0 ? 1 : 0) * 0.4;

        // B. Tag Match (0.3)
        let reelTags = reel.tags;
        if (typeof reelTags === 'string') {
            try { reelTags = JSON.parse(reelTags); } catch (e) { reelTags = []; }
        }
        if (!Array.isArray(reelTags)) reelTags = [];

        const matchingTags = reelTags.filter(t => preferredTags.includes(t));
        score += (reelTags.length > 0 ? (matchingTags.length / reelTags.length) : 0) * 0.3;

        // C. Popularity (0.2)
        score += Math.min((reel.popularity_score || 0) / 100, 1) * 0.2;

        // D. Freshness (0.1)
        const hoursAge = (Date.now() - new Date(reel.created_at).getTime()) / (1000 * 60 * 60);
        score += (1 / (Math.max(hoursAge, 1))) * 0.1;

        // E. Random Jitter (0.15) - Ensures feed isn't identical on refresh for similar scores
        score += Math.random() * 0.15;

        return { ...reel, final_score: score };
    });

    // 4. Sort by Final Score (Personalized ranking)
    scoredReels.sort((a, b) => b.final_score - a.final_score);

    // 5. TRUNCATE to requested limit (since we might have fetched 5x candidates)
    const finalFeed = scoredReels.slice(0, limit);

    // 6. Determine Next Cursor
    // Since we mixed sources, the "cursor" logic gets tricky. 
    // We will stick to the "minimum created_at" of the returned batch to ensure we move backward in time.
    let nextCursor = null;
    let hasMore = false;

    if (finalFeed.length > 0) {
        // Find the oldest item in the result set
        const oldestItem = finalFeed.reduce((min, p) => p.created_at < min.created_at ? p : min, finalFeed[0]);
        nextCursor = oldestItem.created_at;

        if (finalFeed.length >= limit) {
            hasMore = true;
        }
    }

    return {
        data: finalFeed,
        next_cursor: nextCursor,
        has_more: hasMore
    };
};

module.exports = {
    getFeed
};
