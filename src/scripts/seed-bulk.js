const { pool } = require('../config/db');

const seedBulk = async () => {
    try {
        console.log('🌱 Bulk Seeding 10 reels...');
        const connection = await pool.getConnection();

        // Create reels spaced out by 1 hour to easy pagination testing
        const reels = [];
        const baseTime = Date.now();

        for (let i = 0; i < 10; i++) {
            const time = new Date(baseTime - (i * 3600000)).toISOString().slice(0, 19).replace('T', ' ');
            reels.push(`(1, 'http://vid${i}.mp4', 'auto', '["test"]', 50, '${time}', 10)`);
        }

        const query = `
            INSERT INTO reels (user_id, video_url, category, tags, popularity_score, created_at, duration_seconds) 
            VALUES ${reels.join(',')}
        `;

        await connection.query(query);

        console.log('✅ Added 10 timestamped reels.');
        connection.release();
        process.exit(0);
    } catch (error) {
        console.error('❌ Seeding failed:', error);
        process.exit(1);
    }
};

seedBulk();
