const { pool } = require('../src/config/db');
const contextService = require('../src/services/context.service');
const eventService = require('../src/services/event.service');

async function verifyContextUpdate() {
    try {
        console.log('Starting context verification...');

        // Use a test user ID (e.g., 1 if it exists)
        // Check for existing user first
        const [users] = await pool.query('SELECT id FROM users LIMIT 1');
        if (users.length === 0) {
            console.log('No users found. Cannot verify context implementation.');
            process.exit(0);
        }
        const userId = users[0].id;

        // Check initial context state
        const [initialContext] = await pool.query('SELECT total_reels_watched, last_active_at FROM user_context WHERE user_id = ?', [userId]);
        console.log('Initial Context:', initialContext[0] || 'None');

        // Log a test event
        console.log(`Logging 'view' event for user ${userId}...`);
        // Find a reel ID
        const [reels] = await pool.query('SELECT id FROM reels LIMIT 1');
        if (reels.length === 0) {
            console.log('No reels found. creating dummy reel or skipping.');
            // Assuming validation needs reelId
            // Skipping for now if no reel, but likely there are reels.
        }
        const reelId = reels[0]?.id || 1;

        await eventService.logEvent({
            userId,
            reelId,
            eventType: 'view',
            watchTime: 10,
            metadata: { source: 'verification_script' }
        });

        // Wait for async context build (it's fire-and-forget in service, so we need a small delay)
        console.log('Waiting for async context update...');
        await new Promise(resolve => setTimeout(resolve, 2000));

        // Check updated context
        const [updatedContext] = await pool.query('SELECT total_reels_watched, last_active_at FROM user_context WHERE user_id = ?', [userId]);
        console.log('Updated Context:', updatedContext[0] || 'None');

        if (updatedContext.length > 0) {
            console.log('✅ verification successful: Context entry exists.');
        } else {
            console.error('❌ verification failed: Context entry not created.');
        }

        process.exit(0);
    } catch (error) {
        console.error('❌ Verification Error:', error);
        process.exit(1);
    }
}

verifyContextUpdate();
