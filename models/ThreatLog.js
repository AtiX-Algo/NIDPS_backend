const mongoose = require('mongoose');

const threatLogSchema = new mongoose.Schema({
  timestamp: { type: Date, default: Date.now },
  source_ip: { type: String, default: "Unknown" },
  engine: { type: String, required: true }, // 'DNS_Layer' or 'Flow_Layer'
  status: { type: String, required: true },
  attack_type: { type: String, required: true }, // e.g., 'Volt Typhoon', 'Normal'
  confidence_score: { type: Number, required: true },
  anomaly_mse: { type: Number },
  action_taken: { type: String, enum: ['Monitored', 'Blocked', 'Quarantined'] }
});

module.exports = mongoose.model('ThreatLog', threatLogSchema);