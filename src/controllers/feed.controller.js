const feedService = require('../services/feed.service');

const getFeed = async (req, res, next) => {
    try {
        const userId = req.user.id;
        const limit = parseInt(req.query.limit) || 10;
        const cursor = req.query.cursor || null;

        const { data, next_cursor, has_more } = await feedService.getFeed(userId, limit, cursor);

        res.status(200).json({
            status: 'success',
            results: data.length,
            next_cursor,
            has_more,
            data
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    getFeed
};
