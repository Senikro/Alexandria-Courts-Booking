const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const mongoose = require('mongoose');
require('dotenv').config({ path: path.join(__dirname, '.env') });

const Court = require('./models/Court');
const User = require('./models/User');

const ROOT_DIR = path.join(__dirname, '..');
const FRONTEND_DIR = path.join(ROOT_DIR, 'frontend');

function hashPassword(password) {
  return crypto.createHash('sha256').update(password).digest('hex');
}

const CLEAN_LOCATION_MAP = {
  // Football courts
  'football-1': {
    name: 'Porto Sports',
    area: 'Al-Soyouf',
    address: 'Al-Soyouf Qebly (Ezbet Derbala), Second Montazah District, Alexandria',
  },
  'football-2': {
    name: 'Mla3eb El 7arifa',
    area: 'Sidi Beshr',
    address: '30th Street, Next to Nile Hospital, Alexandria',
  },
  'football-3': {
    name: 'Liverpool',
    area: 'Al-Raml',
    address: 'Mostafa Kamel Street, In Front of Al-Bahariya & El-Shamy Mosque, Alexandria',
  },
  'football-4': {
    name: 'Alex Sport',
    area: 'Al-Soyouf',
    address: 'Mostafa Kamel Street, Al-Soyouf, In Front of Carrefour City Light, Alexandria',
  },
  'football-5': {
    name: 'Setia',
    area: 'Smouha',
    address: 'Ramadan Mohamed Awad Street, Ezbet Saad, In Front of Faculty of Computers, Sidi Gaber, Alexandria',
  },
  'football-6': {
    name: 'Juventus',
    area: 'Montazah',
    address: 'El-Amarwa Bridge, Before Third Montazah Police Station, El-Qasem Street, Alexandria',
  },
  'football-7': {
    name: 'Club of Rome',
    area: 'Al-Soyouf',
    address: 'Al-Soyouf Qebly (Ezbet Derbala), Second Montazah District, Alexandria',
  },
  'football-8': {
    name: 'Green Plaza Sports Complex',
    area: 'Smouha',
    address: 'Green Plaza Mall, Ezbet El-Nozha, Sidi Gaber District, Alexandria',
  },
  'football-9': {
    name: 'Maracana Academy',
    area: 'Al-Soyouf',
    address: 'El-Qasem Street, Al-Soyouf Qebly (Ezbet Derbala), Third Montazah District, Alexandria',
  },
  'football-10': {
    name: 'Sidi Bishr Sports Club Stadium',
    area: 'Sidi Beshr',
    address: 'Next to El-Libi Cafe, Mohamed Naguib Street, off El-Issawy Street, Sidi Beshr Bahary, Alexandria',
  },

  // Padel courts
  'padel-1': {
    name: 'Padel Park',
    area: 'Moharam Bek',
    address: 'Abis, Moharam Bek, Next to Elite Hospital, Alexandria',
  },
  'padel-2': {
    name: 'Padel Square',
    area: 'Abis',
    address: 'First Street on the Right After Abis Bridge, In Front of El-Horreya School, Alexandria',
  },
  'padel-3': {
    name: 'Padelbox',
    area: 'Abis',
    address: 'Alexandria Agricultural Road, Abis, Second Al-Raml District, Alexandria',
  },
  'padel-4': {
    name: 'SR Padel Alexandria',
    area: 'Khurshid',
    address: 'Near FOC Factory Of Champions, Agricultural Road, Khurshid, Alexandria 21515',
  },
  'padel-5': {
    name: 'WePadel Complex',
    area: 'Al-Raml',
    address: 'El-Mahmoudia Axis, Zarabana & El-Hamam, Second Al-Raml District, Alexandria',
  },
  'padel-6': {
    name: 'Padel Spot',
    area: 'Abis',
    address: 'Agricultural Road, Next to Gold\'s Gym, Alexandria',
  },
  'padel-7': {
    name: 'Smash Zone Padel Egypt',
    area: 'Abis',
    address: 'Under Abis 6 Bridge, Alexandria Agricultural Road, Alexandria',
  },
  'padel-8': {
    name: 'The Hit Padel',
    area: 'Khurshid',
    address: 'Alexandria Agricultural Road, Khurshid El-Qebliya, Second Al-Raml District, Alexandria',
  },
  'padel-9': {
    name: 'Viva Padel Egypt',
    area: 'Abis',
    address: 'Under Abis Bridge, Alexandria',
  },
  'padel-10': {
    name: 'The Arc Hub',
    area: 'Khurshid',
    address: 'In Front of New Smouha, Ezbet Abu Malek, Ring Road, Khurshid El-Qebliya, Second Al-Raml District, Alexandria',
  },
};

