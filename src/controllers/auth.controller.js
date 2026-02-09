const { pool } = require('../config/db');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const signToken = (id) => {
    return jwt.sign({ id }, process.env.JWT_SECRET, {
        expiresIn: process.env.JWT_EXPIRES_IN || '7d'
    });
};

const register = async (req, res, next) => {
    const connection = await pool.getConnection();
    try {
        const { username, email, password, bio } = req.body;
        // If file is uploaded, use its path (relative to valid usage), else use body avatar_url or null
        const avatar_url = req.file ? req.file.path : (req.body.avatar_url || null);

        if (!username || !email || !password) {
            return res.status(400).json({ status: 'error', message: 'Please provide username, email and password' });
        }

        await connection.beginTransaction();

        // Check if user exists
        const [existing] = await connection.query('SELECT * FROM users WHERE email = ?', [email]);
        if (existing.length > 0) {
            await connection.rollback();
            return res.status(400).json({ status: 'error', message: 'Email already in use' });
        }

        // Hash password
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        // Create user
        const [result] = await connection.query(
            'INSERT INTO users (username, email, password_hash, avatar_url, bio) VALUES (?, ?, ?, ?, ?)',
            [username, email, hashedPassword, avatar_url || null, bio || null]
        );

        const newUserId = result.insertId;

        // Initialize user context
        await connection.query(
            'INSERT INTO user_context (user_id, preferred_categories, preferred_tags) VALUES (?, ?, ?)',
            [newUserId, JSON.stringify({}), JSON.stringify([])]
        );

        await connection.commit();

        const token = signToken(newUserId);

        res.status(201).json({
            status: 'success',
            token,
            user: { id: newUserId, username, email, avatar_url, bio }
        });
    } catch (error) {
        await connection.rollback();
        next(error);
    } finally {
        connection.release();
    }
};

const login = async (req, res, next) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({ status: 'error', message: 'Please provide email and password' });
        }

        // Get user (explicitly selecting password_hash as it might be excluded in future queries)
        const [users] = await pool.query('SELECT * FROM users WHERE email = ?', [email]);
        const user = users[0];

        if (!user || !(await bcrypt.compare(password, user.password_hash))) {
            return res.status(401).json({ status: 'error', message: 'Invalid email or password' });
        }

        const token = signToken(user.id);

        // Remove password from output
        user.password_hash = undefined;

        res.status(200).json({
            status: 'success',
            token,
            user
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    register,
    login
};
