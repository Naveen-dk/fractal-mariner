const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  email: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    lowercase: true,
  },
  passwordHash: {
    type: String,
    required: true,
  },
  stripeCustomerId: {
    type: String,
    // Used to optionally store payment methods without ever touching card data
  },
}, { timestamps: true });

module.exports = mongoose.model('User', userSchema);
