const { pool } = require('../config/db');
const contextService = require('./context.service');

/**
 * Logs a user interaction event.
 *
 * @param {Object} eventData
 * @param {number} eventData.userId - User performing the action
 * @param {number} eventData.reelId - Target reel
 * @param {string} eventData.eventType - 'view', 'like', 'skip', etc.
 * @param {number} eventData.watchTime - Duration in seconds
 * @param {Object} eventData.metadata - Optional extra data (device, session)
 */
const logEvent = async ({ userId, reelId, eventType, watchTime = 0, metadata = {} }) => {
    // In a high-scale system, this function would push to a message queue (e.g., RabbitMQ, Kafka, BullMQ).
    // For this MVP, we insert directly into the append-only `user_events` table.

    const query = `
    INSERT INTO user_events (user_id, reel_id, event_type, watch_time_seconds, metadata)
    VALUES (?, ?, ?, ?, ?)
  `;

    // Provide default values
    const safeWatchTime = watchTime || 0;
    const safeMetadata = JSON.stringify(metadata);

    try {
        const [result] = await pool.execute(query, [
            userId,
            reelId,
            eventType,
            safeWatchTime,
            safeMetadata
        ]);

        // Trigger Context Update (Fire and Forget for now, or await if critical)
        // In production, this should be done by a worker consuming the event queue.
        contextService.buildUserContext(userId).catch(err =>
            console.error(`[EventService] Failed to update context for user ${userId}:`, err)
        );

        return result.insertId;
    } catch (error) {
        console.error(`[EventService] Error logging event: ${error.message}`);
        throw error;
    }
};

module.exports = {
    logEvent,
};
