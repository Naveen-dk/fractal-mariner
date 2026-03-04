const jwt = require('jsonwebtoken');

// Change this line:
module.exports = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    // ... rest of your code

    exports.verifyToken = (req, res, next) => {
        const authHeader = req.headers['authorization'];

        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return res.status(401).json({ error: 'Access denied. Valid token required.' });
        }

        const token = authHeader.split(' ')[1];

        try {
            const decoded = jwt.verify(token, process.env.JWT_SECRET);
            req.user = decoded; // Contains id, email, etc.
            next();
        } catch (error) {
            res.status(401).json({ error: 'Invalid or expired token.' });
        }
    }
};
