require('dotenv').config();
const express = require('express');
const { initDb } = require('./initDb');
const accountsRouter = require('./routes/accounts');
const paymentsRouter = require('./routes/payments');

const app = express();
const PORT = process.env.PORT || 8080;

app.use(express.json());

// Routes
app.use('/api/accounts', accountsRouter);
app.use('/api/payments', paymentsRouter);

// Health check
app.get('/health', (req, res) => res.json({ status: 'ok' }));

// Start server
async function start() {
  try {
    await initDb();
    app.listen(PORT, () => {
      console.log(`🚀 Payment server running on http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('Failed to start server:', err);
    process.exit(1);
  }
}

start();
