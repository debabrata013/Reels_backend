const { pool } = require('../config/db');
const contextService = require('../services/context.service');

const runAggregator = async () => {
    console.log('🔄 Starting User Context Aggregator Job...');
    const start = Date.now();

    try {
        // 1. Find users active in the last 24 hours
        // (In a real system, you might use a "dirty" flag or Redis set)
        const [users] = await pool.query(`
      SELECT DISTINCT user_id 
      FROM user_events 
      WHERE created_at > NOW() - INTERVAL 1 DAY
    `);

        console.log(`Found ${users.length} active users to process.`);

        // 2. Process each user (Sequential for safety, Parallel.allLimit for speed)
        for (const user of users) {
            await contextService.buildUserContext(user.user_id);
        }

        const duration = (Date.now() - start) / 1000;
        console.log(`✅ Aggregation finished in ${duration}s.`);
        process.exit(0);

    } catch (error) {
        console.error('❌ Aggregator Job Failed:', error);
        process.exit(1);
    }
};

runAggregator();
