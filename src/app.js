const express = require('express');
// Trigger restart
const helmet = require('helmet');
const cors = require('cors');
const morgan = require('morgan');

const healthRoutes = require('./routes/health.routes');
const eventRoutes = require('./routes/event.routes');
const feedRoutes = require('./routes/feed.routes');
const authRoutes = require('./routes/auth.routes');
const reelRoutes = require('./routes/reel.routes');
const path = require('path');

const app = express();

// Middlewares
app.use((req, res, next) => {
    // Allow any origin by reflecting the request origin
    const origin = req.headers.origin;
    if (origin) {
        res.header("Access-Control-Allow-Origin", origin);
    } else {
        // Fallback for non-browser requests
        res.header("Access-Control-Allow-Origin", "*");
    }

    res.header("Access-Control-Allow-Credentials", "true");
    res.header("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
    res.header("Access-Control-Allow-Headers", "Content-Type, Authorization, Origin, X-Requested-With, Accept");

    if (req.method === 'OPTIONS') {
        return res.sendStatus(200);
    }
    next();
});

// app.use(cors(corsOptions));
// app.options('*', cors(corsOptions)); // Enable preflight for all routes

// app.use(helmet({
//     crossOriginResourcePolicy: { policy: "cross-origin" }
// }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
// Serve static Uploads
app.use('/uploads', express.static(path.join(__dirname, '../public/uploads')));

if (process.env.NODE_ENV === 'development') {
    app.use(morgan('dev'));
}

// Routes
app.use('/api/v1/health', healthRoutes);
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/users', require('./routes/user.routes'));
app.use('/api/v1/reels', reelRoutes);
app.use('/api/v1/events', eventRoutes);
app.use('/api/v1/feed', feedRoutes);

// 404 Handler
app.use((req, res, next) => {
    res.status(404).json({
        status: 'error',
        message: 'Route not found'
    });
});

// Global Error Handler
app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(err.status || 500).json({
        status: 'error',
        message: err.message || 'Internal Server Error'
    });
});

module.exports = app;
