const express = require('express');
const feedController = require('../controllers/feed.controller');
const { verifyToken } = require('../middlewares/auth.middleware');

const router = express.Router();

router.use(verifyToken);

router.get('/', feedController.getFeed);

module.exports = router;
