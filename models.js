const mongoose = require('mongoose');
const { Schema } = mongoose;
const User = mongoose.model('User', new Schema({
  name: String, email: { type: String, unique: true, lowercase: true, required: true },
  phone: String, passwordHash: String,
  role: { type: String, enum: ['customer', 'architect', 'admin'], default: 'customer' },
}, { timestamps: true }));
const Project = mongoose.model('Project', new Schema({
  user: { type: Schema.Types.ObjectId, ref: 'User', index: true },
  name: String, clientName: String, details: String, rooms: [String],
}, { timestamps: true }));
const Design = mongoose.model('Design', new Schema({
  configId: { type: String, unique: true, index: true },
  user: { type: Schema.Types.ObjectId, ref: 'User' },
  project: { type: Schema.Types.ObjectId, ref: 'Project' },
  room: String, name: String, customerName: String, config: Schema.Types.Mixed,
}, { timestamps: true }));
const Enquiry = mongoose.model('Enquiry', new Schema({
  user: { type: Schema.Types.ObjectId, ref: 'User' },
  type: { type: String, default: 'quote' }, name: String, phone: String, email: String, city: String,
  projectType: String, series: String, configId: String, projectId: String, message: String,
  status: { type: String, enum: ['New', 'Contacted', 'Quoted', 'Closed'], default: 'New' },
}, { timestamps: true }));
const Setting = mongoose.model('Setting', new Schema({ key: { type: String, unique: true }, value: Schema.Types.Mixed }, { minimize: false }));
module.exports = { User, Project, Design, Enquiry, Setting };
