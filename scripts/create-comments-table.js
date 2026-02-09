const { pool } = require('../src/config/db');

async function createCommentsTable() {
    try {
        const connection = await pool.getConnection();
        console.log('Connected to database...');

        const query = `
            CREATE TABLE IF NOT EXISTS comments (
                id INT AUTO_INCREMENT PRIMARY KEY,
                user_id INT NOT NULL,
                reel_id INT NOT NULL,
                text TEXT NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
                FOREIGN KEY (reel_id) REFERENCES reels(id) ON DELETE CASCADE,
                INDEX idx_reel_comments (reel_id, created_at DESC)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
        `;

        await connection.query(query);
        console.log('✅ Comments table created successfully.');
        connection.release();
        process.exit(0);
    } catch (error) {
        console.error('❌ Error creating table:', error);
        process.exit(1);
    }
}

createCommentsTable();
