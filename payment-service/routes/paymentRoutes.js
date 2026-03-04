const express = require('express');
const router = express.Router();
const paymentController = require('../controllers/paymentController');
const { verifyToken } = require('../middlewares/auth');
const { paymentRateLimiter } = require('../middlewares/rateLimiter');

// 1. Webhook endpoint needs the RAW body to verify the signature (Important for PCI-DSS compliance implicitly)
router.post(
    '/webhook',
    express.raw({ type: 'application/json' }), // Parses raw body for this specific route ONLY
    paymentController.handleWebhook
);

// 2. Initialize Payment - applies auth, parsing, and rate limiting
router.post(
    '/intent',
    express.json(), // Regular json parsing
    paymentRateLimiter, // Prevent brute-force spam
    verifyToken, // Ensure JWT auth
    paymentController.createPaymentIntent
);

module.exports = router;
