const { pool } = require('../config/db');

const seed = async () => {
    try {
        console.log('🌱 Seeding database...');
        const connection = await pool.getConnection();

        // 1. Create a User
        console.log('Creating test user...');
        await connection.query(`
            INSERT IGNORE INTO users (id, username, email, password_hash)
            VALUES (1, 'test_user', 'test@example.com', 'hashed_secret')
        `);

        // 2. Create a Reel
        console.log('Creating test reel...');
        await connection.query(`
            INSERT IGNORE INTO reels (id, user_id, video_url, category, duration_seconds)
            VALUES (1, 1, 'http://example.com/video.mp4', 'comedy', 15)
        `);

        console.log('✅ Database seeded!');
        connection.release();
        process.exit(0);
    } catch (error) {
        console.error('❌ Seeding failed:', error);
        process.exit(1);
    }
};

seed();
