const express = require('express');
const { query } = require('../db');

const router = express.Router();

const CALLBACK_URL = process.env.CALLBACK_URL || 'http://localhost:3000/payment/callback';

// Create payment — returns a payment link for the frontend to show as QR
router.post('/', async (req, res) => {
  try {
    const { sender_account, receiver_account, amount } = req.body;

    if (!sender_account || !receiver_account || !amount) {
      return res.status(400).json({ error: 'sender_account, receiver_account, and amount are required' });
    }
    if (amount <= 0) {
      return res.status(400).json({ error: 'amount must be positive' });
    }

    // Check sender exists and has enough balance
    const sender = await query('SELECT * FROM accounts WHERE id = $1', [sender_account]);
    if (sender.rows.length === 0) return res.status(404).json({ error: 'Sender account not found' });
    if (parseInt(sender.rows[0].balance) < amount) return res.status(400).json({ error: 'Insufficient balance' });

    // Check receiver exists
    const receiver = await query('SELECT * FROM accounts WHERE id = $1', [receiver_account]);
    if (receiver.rows.length === 0) return res.status(404).json({ error: 'Receiver account not found' });

    // Create pending transaction
    const result = await query(
      'INSERT INTO transactions (sender_account, receiver_account, amount, status) VALUES ($1, $2, $3, $4) RETURNING *',
      [sender_account, receiver_account, amount, 'pending']
    );

    const transaction = result.rows[0];
    const paymentLink = `${req.protocol}://${req.get('host')}/api/payments/${transaction.id}/confirm`;

    res.status(201).json({
      transaction,
      payment_link: paymentLink,
      message: 'Payment created. Open payment_link or scan as QR to confirm.',
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Confirm payment — called when user opens the payment link / scans QR
router.get('/:id/confirm', async (req, res) => {
  try {
    const txn = await query('SELECT * FROM transactions WHERE id = $1', [req.params.id]);
    if (txn.rows.length === 0) return res.status(404).json({ error: 'Transaction not found' });

    const transaction = txn.rows[0];
    if (transaction.status === 'completed') {
      return res.json({ message: 'Payment already completed', transaction });
    }
    if (transaction.status === 'failed') {
      return res.status(400).json({ error: 'Payment has failed' });
    }

    // Check balance again
    const sender = await query('SELECT * FROM accounts WHERE id = $1', [transaction.sender_account]);
    if (parseInt(sender.rows[0].balance) < parseInt(transaction.amount)) {
      await query("UPDATE transactions SET status = 'failed' WHERE id = $1", [transaction.id]);
      return res.status(400).json({ error: 'Insufficient balance' });
    }

    // Execute transfer
    await query('UPDATE accounts SET balance = balance - $1 WHERE id = $2', [transaction.amount, transaction.sender_account]);
    await query('UPDATE accounts SET balance = balance + $1 WHERE id = $2', [transaction.amount, transaction.receiver_account]);
    await query("UPDATE transactions SET status = 'completed' WHERE id = $1", [transaction.id]);

    const updated = await query('SELECT * FROM transactions WHERE id = $1', [req.params.id]);

    // Fire callback to frontend (best-effort, don't fail if callback is down)
    try {
      fetch(CALLBACK_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ event: 'payment_completed', transaction: updated.rows[0] }),
      }).catch((err) => console.log('Callback failed (non-critical):', err.message));
    } catch (e) {
      console.log('Callback error (non-critical):', e.message);
    }

    res.json({ message: 'Payment successful', transaction: updated.rows[0] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get payment details
router.get('/:id', async (req, res) => {
  try {
    const result = await query('SELECT * FROM transactions WHERE id = $1', [req.params.id]);
    if (result.rows.length === 0) return res.status(404).json({ error: 'Transaction not found' });
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