function translateType(rawType, secondPrice) {
  const normalized = rawType.trim().toLowerCase();
  let baseType;

  if (normalized.includes('خماسي') && normalized.includes('سباعي')) {
    baseType = '5v5 & 7v7';
  } else if (normalized.includes('خماسي')) {
    baseType = '5v5';
  } else if (normalized.includes('سباعي')) {
    baseType = '7v7';
  } else if (normalized.includes('padel')) {
    baseType = 'Padel';
  } else {
    baseType = rawType.trim();
  }

  if (secondPrice) {
    return `${baseType} (${secondPrice} EGP)`;
  }
  return baseType;
}

function parsePrice(rawPrice) {
  const parts = rawPrice
    .split('/')
    .map((part) => parseFloat(part.replace(/[^\d.]/g, '')))
    .filter((num) => !Number.isNaN(num));

  return {
    pricePerHour: parts[0] || 0,
    secondPrice: parts.length > 1 ? parts[1] : null,
  };
}

function normalizeAmenity(rawAmenity) {
  const trimmed = rawAmenity.trim();
  if (!trimmed) return null;

  const lower = trimmed.toLowerCase();
  const dictionary = {
    'kids friendly': 'Kids Friendly',
    'free wifi': 'Free Wi-Fi',
    'free wi-fi': 'Free Wi-Fi',
    'cafe available': 'Cafe Available',
    'cafe': 'Cafe',
    'parking': 'Parking',
    'upgraded fields': 'Upgraded Fields',
    'upgraded courts': 'Upgraded Courts',
    'good lighting': 'Good Lighting',
    'free balls': 'Free Balls',
    'hyper market': 'Hypermarket',
    'koshk available': 'Kiosk Available',
    'changing room': 'Changing Room',
    'rest room': 'Restroom',
    'restroom': 'Restroom',
    'premium fields': 'Premium Fields',
    'high quality': 'High Quality',
    'opened 24/7': 'Open 24/7',
    'low price': 'Affordable Price',
    'monthly events': 'Monthly Events',
    'clean courts': 'Clean Courts',
    'weekly competitons': 'Weekly Competitions',
    'weekly competitions': 'Weekly Competitions',
    'events': 'Events',
    'high rating': 'High Rating',
    'nice staff': 'Friendly Staff',
    'premium courts and rackets': 'Premium Courts & Rackets',
    'locker and changing room': 'Locker & Changing Room',
  };

  return dictionary[lower] || trimmed;
}

function deriveAreaFallback(address) {
  const lower = address.toLowerCase();
  if (lower.includes('السيوف') || lower.includes('soyouf')) return 'Al-Soyouf';
  if (lower.includes('سيدي بشر') || lower.includes('sidi bishr') || lower.includes('sidi beshr')) return 'Sidi Beshr';
  if (lower.includes('سموحة') || lower.includes('سيدى جابر') || lower.includes('smouha')) return 'Smouha';
  if (lower.includes('المنتزه') || lower.includes('المنتزة') || lower.includes('montazah')) return 'Montazah';
  if (lower.includes('محرم بك') || lower.includes('moharam')) return 'Moharam Bek';
  if (lower.includes('خورشيد') || lower.includes('khurshid')) return 'Khurshid';
  if (lower.includes('أبيس') || lower.includes('ابيس') || lower.includes('abis')) return 'Abis';
  if (lower.includes('الرمل') || lower.includes('raml')) return 'Al-Raml';
  return 'Alexandria';
}

function getCourtImages(sport, courtNumber) {
  const folderName = sport === 'football' ? 'football_images' : 'padel_images';
  const prefix = sport === 'football' ? `court${courtNumber}` : `p_court${courtNumber}`;
  const folderPath = path.join(FRONTEND_DIR, folderName);

  if (!fs.existsSync(folderPath)) {
    throw new Error(`Image directory not found: ${folderPath}`);
  }

  const pattern = new RegExp(`^${prefix}\\.(\\d+)\\.(jpg|jpeg|png|webp)$`, 'i');
  const files = fs
    .readdirSync(folderPath)
    .map((file) => {
      const match = file.match(pattern);
      if (!match) return null;
      return {
        file,
        index: parseInt(match[1], 10),
      };
    })
    .filter(Boolean)
    .sort((a, b) => a.index - b.index)
    .map((entry) => `/${folderName}/${entry.file}`);

  if (files.length === 0) {
    throw new Error(`No images found for ${sport} court ${courtNumber} in ${folderPath}`);
  }

  return files;
}

