const express = require('express');
const authController = require('../controllers/auth.controller');

const imageUpload = require('../middlewares/image.upload.middleware');

const router = express.Router();

router.post('/register', imageUpload.single('avatar'), authController.register);
router.post('/login', authController.login);

module.exports = router;
