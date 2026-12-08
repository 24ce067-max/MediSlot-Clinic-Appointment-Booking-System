require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const Doctor = require('./models/Doctor');
const User = require('./models/User');

const seedData = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('Connected to MongoDB for seeding...');

    await Doctor.deleteMany({});
    const doctors = await Doctor.insertMany([
      {
        name: 'Dr. Ananya Sharma',
        specialization: 'Cardiology',
        consultationFee: 800,
        isAvailable: true,
      },
      {
        name: 'Dr. Rohan Patel',
        specialization: 'Dermatology',
        consultationFee: 500,
        isAvailable: true,
      },
      {
        name: 'Dr. Meera Nair',
        specialization: 'Orthopedics',
        consultationFee: 700,
        isAvailable: true,
      },
      {
        name: 'Dr. Vikram Desai',
        specialization: 'Neurology',
        consultationFee: 1200,
        isAvailable: false,
      },
    ]);
    console.log(`Seeded ${doctors.length} doctors (including 1 unavailable).`);

    // Seed a default doctor login account and patient login account if not present
    const hashedPassword = await bcrypt.hash('password123', 10);

    await User.findOneAndUpdate(
      { email: 'doctor@medislot.com' },
      {
        name: 'Dr. Ananya Sharma',
        email: 'doctor@medislot.com',
        password: hashedPassword,
        phone: '9876543210',
        role: 'doctor',
      },
      { upsert: true, new: true }
    );

    await User.findOneAndUpdate(
      { email: 'patient@medislot.com' },
      {
        name: 'Aarav Mehta',
        email: 'patient@medislot.com',
        password: hashedPassword,
        phone: '9123456789',
        role: 'patient',
      },
      { upsert: true, new: true }
    );

    console.log('Seeded default accounts:');
    console.log('  Doctor  -> doctor@medislot.com / password123');
    console.log('  Patient -> patient@medislot.com / password123');
    process.exit(0);
  } catch (err) {
    console.error('Seed failed:', err.message);
    process.exit(1);
  }
};

seedData();
