const eventService = require('../services/event.service');

const postEvent = async (req, res, next) => {
    try {
        const userId = req.user.id; // From auth middleware
        const { reel_id, event_type, watch_time, metadata } = req.body;

        // Basic Validation
        if (!reel_id || !event_type) {
            return res.status(400).json({
                status: 'error',
                message: 'reel_id and event_type are required.',
            });
        }

        const validEventTypes = ['view', 'like', 'skip', 'rewatch', 'share'];
        if (!validEventTypes.includes(event_type)) {
            return res.status(400).json({
                status: 'error',
                message: `Invalid event_type. Must be one of: ${validEventTypes.join(', ')}`,
            });
        }

        // Call Service
        // Note: In a queued system, we wouldn't await the insertion.
        // We would push to queue and respond immediately.
        await eventService.logEvent({
            userId,
            reelId: reel_id,
            eventType: event_type,
            watchTime: watch_time,
            metadata,
        });

        res.status(201).json({
            status: 'success',
            message: 'Event logged successfully',
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    postEvent,
};
