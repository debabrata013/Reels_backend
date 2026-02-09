const fs = require('fs');
const path = require('path');
const { pool } = require('../config/db');

const migrate = async () => {
    const schemaPath = path.join(__dirname, '../database/schema.sql');

    try {
        console.log('📖 Reading schema.sql...');
        const sql = fs.readFileSync(schemaPath, 'utf8');

        // Split by semicolon to get individual statements, filtering empty cleanups
        const statements = sql
            .split(';')
            .map(stmt => stmt.trim())
            .filter(stmt => stmt.length > 0);

        console.log(`🚀 Found ${statements.length} SQL statements to execute.`);

        const connection = await pool.getConnection();

        try {
            await connection.beginTransaction();

            for (const statement of statements) {
                // Skip comments if they are the only thing in the block (simple check)
                if (statement.startsWith('--') && !statement.includes('\n')) continue;

                await connection.query(statement);
            }

            await connection.commit();
            console.log('✅ Migration completed successfully.');
        } catch (err) {
            await connection.rollback();
            throw err;
        } finally {
            connection.release();
        }

        process.exit(0);
    } catch (error) {
        console.error('❌ Migration failed:', error.message);
        process.exit(1);
    }
};

migrate();