function parseCourtFile(filePath, sport) {
  const content = fs.readFileSync(filePath, 'utf-8');
  const blockRegex = /court\s+(\d+)\s*:\s*\{([\s\S]*?)\}/gi;
  const courts = [];

  let match;
  while ((match = blockRegex.exec(content)) !== null) {
    const courtNumber = parseInt(match[1], 10);
    const body = match[2];
    const lines = body
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);

    let rawName = '';
    let rawAddress = '';
    let rawType = '';
    let rawPrice = '';
    let googleMapsUrl = '';
    let rating = 4.5;
    const amenities = [];
    let inAmenities = false;

    for (const line of lines) {
      if (/^name\s*:/i.test(line)) {
        inAmenities = false;
        rawName = line.replace(/^name\s*:\s*/i, '').trim();
      } else if (/^address\s*:/i.test(line)) {
        inAmenities = false;
        rawAddress = line.replace(/^address\s*:\s*/i, '').trim();
      } else if (/^type\s*:/i.test(line)) {
        inAmenities = false;
        rawType = line.replace(/^type\s*:\s*/i, '').trim();
      } else if (/^pricePerHour\s*:/i.test(line)) {
        inAmenities = false;
        rawPrice = line.replace(/^pricePerHour\s*:\s*/i, '').trim();
      } else if (/^google_Maps_Url\s*:/i.test(line)) {
        inAmenities = false;
        googleMapsUrl = line.replace(/^google_Maps_Url\s*:\s*/i, '').trim();
      } else if (/^rating\s*:/i.test(line)) {
        inAmenities = false;
        const parsedRating = parseFloat(line.replace(/^rating\s*:\s*/i, '').trim());
        if (!Number.isNaN(parsedRating)) rating = parsedRating;
      } else if (/^amenities\s*:/i.test(line)) {
        inAmenities = true;
      } else if (inAmenities) {
        const amenityMatch = line.match(/^\d+\s*:\s*(.*)$/);
        if (amenityMatch) {
          const cleaned = normalizeAmenity(amenityMatch[1]);
          if (cleaned) amenities.push(cleaned);
        }
      }
    }

    const { pricePerHour, secondPrice } = parsePrice(rawPrice);
    const locationOverride = CLEAN_LOCATION_MAP[`${sport}-${courtNumber}`];
    const images = getCourtImages(sport, courtNumber);

    courts.push({
      name: locationOverride ? locationOverride.name : rawName,
      sport,
      area: locationOverride ? locationOverride.area : deriveAreaFallback(rawAddress),
      address: locationOverride ? locationOverride.address : rawAddress,
      type: translateType(rawType, secondPrice),
      pricePerHour,
      googleMapsUrl,
      rating,
      amenities,
      images,
    });
  }

  return courts;
}

async function seedDatabase() {
  const mongoUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/alex_courts';

  try {
    await mongoose.connect(mongoUri);
    console.log(`Connected to MongoDB at ${mongoUri}`);

    const footballCourts = parseCourtFile(path.join(ROOT_DIR, 'football courts.txt'), 'football');
    const padelCourts = parseCourtFile(path.join(ROOT_DIR, 'padel_courts.txt'), 'padel');
    const allCourts = [...footballCourts, ...padelCourts];

    await Court.deleteMany({});
    const inserted = await Court.insertMany(allCourts);

    // Seed default Admin and User accounts
    await User.deleteMany({});
    await User.insertMany([
      {
        name: 'AlexPitch Admin',
        email: 'admin@alexpitch.eg',
        phone: '01112223333',
        password: hashPassword('admin123'),
        role: 'admin',
      },
      {
        name: 'Alex Player',
        email: 'player@alexpitch.eg',
        phone: '01122223333',
        password: hashPassword('user123'),
        role: 'user',
      },
    ]);

    console.log(`Successfully seeded ${inserted.length} courts and 2 default accounts (admin@alexpitch.eg / player@alexpitch.eg).`);
  } catch (err) {
    console.error('Seeding failed:', err);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

if (require.main === module) {
  seedDatabase();
}

module.exports = { parseCourtFile, getCourtImages, seedDatabase };
