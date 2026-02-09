const express = require('express');
const authMiddleware = require('../middlewares/auth.middleware');
const userController = require('../controllers/user.controller');

const router = express.Router();

// Search Users
router.get('/search', authMiddleware.verifyToken, userController.searchUsers);

// Get Current User Profile
router.get('/me', authMiddleware.verifyToken, userController.getMe);

// Update Current User Profile
router.put('/me', authMiddleware.verifyToken, userController.updateMe);

// Get Specific User Profile
router.get('/:id', authMiddleware.verifyToken, userController.getUserProfile);

// Follow Actions
router.post('/:id/follow', authMiddleware.verifyToken, userController.followUser);
router.delete('/:id/follow', authMiddleware.verifyToken, userController.unfollowUser);

// Network Lists
router.get('/:id/followers', authMiddleware.verifyToken, userController.getFollowers);
router.get('/:id/following', authMiddleware.verifyToken, userController.getFollowing);

module.exports = router;
