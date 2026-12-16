const path = require('path');
const crypto = require('crypto');
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
require('dotenv').config({ path: path.join(__dirname, '.env') });

const Court = require('./models/Court');
const Booking = require('./models/Booking');
const User = require('./models/User');

const app = express();
const PORT = process.env.PORT || 5000;
const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/alex_courts';

app.use(cors());
app.use(express.json());

const frontendPath = path.join(__dirname, '..', 'frontend');

app.get('/', (req, res) => {
  res.sendFile(path.join(frontendPath, 'login.html'));
});

app.use(express.static(frontendPath));

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function hashPassword(password) {
  return crypto.createHash('sha256').update(password).digest('hex');
}

function requireAdmin(req, res, next) {
  const role = req.headers['x-user-role'];
  if (role !== 'admin') {
    return res.status(403).json({ error: 'Access denied: Admin privileges required.' });
  }
  next();
}

// POST /api/auth/register
app.post('/api/auth/register', async (req, res) => {
  try {
    const { name, email, phone, password } = req.body;
    if (!name || !email || !phone || !password) {
      return res.status(400).json({ error: 'All fields (name, email, phone, password) are required.' });
    }

    const existing = await User.findOne({ email: email.toLowerCase().trim() });
    if (existing) {
      return res.status(409).json({ error: 'This email is already registered.' });
    }

    const user = await User.create({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      phone: phone.trim(),
      password: hashPassword(password),
      role: 'user',
    });

    return res.status(201).json({
      id: user._id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      role: user.role,
    });
  } catch (err) {
    return res.status(500).json({ error: 'Registration failed', details: err.message });
  }
});

// POST /api/auth/login
app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() });
    if (!user || user.password !== hashPassword(password)) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    return res.status(200).json({
      id: user._id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      role: user.role,
    });
  } catch (err) {
    return res.status(500).json({ error: 'Login failed', details: err.message });
  }
});

// GET /api/courts?sport=&area=&type=
app.get('/api/courts', async (req, res) => {
  try {
    const { sport, area, type } = req.query;
    const filter = {};

    if (sport && sport.trim()) {
      filter.sport = new RegExp(`^${escapeRegex(sport.trim())}$`, 'i');
    }
    if (area && area.trim()) {
      filter.area = new RegExp(`^${escapeRegex(area.trim())}$`, 'i');
    }
    if (type && type.trim()) {
      filter.type = new RegExp(escapeRegex(type.trim()), 'i');
    }

    const courts = await Court.find(filter).sort({ createdAt: 1 });
    return res.status(200).json(courts);
  } catch (err) {
    return res.status(500).json({ error: 'Failed to fetch courts', details: err.message });
  }
});

// GET /api/courts/:id
app.get('/api/courts/:id', async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) {
    return res.status(400).json({ error: 'Invalid court ID format' });
  }

  try {
    const court = await Court.findById(id);
    if (!court) {
      return res.status(404).json({ error: 'Court not found' });
    }
    return res.status(200).json(court);
  } catch (err) {
    return res.status(500).json({ error: 'Failed to fetch court', details: err.message });
  }
});

// POST /api/courts (Admin Only)
app.post('/api/courts', requireAdmin, async (req, res) => {
  try {
    const { name, sport, area, address, type, pricePerHour, images } = req.body;

    if (
      !name ||
      !sport ||
      !area ||
      !address ||
      !type ||
      pricePerHour === undefined ||
      pricePerHour === null ||
      !Array.isArray(images) ||
      images.length === 0
    ) {
      return res.status(400).json({
        error: 'Missing required fields: name, sport, area, address, type, pricePerHour, and a non-empty images array are required',
      });
    }

    const court = await Court.create(req.body);
    return res.status(201).json(court);
  } catch (err) {
    if (err.name === 'ValidationError' || err.name === 'CastError') {
      return res.status(400).json({ error: err.message });
    }
    return res.status(500).json({ error: 'Failed to create court', details: err.message });
  }
});

// PUT /api/courts/:id (Admin Only)
app.put('/api/courts/:id', requireAdmin, async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) {
    return res.status(400).json({ error: 'Invalid court ID format' });
  }

  try {
    const updatedCourt = await Court.findByIdAndUpdate(id, req.body, {
      new: true,
      runValidators: true,
    });

    if (!updatedCourt) {
      return res.status(404).json({ error: 'Court not found' });
    }
    return res.status(200).json(updatedCourt);
  } catch (err) {
    if (err.name === 'ValidationError' || err.name === 'CastError') {
      return res.status(400).json({ error: err.message });
    }
    return res.status(500).json({ error: 'Failed to update court', details: err.message });
  }
});

// DELETE /api/courts/:id (Admin Only)
app.delete('/api/courts/:id', requireAdmin, async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) {
    return res.status(400).json({ error: 'Invalid court ID format' });
  }

  try {
    const deletedCourt = await Court.findByIdAndDelete(id);
    if (!deletedCourt) {
      return res.status(404).json({ error: 'Court not found' });
    }
    return res.status(200).json({ message: 'Court deleted successfully', court: deletedCourt });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to delete court', details: err.message });
  }
});

