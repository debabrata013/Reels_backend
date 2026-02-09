const axios = require('axios');
const fs = require('fs');
const FormData = require('form-data');
const path = require('path');
const dotenv = require('dotenv');

dotenv.config();

const PORT = process.env.PORT || 5001;
const API_URL = `http://localhost:${PORT}/api/v1`;

// Demo Data
const newUser = {
    username: `user_${Date.now()}`,
    email: `test_${Date.now()}@example.com`,
    password: 'securePassword123'
};

const runTest = async () => {
    try {
        // 1. Register
        console.log('👤 Registering user...');
        const regRes = await axios.post(`${API_URL}/auth/register`, newUser);
        console.log('✅ Registered:', regRes.data.user.email);

        let token = regRes.data.token;

        // 2. Login
        console.log('🔐 Logging in...');
        const loginRes = await axios.post(`${API_URL}/auth/login`, {
            email: newUser.email,
            password: newUser.password
        });
        console.log('✅ Login Successful');
        token = loginRes.data.token;

        // 3. Create Dummy Video File
        const filePath = path.join(__dirname, 'test_video.mp4');
        const buffer = Buffer.alloc(1024 * 10, 'fake video data'); // 10KB
        fs.writeFileSync(filePath, buffer);

        // 4. Upload Reel
        console.log('📤 Uploading Reel...');
        const form = new FormData();
        form.append('video', fs.createReadStream(filePath));
        form.append('caption', 'My first upload!');
        form.append('category', 'tech');
        form.append('tags', '["testing", "upload"]');

        const uploadRes = await axios.post(`${API_URL}/reels`, form, {
            headers: {
                ...form.getHeaders(),
                Authorization: `Bearer ${token}`
            }
        });

        console.log('✅ Upload Successful:', uploadRes.data.data.video_url);

        // Cleanup
        fs.unlinkSync(filePath);

    } catch (error) {
        if (error.response) {
            console.error('❌ API Error:', error.response.status, error.response.data);
        } else {
            console.error('❌ Request Error:', error.message);
        }
    }
};

runTest();
