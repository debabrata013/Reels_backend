const getHealth = (req, res) => {
    res.status(200).json({
        status: 'success',
        message: 'Server is healthy and running 🚀',
        timestamp: new Date().toISOString(),
        uptime: process.uptime()
    });
};

module.exports = {
    getHealth
};
