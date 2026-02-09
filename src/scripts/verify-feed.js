const jwt = require('jsonwebtoken');
const axios = require('axios');
const dotenv = require('dotenv');

dotenv.config();

const PORT = process.env.PORT || 5001;
const API_URL = `http://localhost:${PORT}/api/v1/feed`;
const SECRET = process.env.JWT_SECRET || 'your_super_secret_jwt_key';

const generateToken = () => {
    return jwt.sign({ id: 1, username: 'test_user' }, SECRET, { expiresIn: '1h' });
};

const testFeed = async () => {
    try {
        const token = generateToken();
        const headers = { Authorization: `Bearer ${token}` };

        // 1. First Page
        console.log('📄 Requesting Page 1 (Limit 2)...');
        const res1 = await axios.get(`${API_URL}?limit=2`, { headers });
        console.log(`✅ Page 1: Got ${res1.data.results} items.`);
        const cursor = res1.data.next_cursor;

        console.log('👉 Next Cursor:', cursor);

        if (cursor) {
            // 2. Second Page using Cursor
            console.log(`📄 Requesting Page 2 (Cursor: ${cursor})...`);
            const res2 = await axios.get(`${API_URL}?limit=2&cursor=${cursor}`, { headers });
            console.log(`✅ Page 2: Got ${res2.data.results} items.`);

            // Check for duplicates
            const ids1 = res1.data.data.map(r => r.id);
            const ids2 = res2.data.data.map(r => r.id);
            const duplicates = ids1.filter(id => ids2.includes(id));

            if (duplicates.length === 0) {
                console.log('✅ Validity Check: No duplicate reels found between pages.');
            } else {
                console.error('❌ Duplicate Error: Found duplicates:', duplicates);
            }
        }

    } catch (error) {
        if (error.response) {
            console.error('❌ API Error:', error.response.status, error.response.data);
        } else {
            console.error('❌ Request Error:', error.message);
        }
    }
};

testFeed();
