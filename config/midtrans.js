const midtransClient = require('midtrans-client');
require('dotenv').config();

const MIDTRANS_SERVER_KEY = process.env.MIDTRANS_SERVER_KEY || 'Mid-server-QA2fUumeGUn7usXu_-Ge1mEM';
const MIDTRANS_CLIENT_KEY = process.env.MIDTRANS_CLIENT_KEY || 'Mid-client-yI0cfmgA7BUCf4Rm';

const snap = new midtransClient.Snap({
    isProduction: false,
    serverKey: MIDTRANS_SERVER_KEY,
    clientKey: MIDTRANS_CLIENT_KEY
});

module.exports = { snap, MIDTRANS_SERVER_KEY, MIDTRANS_CLIENT_KEY };
