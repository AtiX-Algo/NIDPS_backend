require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const http = require('http');
const { Server } = require('socket.io');
const ThreatLog = require('./models/ThreatLog');

const app = express();
const server = http.createServer(app);

// Configure CORS to accept requests from your React Frontend (5173) and Python AI (5000)
app.use(cors({ origin: ['http://localhost:5173', 'http://localhost:5000'] }));
app.use(express.json());

// Set up Socket.io for Real-Time Dashboard Updates
const io = new Server(server, {
  cors: { origin: 'http://localhost:5173', methods: ['GET', 'POST'] }
});

io.on('connection', (socket) => {
  console.log(`[Socket] Dashboard connected: ${socket.id}`);
  socket.on('disconnect', () => console.log(`[Socket] Dashboard disconnected: ${socket.id}`));
});

// Connect to MongoDB Atlas
mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log('[MongoDB] Connected to Atlas Cloud Database'))
  .catch((err) => console.error('[MongoDB] Connection Error:', err));

// ============================================================================
// API ROUTES
// ============================================================================

// POST route: Python Flask will hit this URL when it detects a threat
app.post('/api/alerts', async (req, res) => {
  try {
    const alertData = req.body;
    
    // ADD THIS LOG to see if data arrives from Python
    console.log('\n[->] Received new alert from Flask:', alertData.attack_type);

    // 1. Save to MongoDB Atlas
    const newAlert = new ThreatLog(alertData);
    await newAlert.save();
    
    // ADD THIS LOG to confirm MongoDB saved it
    console.log('[✓] Saved to MongoDB successfully. Emitting to React...');

    // 2. Broadcast the alert instantly to the React frontend
    io.emit('new_alert', newAlert);

    res.status(201).json({ message: 'Alert logged and broadcasted successfully', data: newAlert });
  } catch (error) {
    console.error('\n[Error] Failed to log alert:', error.message);
    res.status(500).json({ error: 'Failed to process alert' });
  }
});

// GET route: For the React Dashboard to load historical data on startup
app.get('/api/alerts/history', async (req, res) => {
  try {
    // Fetch the 50 most recent alerts, sorted newest first
    const alerts = await ThreatLog.find().sort({ timestamp: -1 }).limit(50);
    res.status(200).json(alerts);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch history' });
  }
});

// DELETE route: Purge all logs from the MongoDB Database
app.delete('/api/alerts', async (req, res) => {
  try {
    // Delete all records in the collection
    await ThreatLog.deleteMany({});
    
    // Broadcast a special event to tell all connected dashboards to clear their screens
    io.emit('system_reset');
    
    console.log('[System] Database successfully purged.');
    res.status(200).json({ message: 'Database cleared successfully' });
  } catch (error) {
    console.error('[Error] Failed to clear database:', error);
    res.status(500).json({ error: 'Failed to clear database' });
  }
});

// Start the Server
const PORT = process.env.PORT || 4000;
server.listen(PORT, () => {
  console.log(`\n=========================================`);
  console.log(`NIDPS Router Node Online on Port ${PORT}`);
  console.log(`=========================================\n`);
});