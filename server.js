const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
require('dotenv').config();

// Importing the middlewares and models
const auth = require('./payment-service/middlewares/auth');
const rateLimiter = require('./payment-service/middlewares/rateLimiter');
const Transaction = require('./payment-service/models/Transaction');

const app = express();

// Middleware Setup
app.use(cors());
app.use(express.json());
app.use(rateLimiter);

// --- DATABASE BYPASS START ---
// We are commenting this out so the app runs without a local MongoDB
/*
mongoose.connect(process.env.MONGO_URI)
    .then(() => console.log('MongoDB Connected successfully'))
    .catch(err => console.error('MongoDB Connection Error:', err));
*/
// --- DATABASE BYPASS END ---

// Home Route (To view in your browser)
app.get('/', (req, res) => {
    res.send('<h1>Payment App Server is Running!</h1><p>Visit /api/pay to test the secure route.</p>');
});

// Secure Payment Route Example
app.post('/api/pay', auth, async (req, res) => {
    try {
        res.status(200).json({ message: "Payment endpoint is secure and active" });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});