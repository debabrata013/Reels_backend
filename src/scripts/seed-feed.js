const { pool } = require('../config/db');

const seedMore = async () => {
    try {
        console.log('🌱 Seeding more reels...');
        const connection = await pool.getConnection();

        // Insert new reels
        await connection.query(`
            INSERT INTO reels (user_id, video_url, category, tags, popularity_score, duration_seconds) VALUES 
            (1, 'http://example.com/2.mp4', 'comedy', '["funny", "viral"]', 90, 15),
            (1, 'http://example.com/3.mp4', 'dance', '["trending", "music"]', 60, 30),
            (1, 'http://example.com/4.mp4', 'tech', '["coding", "nodejs"]', 40, 60),
            (1, 'http://example.com/5.mp4', 'comedy', '["standup"]', 85, 10)
        `);

        console.log('✅ Added 4 new reels.');
        connection.release();
        process.exit(0);
    } catch (error) {
        console.error('❌ Seeding failed:', error);
        process.exit(1);
    }
};

seedMore();
