const { pool } = require('../config/db');

// Get current user profile
const getMe = async (req, res, next) => {
    try {
        const userId = req.user.id;
        const [users] = await pool.query(
            `SELECT id, username, email, avatar_url, bio, created_at,
            (SELECT COUNT(*) FROM follows WHERE following_id = ?) as followers_count,
            (SELECT COUNT(*) FROM follows WHERE follower_id = ?) as following_count
            FROM users WHERE id = ?`,
            [userId, userId, userId]
        );

        if (users.length === 0) {
            return res.status(404).json({ status: 'error', message: 'User not found' });
        }

        res.json({ status: 'success', data: users[0] });
    } catch (error) {
        next(error);
    }
};

// Update current user profile
const updateMe = async (req, res, next) => {
    try {
        const userId = req.user.id;
        const { bio, avatar_url } = req.body;

        await pool.query(
            'UPDATE users SET bio = ?, avatar_url = ? WHERE id = ?',
            [bio, avatar_url, userId]
        );

        res.json({ status: 'success', message: 'Profile updated' });
    } catch (error) {
        next(error);
    }
};

// Search users
const searchUsers = async (req, res, next) => {
    try {
        const { q } = req.query;
        if (!q) {
            return res.json({ status: 'success', data: [] });
        }

        const [users] = await pool.query(
            'SELECT id, username, avatar_url FROM users WHERE username LIKE ? LIMIT 20',
            [`%${q}%`]
        );

        res.json({ status: 'success', data: users });
    } catch (error) {
        next(error);
    }
};

// Get specific user profile
const getUserProfile = async (req, res, next) => {
    try {
        const targetId = req.params.id;
        const currentUserId = req.user.id;

        const [users] = await pool.query(
            `SELECT id, username, avatar_url, bio, created_at,
            (SELECT COUNT(*) FROM follows WHERE following_id = ?) as followers_count,
            (SELECT COUNT(*) FROM follows WHERE follower_id = ?) as following_count,
            (SELECT COUNT(*) FROM follows WHERE follower_id = ? AND following_id = ?) as is_following
            FROM users WHERE id = ?`,
            [targetId, targetId, currentUserId, targetId, targetId]
        );

        if (users.length === 0) {
            return res.status(404).json({ status: 'error', message: 'User not found' });
        }

        const user = users[0];
        user.is_following = !!user.is_following; // Convert to boolean

        res.json({ status: 'success', data: user });
    } catch (error) {
        next(error);
    }
};

// Follow user
const followUser = async (req, res, next) => {
    try {
        const followerId = req.user.id;
        const followingId = req.params.id;

        if (followerId == followingId) {
            return res.status(400).json({ status: 'error', message: 'Cannot follow yourself' });
        }

        await pool.query(
            'INSERT IGNORE INTO follows (follower_id, following_id) VALUES (?, ?)',
            [followerId, followingId]
        );

        res.json({ status: 'success', message: 'Followed successfully' });
    } catch (error) {
        next(error);
    }
};

// Unfollow user
const unfollowUser = async (req, res, next) => {
    try {
        const followerId = req.user.id;
        const followingId = req.params.id;

        await pool.query(
            'DELETE FROM follows WHERE follower_id = ? AND following_id = ?',
            [followerId, followingId]
        );

        res.json({ status: 'success', message: 'Unfollowed successfully' });
    } catch (error) {
        next(error);
    }
};

// Get Followers
const getFollowers = async (req, res, next) => {
    try {
        const userId = req.params.id;
        const [users] = await pool.query(
            `SELECT u.id, u.username, u.avatar_url 
             FROM follows f 
             JOIN users u ON f.follower_id = u.id 
             WHERE f.following_id = ?`,
            [userId]
        );
        res.json({ status: 'success', data: users });
    } catch (error) {
        next(error);
    }
};

// Get Following
const getFollowing = async (req, res, next) => {
    try {
        const userId = req.params.id;
        const [users] = await pool.query(
            `SELECT u.id, u.username, u.avatar_url 
             FROM follows f 
             JOIN users u ON f.following_id = u.id 
             WHERE f.follower_id = ?`,
            [userId]
        );
        res.json({ status: 'success', data: users });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    getMe,
    updateMe,
    searchUsers,
    getUserProfile,
    followUser,
    unfollowUser,
    getFollowers,
    getFollowing
};
