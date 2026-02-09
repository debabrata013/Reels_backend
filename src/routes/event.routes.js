const express = require('express');
const eventController = require('../controllers/event.controller');
const { verifyToken } = require('../middlewares/auth.middleware');

const router = express.Router();

// Apply auth middleware to all event routes
router.use(verifyToken);

router.post('/', eventController.postEvent);

module.exports = router;