// GET /api/bookings (supports ?userId=... or ?phone=... for My Bookings)
app.get('/api/bookings', async (req, res) => {
  try {
    const { userId, phone } = req.query;
    const filter = {};

    if (userId && mongoose.isValidObjectId(userId) && phone) {
      filter.$or = [{ userId }, { phone: phone.trim() }];
    } else if (userId && mongoose.isValidObjectId(userId)) {
      filter.userId = userId;
    } else if (phone) {
      filter.phone = phone.trim();
    }

    const bookings = await Booking.find(filter)
      .populate('courtId')
      .sort({ createdAt: -1 });
    return res.status(200).json(bookings);
  } catch (err) {
    return res.status(500).json({ error: 'Failed to fetch bookings', details: err.message });
  }
});

// POST /api/bookings
app.post('/api/bookings', async (req, res) => {
  try {
    const { courtId, userId, pitchType, playerName, phone, date, timeSlot, hours } = req.body;

    if (!courtId || !playerName || !phone || !date || !timeSlot) {
      return res.status(400).json({
        error: 'Missing required fields: courtId, playerName, phone, date, and timeSlot are required',
      });
    }

    if (!mongoose.isValidObjectId(courtId)) {
      return res.status(400).json({ error: 'Invalid courtId format' });
    }

    const court = await Court.findById(courtId);
    if (!court) {
      return res.status(404).json({ error: 'Referenced court not found' });
    }

    const duration = hours !== undefined ? Number(hours) : 2;
    const startHour = parseInt(timeSlot.split(':')[0], 10);

    if (Number.isNaN(startHour) || startHour < 0 || startHour > 22 || startHour % 2 !== 0) {
      return res.status(400).json({
        error: 'Bookings must start on even hours only (e.g., 00:00, 02:00, 04:00...).',
      });
    }

    if (![2, 4, 6, 8].includes(duration)) {
      return res.status(400).json({
        error: 'Booking duration must be 2, 4, 6, or 8 hours only.',
      });
    }

    if (startHour + duration > 24) {
      return res.status(400).json({
        error: `Booking exceeds end of day (24:00). For ${duration} hrs, latest start time is ${String(24 - duration).padStart(2, '0')}:00.`,
      });
    }

    const [year, month, day] = date.split('-').map(Number);
    const slotDateTime = new Date(year, month - 1, day, startHour, 0, 0);
    if (slotDateTime <= new Date()) {
      return res.status(400).json({
        error: 'Cannot book a date or time slot in the past. Please choose a future slot.',
      });
    }

    // Only check active (confirmed) bookings for overlap
    const normalizedPitch = (pitchType || court.type || 'Standard').trim();
    const existingBookings = await Booking.find({
      courtId,
      date,
      pitchType: normalizedPitch,
      status: { $ne: 'cancelled' },
    });

    const requestedHours = [];
    for (let i = 0; i < duration; i++) {
      requestedHours.push(startHour + i);
    }

    for (const existing of existingBookings) {
      const existingStart = parseInt(existing.timeSlot.split(':')[0], 10);
      const existingDuration = existing.hours || 2;
      for (let j = 0; j < existingDuration; j++) {
        const bookedHour = existingStart + j;
        if (requestedHours.includes(bookedHour)) {
          return res.status(409).json({
            error: `Sorry, this time slot (${timeSlot} for ${duration} hrs) overlaps with an existing booking! Please choose another time.`,
          });
        }
      }
    }

    const validUserId = userId && mongoose.isValidObjectId(userId) ? userId : null;

    const booking = await Booking.create({
      courtId,
      userId: validUserId,
      pitchType: normalizedPitch,
      playerName,
      phone,
      date,
      timeSlot,
      hours: duration,
      status: 'confirmed',
    });

    return res.status(201).json(booking);
  } catch (err) {
    if (err.name === 'ValidationError' || err.name === 'CastError') {
      return res.status(400).json({ error: err.message });
    }
    return res.status(500).json({ error: 'Failed to create booking', details: err.message });
  }
});

// PATCH /api/bookings/:id/cancel (User cancels their booking with a required reason)
app.patch('/api/bookings/:id/cancel', async (req, res) => {
  const { id } = req.params;
  const { reason } = req.body;

  if (!mongoose.isValidObjectId(id)) {
    return res.status(400).json({ error: 'Invalid booking ID format' });
  }

  if (!reason || !reason.trim()) {
    return res.status(400).json({ error: 'Cancellation reason is required.' });
  }

  try {
    const booking = await Booking.findById(id);
    if (!booking) {
      return res.status(404).json({ error: 'Booking not found' });
    }

    if (booking.status === 'cancelled') {
      return res.status(400).json({ error: 'This booking is already cancelled.' });
    }

    booking.status = 'cancelled';
    booking.cancellationReason = reason.trim();
    await booking.save();

    return res.status(200).json({ message: 'Booking cancelled successfully.', booking });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to cancel booking', details: err.message });
  }
});

// DELETE /api/bookings/:id (Admin Only)
app.delete('/api/bookings/:id', requireAdmin, async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) {
    return res.status(400).json({ error: 'Invalid booking ID format' });
  }

  try {
    const deletedBooking = await Booking.findByIdAndDelete(id);
    if (!deletedBooking) {
      return res.status(404).json({ error: 'Booking not found' });
    }
    return res.status(200).json({ message: 'Booking deleted successfully', booking: deletedBooking });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to delete booking', details: err.message });
  }
});

async function startServer() {
  try {
    await mongoose.connect(MONGO_URI);
    console.log(`Connected to MongoDB at ${MONGO_URI}`);
    app.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('Failed to connect to MongoDB:', err);
    process.exit(1);
  }
}

startServer();
