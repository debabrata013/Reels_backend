const app = require('./app');
const dotenv = require('dotenv');
const { testConnection } = require('./config/db');

dotenv.config();

const PORT = process.env.PORT || 5001;

const startServer = async () => {
    // Test Database Connection
    await testConnection();

    const server = app.listen(PORT, () => {
        console.log(`Server running in ${process.env.NODE_ENV} mode on port ${PORT}`);
    });

    // Graceful Shutdown
    const shutdown = async () => {
        console.log('Shutting down server...');
        server.close(() => {
            console.log('Server closed');
            process.exit(0);
        });
    };

    process.on('SIGTERM', shutdown);
    process.on('SIGINT', shutdown);
};

startServer();
