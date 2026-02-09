const axios = require('axios');
const { pool } = require('../config/db');

const BASE_URL = 'http://127.0.0.1:5001/api/v1'; // Force IPv4

// Helper to register/login user
const getAuthToken = async (username) => {
    console.log(`Registering to: ${BASE_URL}/auth/register`);
    const email = `${username}@example.com`;
    const password = 'password123';

    // Test enhanced registration
    try {
        await axios.post(`${BASE_URL} /auth/register`, {
            username,
            email,
            password,
            bio: `I am ${username} `,
            avatar_url: `http://example.com/${username}.png`
        });
    } catch (e) {
        console.error('Registration failed:', e.response ? e.response.data : e.message);
        // Ignore if already exists and login
    }

    const res = await axios.post(`${BASE_URL}/auth/login`, { email, password });
    return res.data.token;
};

const runTest = async () => {
    console.log('🚀 Starting Social Features & Registration Test...');

    // Use unique names to test registration every time
    const ts = Date.now();
    const userA = `userA_${ts}`;
    const userB = `userB_${ts}`;

    try {
        // 1. Create Users (Enhanced Registration Verification)
        const tokenA = await getAuthToken(userA);
        const tokenB = await getAuthToken(userB);
        console.log('✅ Users registered and logged in');

        const headersA = { Authorization: `Bearer ${tokenA}` };
        const headersB = { Authorization: `Bearer ${tokenB}` };

        // 2. Get User IDs and Verify Profile Fields
        const profileA = await axios.get(`${BASE_URL}/users/me`, { headers: headersA });
        const profileB = await axios.get(`${BASE_URL}/users/me`, { headers: headersB });
        const idA = profileA.data.data.id;
        const idB = profileB.data.data.id;

        if (profileA.data.data.bio !== `I am ${userA}`) throw new Error('Bio mismatch for User A');
        if (profileA.data.data.avatar_url !== `http://example.com/${userA}.png`) throw new Error('Avatar mismatch for User A');
        console.log(`✅ IDs: ${userA}=${idA}, ${userB}=${idB}`);
        console.log(`✅ Enhanced Registration Verified (Bio/Avatar saved correctly)`);

        // 3. User A Follows User B
        await axios.post(`${BASE_URL}/users/${idB}/follow`, {}, { headers: headersA });
        console.log('✅ User A followed User B');

        // 4. Verify Following List for A
        const followingA = await axios.get(`${BASE_URL}/users/${idA}/following`, { headers: headersA });
        const isFollowing = followingA.data.data.some(u => u.id === idB);
        if (!isFollowing) throw new Error('User B not found in User A following list');
        console.log('✅ User B Verified in User A following list');

        // 5. Verify Followers List for B
        const followersB = await axios.get(`${BASE_URL}/users/${idB}/followers`, { headers: headersB });
        const isFollower = followersB.data.data.some(u => u.id === idA);
        if (!isFollower) throw new Error('User A not found in User B followers list');
        console.log('✅ User A Verified in User B followers list');

        // 6. Feed Check (Mocking content)
        // User B posts a reel (requires reel setup, skipping for minimal connectivity test)
        // We verify that the feed endpoint works without error
        const feedA = await axios.get(`${BASE_URL}/feed`, { headers: headersA });
        console.log(`✅ User A Feed fetched successfully. Items: ${feedA.data.data.length}`);

        console.log('🎉 PASSED: Social Features Test Completed Successfully.');
    } catch (error) {
        console.error('❌ FAILED:', error.message);
        if (error.response) {
            console.error('Status:', error.response.status);
            console.error('Data:', JSON.stringify(error.response.data, null, 2));
        } else {
            console.error(error);
        }
    }
};

runTest();
