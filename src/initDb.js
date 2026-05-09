const { query } = require('./db');

async function initDb() {
  await query(`
    CREATE TABLE IF NOT EXISTS accounts (
      id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      name       VARCHAR(255) NOT NULL,
      balance    BIGINT NOT NULL DEFAULT 0,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );
  `);

  await query(`
    CREATE TABLE IF NOT EXISTS transactions (
      id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      sender_account   UUID REFERENCES accounts(id),
      receiver_account UUID REFERENCES accounts(id),
      amount           BIGINT NOT NULL,
      status           VARCHAR(20) DEFAULT 'pending',
      created_at       TIMESTAMPTZ DEFAULT NOW()
    );
  `);

  console.log('✅ Database tables initialized');
}

module.exports = { initDb };
