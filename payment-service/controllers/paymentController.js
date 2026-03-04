const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
const Transaction = require('../models/Transaction');
const Wallet = require('../models/Wallet');

/**
 * Creates a Stripe Payment Intent
 * Incorporates Idempotency to handle duplicate "Pay" button clicks seamlessly
 */
exports.createPaymentIntent = async (req, res) => {
    try {
        const { amount, currency, idempotencyKey } = req.body;
        const userId = req.user.id;

        if (!amount || !idempotencyKey) {
            return res.status(400).json({ error: 'Amount and idempotencyKey are required.' });
        }

        // 1. Check if transaction with this idempotency key already exists for user
        let transaction = await Transaction.findOne({ idempotencyKey, user: userId });

        if (transaction) {
            // If payment already succeeded, reject the new intent
            if (transaction.status === 'succeeded') {
                return res.status(400).json({ error: 'Transaction already completed.' });
            }
            // If it's pending, return the existing clientSecret so client can resume seamlessly
            return res.status(200).json({
                clientSecret: transaction.stripeClientSecret,
                transactionId: transaction._id,
                status: transaction.status
            });
        }

        // 2. Create the Stripe Payment Intent locally and on Stripe
        // Pass idempotencyKey to Stripe API to ensure provider-level idempotency
        const paymentIntent = await stripe.paymentIntents.create({
            amount: Math.round(amount * 100), // Stripe expects amounts in cents
            currency: currency || 'usd',
            metadata: {
                userId: userId.toString(),
                idempotencyKey
            }
        }, {
            idempotencyKey // Guarantee idempotency via Stripe
        });

        // 3. Save the new pending transaction locally
        transaction = new Transaction({
            user: userId,
            amount,
            currency: currency || 'usd',
            status: 'pending',
            stripePaymentIntentId: paymentIntent.id,
            stripeClientSecret: paymentIntent.client_secret,
            idempotencyKey
        });

        await transaction.save();

        res.status(200).json({
            clientSecret: paymentIntent.client_secret,
            transactionId: transaction._id,
            status: transaction.status
        });
    } catch (error) {
        console.error('Create Payment Intent Error:', error);
        res.status(500).json({ error: 'Failed to initialize payment.' });
    }
};

/**
 * Robust Webhook Handler
 * Verifies the Stripe signature (Strict PCI compliance checking)
 * Handles events asynchronously allowing immediate provider acknowledgment
 */
exports.handleWebhook = async (req, res) => {
    const sig = req.headers['stripe-signature'];
    const endpointSecret = process.env.STRIPE_WEBHOOK_SECRET;

    let event;
    try {
        // Critical: req.body MUST be the raw unparsed buffer provided by express.raw()
        // This signature check verifies the event definitively originated from Stripe
        event = stripe.webhooks.constructEvent(req.body, sig, endpointSecret);
    } catch (err) {
        console.error(`⚠️ Webhook signature verification failed.`, err.message);
        return res.status(400).send(`Webhook Error: ${err.message}`);
    }

    // Acknowledge the receipt quickly (Stripe requires a fast 2xx response)
    res.status(200).json({ received: true });

    // Process asynchronously without holding up the webhook response
    processWebhookEvent(event).catch(err => {
        console.error(`Error processing webhook event -> ID: ${event.id}`, err);
    });
};

async function processWebhookEvent(event) {
    switch (event.type) {
        case 'payment_intent.succeeded': {
            const paymentIntent = event.data.object;
            await handleSuccessfulPayment(paymentIntent);
            break;
        }
        case 'payment_intent.payment_failed': {
            const paymentIntent = event.data.object;
            await handleFailedPayment(paymentIntent);
            break;
        }
        // Handle refunds, disputes, etc.
        default:
            console.log(`Unhandled event type \${event.type}`);
    }
}

async function handleSuccessfulPayment(paymentIntent) {
    const transaction = await Transaction.findOne({ stripePaymentIntentId: paymentIntent.id });

    if (!transaction || transaction.status === 'succeeded') {
        return; // Already processed or not tracked 
    }

    // Update transaction status
    transaction.status = 'succeeded';
    await transaction.save();

    // Atomically fund the wallet directly protecting against concurrent race conditions
    await Wallet.findOneAndUpdate(
        { user: transaction.user },
        { $inc: { balance: transaction.amount } },
        { upsert: true, new: true }
    );

    console.log(`Payment processed successfully for transaction ${transaction._id}`);
}

async function handleFailedPayment(paymentIntent) {
    await Transaction.findOneAndUpdate(
        { stripePaymentIntentId: paymentIntent.id },
        { status: 'failed' }
    );
    console.log(`Payment failed for intent ${paymentIntent.id}`);
}
