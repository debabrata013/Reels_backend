const jwt = require('jsonwebtoken');
const axios = require('axios');
const dotenv = require('dotenv');

dotenv.config();

// MOCK CONSTANTS
const PORT = process.env.PORT || 5001;
const API_URL = `http://localhost:${PORT}/api/v1/events`;
const SECRET = process.env.JWT_SECRET || 'your_super_secret_jwt_key';

// Mock User Token
const generateToken = () => {
    return jwt.sign({ id: 1, username: 'test_user' }, SECRET, { expiresIn: '1h' });
};

const testEventLogging = async () => {
    try {
        console.log('🔑 Generating test token...');
        const token = generateToken();
        console.log('Token generated.');

        const payload = {
            reel_id: 1,
            event_type: 'view',
            watch_time: 15,
            metadata: { device: 'iphone', source: 'feed' }
        };

        console.log(`📤 Sending POST request to ${API_URL}...`);
        const response = await axios.post(API_URL, payload, {
            headers: { Authorization: `Bearer ${token}` }
        });

        console.log('✅ Response:', response.data);
    } catch (error) {
        if (error.response) {
            console.error('❌ API Error:', error.response.status, error.response.data);
        } else {
            console.error('❌ Request Error:', error.message);
        }
    }
};

// Check if jsonwebtoken is installed first
try {
    require.resolve('jsonwebtoken');
    testEventLogging();
} catch (e) {
    console.error("❌ jsonwebtoken not installed. Please install it manually if needed, but proceeding for now.");
}
