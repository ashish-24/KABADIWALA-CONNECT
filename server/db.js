import { createClient } from '@libsql/client';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import { AUTHORIZED_RECYCLERS } from './authorized_recyclers.js';

dotenv.config();

const defaultFileUrl = process.env.VERCEL ? 'file:/tmp/kabadiwala.db' : 'file:kabadiwala.db';
const url = process.env.TURSO_DATABASE_URL || defaultFileUrl;
const authToken = process.env.TURSO_AUTH_TOKEN || undefined;

export const db = createClient({
  url,
  ...(authToken ? { authToken } : {}),
});

export async function initDatabase() {
  await db.batch([
    `CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      phone TEXT DEFAULT '',
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'collector',
      business_name TEXT DEFAULT '',
      city TEXT DEFAULT 'Bengaluru',
      pincode TEXT DEFAULT '560038',
      materials_accepted TEXT DEFAULT '',
      state TEXT DEFAULT 'Karnataka',
      address TEXT DEFAULT '',
      capacity_mta REAL DEFAULT 0,
      lat REAL,
      lng REAL,
      auth_license TEXT DEFAULT '',
      verified_status TEXT NOT NULL DEFAULT 'verified',
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    )`,
    `CREATE TABLE IF NOT EXISTS materials (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      category TEXT NOT NULL,
      min_price REAL NOT NULL,
      max_price REAL NOT NULL,
      unit TEXT NOT NULL DEFAULT 'kg',
      co2_per_kg REAL NOT NULL DEFAULT 1.6,
      description TEXT NOT NULL,
      icon_name TEXT NOT NULL DEFAULT 'recycle',
      is_active INTEGER NOT NULL DEFAULT 1
    )`,
    `CREATE TABLE IF NOT EXISTS pickups (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT UNIQUE NOT NULL,
      seller_id INTEGER NOT NULL,
      recycler_id INTEGER,
      material_id INTEGER NOT NULL,
      material_name TEXT NOT NULL,
      estimated_weight_kg REAL NOT NULL,
      actual_weight_kg REAL,
      estimated_min REAL NOT NULL,
      estimated_max REAL NOT NULL,
      quoted_amount REAL,
      final_payout REAL,
      payout_method TEXT DEFAULT 'UPI',
      pickup_address TEXT NOT NULL,
      pincode TEXT NOT NULL DEFAULT '560038',
      scheduled_date TEXT NOT NULL,
      scheduled_slot TEXT NOT NULL DEFAULT '10:00 AM - 12:00 PM',
      status TEXT NOT NULL DEFAULT 'requested',
      notes TEXT DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    )`,
    `CREATE TABLE IF NOT EXISTS disputes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      pickup_id INTEGER NOT NULL,
      pickup_code TEXT NOT NULL,
      raised_by_name TEXT NOT NULL,
      reason TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'open',
      resolution_note TEXT DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    )`,
    `CREATE TABLE IF NOT EXISTS audit_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      actor_email TEXT NOT NULL,
      action TEXT NOT NULL,
      target_type TEXT NOT NULL,
      target_id TEXT NOT NULL,
      details TEXT DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    )`,
    `CREATE TABLE IF NOT EXISTS waste_listings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT UNIQUE NOT NULL,
      poster_id INTEGER NOT NULL,
      poster_name TEXT NOT NULL,
      poster_role TEXT NOT NULL DEFAULT 'household',
      title TEXT NOT NULL,
      material_category TEXT NOT NULL,
      weight_kg REAL NOT NULL,
      unit TEXT NOT NULL DEFAULT 'kg',
      asking_price REAL NOT NULL DEFAULT 0,
      listing_type TEXT NOT NULL DEFAULT 'sell',
      city TEXT NOT NULL DEFAULT 'Bengaluru',
      pincode TEXT NOT NULL DEFAULT '560038',
      area TEXT NOT NULL DEFAULT 'Indiranagar',
      description TEXT DEFAULT '',
      photo_data TEXT DEFAULT '',
      status TEXT NOT NULL DEFAULT 'open',
      claimed_by_id INTEGER,
      claimed_by_name TEXT DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    )`,
    `CREATE TABLE IF NOT EXISTS waste_offers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      listing_id INTEGER NOT NULL,
      buyer_id INTEGER NOT NULL,
      buyer_name TEXT NOT NULL,
      buyer_role TEXT NOT NULL DEFAULT 'collector',
      offer_price REAL NOT NULL DEFAULT 0,
      pickup_time TEXT DEFAULT 'Tomorrow, 10:00 AM - 12:00 PM',
      message TEXT DEFAULT '',
      status TEXT NOT NULL DEFAULT 'pending',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    )`,
    `CREATE TABLE IF NOT EXISTS listing_messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      listing_id INTEGER NOT NULL,
      sender_id INTEGER NOT NULL,
      sender_name TEXT NOT NULL,
      sender_role TEXT NOT NULL DEFAULT 'collector',
      message TEXT NOT NULL,
      created_at TEXT DEFAULT (datetime('now'))
    )`,
    `CREATE TABLE IF NOT EXISTS email_otps (
      email TEXT PRIMARY KEY,
      code_hash TEXT NOT NULL,
      expires_at INTEGER NOT NULL,
      attempts INTEGER NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    )`,
  ]);

  // Safe schema migrations for existing SQLite/Turso databases
  const userMigrations = [
    "ALTER TABLE users ADD COLUMN state TEXT DEFAULT 'Karnataka'",
    "ALTER TABLE users ADD COLUMN address TEXT DEFAULT ''",
    'ALTER TABLE users ADD COLUMN capacity_mta REAL DEFAULT 0',
    'ALTER TABLE users ADD COLUMN lat REAL',
    'ALTER TABLE users ADD COLUMN lng REAL',
    "ALTER TABLE users ADD COLUMN auth_license TEXT DEFAULT ''",
  ];
  for (const sql of userMigrations) {
    try {
      await db.execute(sql);
    } catch {
      // Column already exists
    }
  }

  // Seed materials if empty
  const matCount = await db.execute('SELECT COUNT(*) as c FROM materials');
  if (Number(matCount.rows[0].c) === 0) {
    const materials = [
      ['copper-wire', 'Copper Wire', 'Metals', 420, 500, 'kg', 3.2, 'Clean stripped copper cables, motors, and heavy copper utensils.', 'cable'],
      ['circuit-boards', 'Circuit Boards', 'E-Waste', 180, 350, 'kg', 4.5, 'Motherboards, server PCBs, RAM sticks, and electronic boards.', 'cpu'],
      ['aluminium', 'Aluminium', 'Metals', 105, 130, 'kg', 2.8, 'Beverage cans, window frames, sheets, and clean utensils.', 'layers'],
      ['pet-plastic', 'PET Plastic', 'Plastic', 14, 22, 'kg', 1.5, 'Rinsed water bottles, rigid containers, and clean HDPE.', 'package'],
      ['cardboard-paper', 'Cardboard & Paper', 'Paper', 12, 18, 'kg', 1.2, 'Newspapers, flattened shipping cartons, and office paper.', 'file-text'],
      ['batteries', 'Batteries', 'Hazardous / E-Waste', 120, 650, 'piece', 3.8, 'Inverter, automotive lead-acid, and UPS batteries.', 'battery-charging'],
      ['brass-steel', 'Brass & Steel', 'Metals', 260, 340, 'kg', 2.4, 'Brass taps, fittings, stainless steel utensils, and iron.', 'wrench'],
      ['appliances', 'Appliances & Glass', 'E-Waste & Glass', 350, 1400, 'unit', 5.0, 'Laptops, washing machines, AC units, and bulk glass.', 'monitor'],
    ];
    for (const m of materials) {
      await db.execute({
        sql: `INSERT INTO materials (slug, name, category, min_price, max_price, unit, co2_per_kg, description, icon_name)
              VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        args: m,
      });
    }
  }

  // Seed users if empty
  const userCount = await db.execute('SELECT COUNT(*) as c FROM users');
  if (Number(userCount.rows[0].c) === 0) {
    const demoHash = bcrypt.hashSync('Kabadiwala@123', 10);
    const seedUsers = [
      ['Asha Sharma', 'asha@kabadiwalaconnect.in', '+91 98765 11101', demoHash, 'collector', '', 'Bengaluru', '560038', 'Copper Wire, Circuit Boards, Paper', 'verified'],
      ['Rohan Verma', 'rohan@kabadiwalaconnect.in', '+91 98765 11102', demoHash, 'household', '', 'Bengaluru', '560034', 'Newspaper, Plastic, E-Waste', 'verified'],
      ['Pure Circular Materials', 'recycler@kabadiwalaconnect.in', '+91 98765 22201', demoHash, 'recycler', 'Pure Circular Materials', 'Bengaluru', '560038', 'Copper Wire, Circuit Boards, Aluminium, Batteries', 'verified'],
      ['Loop Resource Hub', 'loop@kabadiwalaconnect.in', '+91 98765 22202', demoHash, 'recycler', 'Loop Resource Hub', 'Bengaluru', '560001', 'Cardboard & Paper, PET Plastic, Brass & Steel', 'pending'],
      ['GreenGrid Recyclers', 'greengrid@kabadiwalaconnect.in', '+91 98765 22203', demoHash, 'recycler', 'GreenGrid Recyclers', 'Bengaluru', '560066', 'Appliances & Glass, Copper Wire, Aluminium', 'verified'],
      ['Hub Admin', 'admin@kabadiwalaconnect.in', '+91 98765 00001', demoHash, 'admin', 'Kabadiwala Connect HQ', 'Bengaluru', '560038', 'All', 'verified'],
    ];
    for (const u of seedUsers) {
      await db.execute({
        sql: `INSERT INTO users (name, email, phone, password_hash, role, business_name, city, pincode, materials_accepted, verified_status)
              VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        args: u,
      });
    }
  }

  // Seed a small curated subset of SPCB/PCC authorized recyclers (leave only a few representative hubs)
  const featuredCities = ['New Delhi', 'Mumbai', 'Hyderabad', 'Chennai'];
  const featuredRecyclers = [];
  for (const city of featuredCities) {
    const match = AUTHORIZED_RECYCLERS.find((r) => r[2] === city);
    if (match) featuredRecyclers.push(match);
  }
  const keptSpcbEmails = featuredRecyclers.map((_, i) => `spcb-rec-${i + 1}@kabadiwalaconnect.in`);
  if (keptSpcbEmails.length > 0) {
    const placeholders = keptSpcbEmails.map(() => '?').join(', ');
    await db.execute({
      sql: `DELETE FROM users WHERE email LIKE 'spcb-rec-%' AND email NOT IN (${placeholders})`,
      args: keptSpcbEmails,
    });
  }
  const existingSpcb = await db.execute("SELECT email FROM users WHERE email LIKE 'spcb-rec-%'");
  const existingSpcbSet = new Set(existingSpcb.rows.map((r) => r.email));
  const spcbHash = bcrypt.hashSync('Kabadiwala@123', 10);
  for (let i = 0; i < featuredRecyclers.length; i++) {
    const email = `spcb-rec-${i + 1}@kabadiwalaconnect.in`;
    if (existingSpcbSet.has(email)) continue;
    const [businessName, address, city, state, pincode, capacityMta, lat, lng] = featuredRecyclers[i];
    await db.execute({
      sql: `INSERT OR IGNORE INTO users
            (name, email, phone, password_hash, role, business_name, city, pincode, materials_accepted, state, address, capacity_mta, lat, lng, verified_status)
            VALUES (?, ?, ?, ?, 'recycler', ?, ?, ?, ?, ?, ?, ?, ?, ?, 'verified')`,
      args: [
        businessName,
        email,
        '+91 1800 120 4040',
        spcbHash,
        businessName,
        city,
        pincode,
        'Circuit Boards, Copper Wire, Aluminium, Appliances & Glass, Batteries',
        state,
        address,
        capacityMta,
        lat,
        lng,
      ],
    });
  }

  // Seed pickups if empty
  const pickupCount = await db.execute('SELECT COUNT(*) as c FROM pickups');
  if (Number(pickupCount.rows[0].c) === 0) {
    const seedPickups = [
      ['KC-PK-1088', 1, 3, 2, 'Circuit Boards', 5.0, null, 900, 1750, 1450, null, 'UPI', '42, 12th Main, Indiranagar, Bengaluru', '560038', '2026-11-28', '10:00 AM - 12:00 PM', 'requested', 'Server motherboards & old router PCBs packed in box'],
      ['KC-PK-1087', 1, 3, 1, 'Copper Wire', 3.5, 3.5, 1470, 1750, 1610, 1610, 'UPI', '42, 12th Main, Indiranagar, Bengaluru', '560038', '2026-11-25', '02:00 PM - 04:00 PM', 'completed', 'Stripped copper coils from renovation'],
      ['KC-PK-1086', 2, 3, 3, 'Aluminium', 1.0, 1.0, 105, 130, 120, 120, 'Cash', '18, 4th Block, Koramangala, Bengaluru', '560034', '2026-11-24', '04:00 PM - 06:00 PM', 'completed', 'Clean beverage cans & window frame'],
      ['KC-PK-1085', 2, 5, 5, 'Cardboard & Paper', 18.0, null, 216, 324, 280, null, 'UPI', '18, 4th Block, Koramangala, Bengaluru', '560034', '2026-11-29', '09:00 AM - 11:00 AM', 'quoted', 'Flattened Amazon cartons & old newspapers'],
    ];
    for (const p of seedPickups) {
      await db.execute({
        sql: `INSERT INTO pickups (code, seller_id, recycler_id, material_id, material_name, estimated_weight_kg, actual_weight_kg, estimated_min, estimated_max, quoted_amount, final_payout, payout_method, pickup_address, pincode, scheduled_date, scheduled_slot, status, notes)
              VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        args: p,
      });
    }

    await db.execute({
      sql: `INSERT INTO disputes (pickup_id, pickup_code, raised_by_name, reason, status, resolution_note)
            VALUES (2, 'KC-PK-1087', 'Asha Sharma', 'Digital scale calibration check requested for copper lot.', 'resolved', 'Verified calibrated scale receipt; ₹1,610 UPI payout confirmed.')`,
      args: [],
    });

    await db.execute({
      sql: `INSERT INTO audit_logs (actor_email, action, target_type, target_id, details)
            VALUES ('admin@kabadiwalaconnect.in', 'APPROVED_RECYCLER', 'user', '3', 'Verified Pure Circular Materials license & scale certificate')`,
      args: [],
    });
    await db.execute({
      sql: `INSERT INTO audit_logs (actor_email, action, target_type, target_id, details)
            VALUES ('recycler@kabadiwalaconnect.in', 'COMPLETED_HANDOVER', 'pickup', 'KC-PK-1087', 'Weighed 3.5 kg Copper Wire, paid ₹1,610 via UPI')`,
      args: [],
    });
  }

  // Seed open waste listings if empty
  const wlCount = await db.execute('SELECT COUNT(*) as c FROM waste_listings');
  if (Number(wlCount.rows[0].c) === 0) {
    const seedListings = [
      ['KC-WL-2041', 2, 'Rohan Verma', 'household', 'Bundled Old Newspapers & Amazon Cartons', 'Cardboard & Paper', 18.0, 'kg', 270, 'sell', 'Bengaluru', '560034', 'Koramangala 4th Block', 'Dry, neatly tied bundles kept in covered parking. Anyone interested can collect or purchase.', 'open'],
      ['KC-WL-2042', 1, 'Asha Sharma', 'collector', 'Stripped Copper Wires & Old Router PCBs', 'Copper Wire', 4.5, 'kg', 1650, 'sell', 'Bengaluru', '560038', 'Indiranagar 12th Main', 'Clean copper coils from home renovation plus 2 dead Wi-Fi routers.', 'open'],
      ['KC-WL-2043', 2, 'Rohan Verma', 'household', '50+ Rinsed PET Bottles & Plastic Crates', 'PET Plastic', 8.0, 'kg', 0, 'free', 'Bengaluru', '560034', 'Koramangala', 'Free to collect for any verified collector or recycler. Ready for pickup.', 'open'],
      ['KC-WL-2044', 1, 'Asha Sharma', 'collector', 'Dead Inverter Lead-Acid Battery (150Ah)', 'Batteries', 1.0, 'piece', 650, 'sell', 'Bengaluru', '560038', 'Indiranagar', 'Intact dry battery stored upright. Looking for verified e-waste/battery buyer.', 'open'],
    ];
    for (const w of seedListings) {
      await db.execute({
        sql: `INSERT INTO waste_listings (code, poster_id, poster_name, poster_role, title, material_category, weight_kg, unit, asking_price, listing_type, city, pincode, area, description, status)
              VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        args: w,
      });
    }
  }
}
