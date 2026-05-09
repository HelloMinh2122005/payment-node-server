const express = require('express');
const { query } = require('../db');

const router = express.Router();

// Create account
router.post('/', async (req, res) => {
  try {
    const { name, balance } = req.body;
    if (!name) return res.status(400).json({ error: 'name is required' });

    const result = await query(
      'INSERT INTO accounts (name, balance) VALUES ($1, $2) RETURNING *',
      [name, balance || 0]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// List all accounts
router.get('/', async (req, res) => {
  try {
    const result = await query('SELECT * FROM accounts ORDER BY created_at DESC');
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get account details
router.get('/:id', async (req, res) => {
  try {
    const result = await query('SELECT * FROM accounts WHERE id = $1', [req.params.id]);
    if (result.rows.length === 0) return res.status(404).json({ error: 'Account not found' });
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get account balance
router.get('/:id/balance', async (req, res) => {
  try {
    const result = await query('SELECT id, name, balance FROM accounts WHERE id = $1', [req.params.id]);
    if (result.rows.length === 0) return res.status(404).json({ error: 'Account not found' });
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get transaction history for an account
router.get('/:id/transactions', async (req, res) => {
  try {
    const result = await query(
      `SELECT * FROM transactions 
       WHERE sender_account = $1 OR receiver_account = $1 
       ORDER BY created_at DESC`,
      [req.params.id]
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
