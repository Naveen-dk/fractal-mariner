const mongoose = require('mongoose');

const transactionSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    amount: {
        type: Number,
        required: true
    },
    currency: {
        type: String,
        default: 'usd'
    },
    status: {
        type: String,
        enum: ['pending', 'succeeded', 'failed', 'refunded'],
        default: 'pending'
    },
    stripePaymentIntentId: {
        type: String,
        required: true,
        unique: true // Ensure 1:1 mapping with provider
    },
    stripeClientSecret: {
        type: String
    },
    idempotencyKey: {
        type: String,
        required: true,
        // Index this properly. Together with user, it prevents double charges on concurrent clicks
        index: true
    }
}, { timestamps: true });

// Compound index to ensure uniqueness of idempotency key per user
transactionSchema.index({ user: 1, idempotencyKey: 1 }, { unique: true });

module.exports = mongoose.model('Transaction', transactionSchema);
