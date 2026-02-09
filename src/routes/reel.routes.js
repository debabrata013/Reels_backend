const express = require('express');
const reelController = require('../controllers/reel.controller');
const upload = require('../middlewares/upload.middleware');
const { verifyToken } = require('../middlewares/auth.middleware');

const router = express.Router();

// Protected Routes
router.use(verifyToken);

// Upload Reel (Single video file field named 'video')
router.post('/', upload.single('video'), reelController.uploadReel);

// Toggle Like
router.post('/:reelId/like', reelController.toggleLike);

// Comments
router.get('/:reelId/comments', reelController.getComments);
router.post('/:reelId/comments', reelController.addComment);

// Get User Reels
router.get('/user/:userId', reelController.getUserReels);

module.exports = router;
