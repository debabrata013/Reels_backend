const mysql = require('mysql2/promise');
const dotenv = require('dotenv');

dotenv.config();

const initDb = async () => {
    const { DB_HOST, DB_USER, DB_PASSWORD, DB_NAME, DB_PORT } = process.env;

    console.log(`🔌 Connecting to MySQL at ${DB_HOST}...`);

    try {
        // Connect without database selected
        const connection = await mysql.createConnection({
            host: DB_HOST,
            user: DB_USER,
            password: DB_PASSWORD,
            port: DB_PORT,
        });

        console.log(`🛠  Checking if database '${DB_NAME}' exists...`);

        await connection.query(`CREATE DATABASE IF NOT EXISTS \`${DB_NAME}\`;`);
        console.log(`✅ Database '${DB_NAME}' created or already exists.`);

        await connection.end();
        console.log('👋 Connection closed.');
        process.exit(0);
    } catch (error) {
        console.error('❌ Error initializing database:', error.message);
        console.error('👉 Please check your .env credentials and ensure MySQL is running.');
        process.exit(1);
    }
};

initDb();
