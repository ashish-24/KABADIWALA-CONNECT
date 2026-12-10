import express from 'express';
import cors from 'cors';
import crypto from 'crypto';
import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import nodemailer from 'nodemailer';
import { db, initDatabase } from './db.js';
import { SPCB_DIRECTORY_RECYCLERS } from './authorized_recyclers.js';

const DIRECTORY_RECYCLER_MAP = new Map(SPCB_DIRECTORY_RECYCLERS.map((r) => [Number(r.id), r]));

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;
const JWT_SECRET = process.env.JWT_SECRET || 'kabadiwala-connect-super-secret-jwt-key-2026';

app.use(cors());
app.use(express.json({ limit: '5mb' }));

let dbInitPromise = null;
function ensureDbInitialized() {
  if (!dbInitPromise) {
    dbInitPromise = initDatabase().catch((err) => {
      dbInitPromise = null;
      throw err;
    });
  }
  return dbInitPromise;
}

app.use('/api', async (_req, _res, next) => {
  try {
    await ensureDbInitialized();
    next();
  } catch (err) {
    next(err);
  }
});

const SNAPSHOT_KEY = crypto.createHash('sha256').update(JWT_SECRET).digest();

function isEphemeralVercelDb() {
  const tursoUrl = String(process.env.TURSO_DATABASE_URL || '').trim();
  return Boolean(process.env.VERCEL && (!tursoUrl || tursoUrl.startsWith('file:')));
}

function encryptAccountSnapshot(row) {
  if (!isEphemeralVercelDb() || !row) return undefined;
  const payload = {
    email: row.email,
    name: row.name,
    phone: row.phone || '',
    password_hash: row.password_hash,
    role: row.role || 'collector',
    business_name: row.business_name || '',
    city: row.city || 'Bengaluru',
    pincode: row.pincode || '560038',
    state: row.state || '',
    address: row.address || '',
    capacity_mta: Number(row.capacity_mta) || 0,
    lat: row.lat ?? null,
    lng: row.lng ?? null,
    auth_license: row.auth_license || '',
    materials_accepted: row.materials_accepted || '',
    verified_status: row.verified_status || 'verified',
    is_active: row.is_active != null ? Number(row.is_active) : 1,
    sync_ts: Number(row.sync_ts) || Date.now(),
  };
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', SNAPSHOT_KEY, iv);
  const encrypted = Buffer.concat([cipher.update(JSON.stringify(payload), 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString('base64url')}.${tag.toString('base64url')}.${encrypted.toString('base64url')}`;
}

function decryptAccountSnapshot(token) {
  try {
    const parts = String(token || '').split('.');
    if (parts.length !== 3) return null;
    const iv = Buffer.from(parts[0], 'base64url');
    const tag = Buffer.from(parts[1], 'base64url');
    const ciphertext = Buffer.from(parts[2], 'base64url');
    const decipher = crypto.createDecipheriv('aes-256-gcm', SNAPSHOT_KEY, iv);
    decipher.setAuthTag(tag);
    const plain = Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString('utf8');
    return JSON.parse(plain);
  } catch {
    return null;
  }
}

async function hydrateUserFromSnapshot(snapshotToken, expectedEmail = null) {
  if (!isEphemeralVercelDb() || !snapshotToken) return null;
  const snap = decryptAccountSnapshot(snapshotToken);
  if (!snap || !snap.email || !snap.password_hash) return null;
  const snapEmail = normalizeEmail(snap.email);
  if (expectedEmail && snapEmail !== normalizeEmail(expectedEmail)) return null;

  const existing = await db.execute({ sql: 'SELECT * FROM users WHERE email = ?', args: [snapEmail] });
  if (existing.rows.length === 0) {
    await db.execute({
      sql: `INSERT INTO users (name, email, phone, password_hash, role, business_name, city, pincode, state, address, capacity_mta, lat, lng, auth_license, materials_accepted, verified_status, is_active, sync_ts)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      args: [
        snap.name || 'User',
        snapEmail,
        snap.phone || '',
        snap.password_hash,
        snap.role || 'collector',
        snap.business_name || '',
        snap.city || 'Bengaluru',
        snap.pincode || '560038',
        snap.state || '',
        snap.address || '',
        Number(snap.capacity_mta) || 0,
        snap.lat ?? null,
        snap.lng ?? null,
        snap.auth_license || '',
        snap.materials_accepted || '',
        snap.verified_status || 'verified',
        snap.is_active != null ? Number(snap.is_active) : 1,
        Number(snap.sync_ts) || Date.now(),
      ],
    });
    const inserted = await db.execute({ sql: 'SELECT * FROM users WHERE email = ?', args: [snapEmail] });
    return inserted.rows[0] || null;
  }

  const row = existing.rows[0];
  if (Number(snap.sync_ts || 0) > Number(row.sync_ts || 0)) {
    await db.execute({
      sql: `UPDATE users SET
              name = ?, phone = ?, password_hash = ?, role = ?, business_name = ?,
              city = ?, pincode = ?, state = ?, address = ?, capacity_mta = ?,
              lat = ?, lng = ?, auth_license = ?, materials_accepted = ?,
              verified_status = ?, is_active = ?, sync_ts = ?
            WHERE email = ?`,
      args: [
        snap.name || row.name,
        snap.phone ?? row.phone,
        snap.password_hash,
        snap.role || row.role,
        snap.business_name ?? row.business_name,
        snap.city ?? row.city,
        snap.pincode ?? row.pincode,
        snap.state ?? row.state,
        snap.address ?? row.address,
        Number(snap.capacity_mta) || 0,
        snap.lat ?? null,
        snap.lng ?? null,
        snap.auth_license ?? row.auth_license,
        snap.materials_accepted ?? row.materials_accepted,
        snap.verified_status || row.verified_status,
        snap.is_active != null ? Number(snap.is_active) : row.is_active,
        Number(snap.sync_ts) || Date.now(),
        snapEmail,
      ],
    });
    const updated = await db.execute({ sql: 'SELECT * FROM users WHERE email = ?', args: [snapEmail] });
    return updated.rows[0] || row;
  }
  return row;
}

function signToken(user) {
  return jwt.sign(
    { id: user.id, email: user.email, role: user.role, name: user.name, tokenType: 'session' },
    JWT_SECRET,
    { expiresIn: '7d' }
  );
}

async function authMiddleware(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: 'Authentication required' });
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    if (decoded?.tokenType !== 'session' || decoded?.purpose) {
      return res.status(401).json({ error: 'Invalid or expired token' });
    }
    req.user = decoded;
    if (isEphemeralVercelDb()) {
      const syncToken = req.headers['x-kc-account-sync'];
      if (syncToken) {
        await hydrateUserFromSnapshot(syncToken, decoded.email);
      }
      if (decoded.email) {
        const localRow = await db.execute({ sql: 'SELECT id FROM users WHERE email = ?', args: [normalizeEmail(decoded.email)] });
        if (localRow.rows.length > 0) {
          req.user.id = localRow.rows[0].id;
        }
      }
    }
    next();
  } catch {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
}

function sanitizeUser(u) {
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    phone: u.phone,
    role: u.role,
    business_name: u.business_name,
    city: u.city,
    pincode: u.pincode,
    state: u.state || '',
    address: u.address || '',
    capacity_mta: u.capacity_mta || 0,
    lat: u.lat ?? null,
    lng: u.lng ?? null,
    auth_license: u.auth_license || '',
    materials_accepted: u.materials_accepted,
    verified_status: u.verified_status,
    is_active: Boolean(u.is_active),
    created_at: u.created_at,
  };
}

// Health check
app.get('/api/health', async (_req, res) => {
  try {
    await db.execute('SELECT 1');
    res.json({ ok: true, database: process.env.TURSO_DATABASE_URL || 'file:kabadiwala.db' });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

// Auth routes
async function geocodeIndiaLocation({ address = '', city = '', state = '', pincode = '' }) {
  const parts = [address, city, state, pincode].map((s) => String(s || '').trim()).filter(Boolean);
  if (parts.length === 0) return null;
  const queries = [parts.join(', '), [city, state, pincode].filter(Boolean).join(', '), pincode || city].filter(Boolean);
  for (const q of queries) {
    try {
      const url = `https://nominatim.openstreetmap.org/search?format=json&countrycodes=in&limit=1&q=${encodeURIComponent(q)}`;
      const res = await fetch(url, {
        headers: { 'User-Agent': 'KabadiwalaConnect/1.0' },
        signal: AbortSignal.timeout(5000),
      });
      if (!res.ok) continue;
      const data = await res.json();
      if (Array.isArray(data) && data.length > 0) {
        return { lat: parseFloat(data[0].lat), lng: parseFloat(data[0].lon) };
      }
    } catch {
      // try next fallback query
    }
  }
  return null;
}

app.post('/api/auth/register', async (req, res) => {
  try {
    const {
      name: rawName,
      email: rawEmail,
      phone = '',
      password,
      role = 'collector',
      business_name = '',
      city = 'Bengaluru',
      pincode = '560038',
      state = '',
      address = '',
      capacity_mta = 0,
      lat = null,
      lng = null,
      auth_license = '',
      materials_accepted = '',
      verificationToken = '',
    } = req.body;
    const name = String(rawName || '').trim();
    const email = normalizeEmail(rawEmail);
    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Name, email, and password are required.' });
    }
    if (!isValidEmail(email)) {
      return res.status(400).json({ error: 'Please enter a valid email address.' });
    }
    if (String(password).length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters.' });
    }
    if (String(role).toLowerCase() === 'admin') {
      return res.status(403).json({ error: 'Admin registration is disabled.' });
    }
    if (!verificationToken) {
      return res.status(400).json({ error: 'Please verify your email with the 6-digit OTP before creating an account.' });
    }
    try {
      const verifiedPayload = jwt.verify(String(verificationToken), JWT_SECRET);
      if (verifiedPayload?.purpose !== 'email_verified' || verifiedPayload?.email !== email) {
        return res.status(400).json({ error: 'Email verification does not match this address. Please verify again.' });
      }
    } catch {
      return res.status(400).json({ error: 'Email verification expired. Please request and verify a new OTP.' });
    }
    const existing = await db.execute({ sql: 'SELECT id FROM users WHERE email = ?', args: [email] });
    if (existing.rows.length > 0) {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }
    const rawPassword = String(password || '');
    const hash = bcrypt.hashSync(rawPassword, 10);
    const verifiedStatus = 'verified';
    const syncTs = Date.now();
    let finalLat = lat != null && lat !== '' ? Number(lat) : null;
    let finalLng = lng != null && lng !== '' ? Number(lng) : null;
    if ((finalLat == null || finalLng == null) && (role === 'recycler' || address || city || pincode)) {
      const geo = await geocodeIndiaLocation({ address, city, state, pincode });
      if (geo) {
        finalLat = geo.lat;
        finalLng = geo.lng;
      }
    }
    const result = await db.execute({
      sql: `INSERT INTO users (name, email, phone, password_hash, role, business_name, city, pincode, state, address, capacity_mta, lat, lng, auth_license, materials_accepted, verified_status, sync_ts)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      args: [name, email, phone, hash, role, business_name, city, pincode, state, address, Number(capacity_mta) || 0, finalLat, finalLng, auth_license, materials_accepted, verifiedStatus, syncTs],
    });
    const created = await db.execute({ sql: 'SELECT * FROM users WHERE id = ?', args: [Number(result.lastInsertRowid)] });
    const createdRow = created.rows[0];
    const user = sanitizeUser(createdRow);
    await db.execute({
      sql: `INSERT INTO audit_logs (actor_email, action, target_type, target_id, details) VALUES (?, 'REGISTER_USER', 'user', ?, ?)`,
      args: [user.email, String(user.id), `Registered as ${role}`],
    });
    res.status(201).json({
      user,
      token: signToken(user),
      accountSnapshot: encryptAccountSnapshot(createdRow),
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Real Gmail OTP Email Verification (DB-backed for Vercel/serverless persistence)
const OTP_TTL_MS = 10 * 60 * 1000;
const OTP_MAX_ATTEMPTS = 5;

function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase();
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function hashOtpCode(email, code) {
  return crypto.createHmac('sha256', JWT_SECRET).update(`${email}:${code}`).digest('hex');
}

function timingSafeEqualHex(a, b) {
  const bufA = Buffer.from(String(a || ''), 'hex');
  const bufB = Buffer.from(String(b || ''), 'hex');
  if (bufA.length === 0 || bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function signEmailVerificationToken(email) {
  return jwt.sign({ email, purpose: 'email_verified' }, JWT_SECRET, { expiresIn: '15m' });
}

function signLoginChallengeToken(user) {
  return jwt.sign({ id: user.id, email: user.email, purpose: 'login_challenge' }, JWT_SECRET, { expiresIn: '10m' });
}

function verifyLoginChallengeToken(token, email) {
  try {
    const decoded = jwt.verify(String(token || ''), JWT_SECRET);
    if (decoded?.purpose !== 'login_challenge' || decoded?.email !== email || !decoded?.id) {
      return null;
    }
    return decoded;
  } catch {
    return null;
  }
}

function signResetChallengeToken(user) {
  return jwt.sign({ id: user.id, email: user.email, purpose: 'password_reset' }, JWT_SECRET, { expiresIn: '10m' });
}

function verifyResetChallengeToken(token, email) {
  try {
    const decoded = jwt.verify(String(token || ''), JWT_SECRET);
    if (decoded?.purpose !== 'password_reset' || decoded?.email !== email || !decoded?.id) {
      return null;
    }
    return decoded;
  } catch {
    return null;
  }
}

function signOtpChallengeToken(email, code, expiresAt) {
  const nonce = crypto.randomBytes(12).toString('hex');
  const mac = crypto
    .createHmac('sha256', JWT_SECRET)
    .update(`${email}:${nonce}:${code}:${expiresAt}`)
    .digest('hex');
  return jwt.sign({ email, nonce, expiresAt, mac, purpose: 'otp_challenge' }, JWT_SECRET, { expiresIn: '10m' });
}

function verifyOtpChallengeToken(token, email, code) {
  try {
    const decoded = jwt.verify(String(token || ''), JWT_SECRET);
    if (decoded?.purpose !== 'otp_challenge' || decoded?.email !== email || !decoded?.nonce || !decoded?.mac) {
      return { valid: false, reason: 'missing' };
    }
    if (Date.now() > Number(decoded.expiresAt)) {
      return { valid: false, reason: 'expired' };
    }
    const expectedMac = crypto
      .createHmac('sha256', JWT_SECRET)
      .update(`${email}:${decoded.nonce}:${code}:${decoded.expiresAt}`)
      .digest('hex');
    if (!timingSafeEqualHex(decoded.mac, expectedMac)) {
      return { valid: false, reason: 'mismatch' };
    }
    return { valid: true };
  } catch (err) {
    if (err?.name === 'TokenExpiredError') {
      return { valid: false, reason: 'expired' };
    }
    return { valid: false, reason: 'missing' };
  }
}

class OtpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

async function sendOtpEmailAndStore(email, name = 'User', actionLabel = 'verify your email address') {
  const gmailUser = (process.env.GMAIL_USER || '').trim();
  const gmailPass = (process.env.GMAIL_APP_PASSWORD || '').replace(/\s+/g, '');
  if (!gmailUser || !gmailPass) {
    throw new OtpError(
      503,
      'Gmail SMTP is not configured on the server. Add GMAIL_USER and GMAIL_APP_PASSWORD in Vercel Environment Variables (or .env locally) to send real OTP emails.'
    );
  }

  const code = String(crypto.randomInt(100000, 1000000));
  const expiresAt = Date.now() + OTP_TTL_MS;
  const codeHash = hashOtpCode(email, code);
  const displayName = String(name || 'User').trim() || 'User';
  const safeName = escapeHtml(displayName);
  const safeAction = escapeHtml(actionLabel);

  const mailOptions = {
    from: `"Kabadiwala Connect" <${gmailUser}>`,
    to: email,
    subject: `${code} is your Kabadiwala Connect verification code`,
    text: `Hi ${displayName},\n\nYour Kabadiwala Connect verification OTP is: ${code}\n\nThis code expires in 10 minutes.\n`,
    html: `
      <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 480px; margin: 0 auto; padding: 24px; border: 1px solid #E5E7EB; border-radius: 16px;">
        <h2 style="color: #6C47FF; margin: 0 0 8px;">Kabadiwala Connect</h2>
        <p style="color: #374151; font-size: 14px;">Hi ${safeName},</p>
        <p style="color: #374151; font-size: 14px;">Use this 6-digit verification code to ${safeAction}:</p>
        <div style="background: #F5F3FF; border: 1px solid #DDD6FE; border-radius: 12px; padding: 16px; text-align: center; font-size: 28px; font-weight: 800; letter-spacing: 6px; color: #111827; margin: 16px 0;">
          ${code}
        </div>
        <p style="color: #6B7280; font-size: 12px;">This code expires in 10 minutes.</p>
      </div>
    `,
  };

  const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: { user: gmailUser, pass: gmailPass },
    connectionTimeout: 8000,
    greetingTimeout: 8000,
    socketTimeout: 10000,
  });
  await transporter.sendMail(mailOptions);

  await db.execute({
    sql: `INSERT INTO email_otps (email, code_hash, expires_at, attempts, updated_at)
          VALUES (?, ?, ?, 0, datetime('now'))
          ON CONFLICT(email) DO UPDATE SET
            code_hash = excluded.code_hash,
            expires_at = excluded.expires_at,
            attempts = 0,
            updated_at = datetime('now')`,
    args: [email, codeHash, expiresAt],
  });

  return { otpToken: signOtpChallengeToken(email, code, expiresAt) };
}

async function verifySubmittedOtp({ email, code, otpToken }) {
  if (!email || !isValidEmail(email)) {
    throw new OtpError(400, 'Valid email address is required.');
  }
  const cleanCode = String(code || '').replace(/\D/g, '').trim();
  if (cleanCode.length !== 6) {
    throw new OtpError(400, 'Please enter all 6 digits of your verification code.');
  }

  const found = await db.execute({
    sql: 'SELECT email, code_hash, expires_at, attempts FROM email_otps WHERE email = ?',
    args: [email],
  });

  if (found.rows.length > 0) {
    const record = found.rows[0];
    if (Date.now() > Number(record.expires_at)) {
      await db.execute({ sql: 'DELETE FROM email_otps WHERE email = ?', args: [email] });
      throw new OtpError(400, 'OTP expired. Please click Resend code.');
    }
    if (Number(record.attempts) >= OTP_MAX_ATTEMPTS) {
      await db.execute({ sql: 'DELETE FROM email_otps WHERE email = ?', args: [email] });
      throw new OtpError(429, 'Too many invalid attempts. Please click Resend code.');
    }
    const submittedHash = hashOtpCode(email, cleanCode);
    if (!timingSafeEqualHex(record.code_hash, submittedHash)) {
      await db.execute({
        sql: "UPDATE email_otps SET attempts = attempts + 1, updated_at = datetime('now') WHERE email = ?",
        args: [email],
      });
      throw new OtpError(400, 'Invalid verification code. Please check and try again.');
    }
    await db.execute({ sql: 'DELETE FROM email_otps WHERE email = ?', args: [email] });
    return true;
  }

  // Stateless fallback only for ephemeral /tmp serverless instances without Turso
  if (isEphemeralVercelDb() && otpToken) {
    const check = verifyOtpChallengeToken(otpToken, email, cleanCode);
    if (check.valid) return true;
    if (check.reason === 'expired') {
      throw new OtpError(400, 'OTP expired. Please click Resend code.');
    }
    if (check.reason === 'mismatch') {
      throw new OtpError(400, 'Invalid verification code. Please check and try again.');
    }
  }

  throw new OtpError(400, 'No OTP requested for this email. Click Resend code.');
}

app.post('/api/auth/login', async (req, res) => {
  try {
    const identifier = String(req.body?.email || '').trim();
    const password = String(req.body?.password || '');

    const adminId = String(process.env.ADMIN_ID || '').trim();
    const adminPassword = String(process.env.ADMIN_PASSWORD || '').trim();

    if (adminId && adminPassword && !adminId.includes('@') && identifier.toLowerCase() === adminId.toLowerCase()) {
      if (password !== adminPassword) {
        return res.status(401).json({ error: 'Invalid Admin ID or password.' });
      }
      const adminRes = await db.execute("SELECT * FROM users WHERE role = 'admin' LIMIT 1");
      if (adminRes.rows.length === 0) {
        return res.status(403).json({ error: 'Admin account not found.' });
      }
      const adminUser = sanitizeUser(adminRes.rows[0]);
      return res.json({ user: adminUser, token: signToken(adminUser) });
    }

    const email = normalizeEmail(identifier);
    if (!email || !isValidEmail(email)) {
      return res.status(400).json({ error: 'Valid email address is required.' });
    }

    if (req.body?.accountSnapshot) {
      await hydrateUserFromSnapshot(req.body.accountSnapshot, email);
    }

    const found = await db.execute({ sql: 'SELECT * FROM users WHERE email = ?', args: [email] });
    if (found.rows.length === 0) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }
    const row = found.rows[0];
    if (row.role === 'admin') {
      return res.status(401).json({ error: 'Admin login requires your private Admin ID number.' });
    }
    if (!bcrypt.compareSync(password, row.password_hash)) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }
    if (!row.is_active) {
      return res.status(403).json({ error: 'This account has been suspended.' });
    }

    // Require OTP for every email login — never issue a session token without OTP verification
    const { otpToken } = await sendOtpEmailAndStore(row.email, row.name, 'sign in to your account');
    const loginChallengeToken = signLoginChallengeToken(row);
    return res.json({
      otpRequired: true,
      mode: 'gmail',
      email: row.email,
      message: `Verification code sent to ${row.email}`,
      otpToken,
      loginChallengeToken,
    });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
});

app.post('/api/auth/resend-login-otp', async (req, res) => {
  try {
    const email = normalizeEmail(req.body?.email);
    const challenge = verifyLoginChallengeToken(req.body?.loginChallengeToken, email);
    if (!challenge) {
      return res.status(401).json({ error: 'Sign-in session expired. Please enter your email and password again.' });
    }
    if (req.body?.accountSnapshot) {
      await hydrateUserFromSnapshot(req.body.accountSnapshot, email);
    }
    const found = await db.execute({ sql: 'SELECT id, name, email, role, is_active FROM users WHERE email = ?', args: [email] });
    if (found.rows.length === 0 || found.rows[0].role === 'admin' || !found.rows[0].is_active) {
      return res.status(403).json({ error: 'Account unavailable for sign-in.' });
    }
    const row = found.rows[0];
    const { otpToken } = await sendOtpEmailAndStore(row.email, row.name, 'sign in to your account');
    return res.json({ ok: true, mode: 'gmail', message: `Verification code sent to ${row.email}`, otpToken });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
});

app.post('/api/auth/login-verify', async (req, res) => {
  try {
    const email = normalizeEmail(req.body?.email);
    const challenge = verifyLoginChallengeToken(req.body?.loginChallengeToken, email);
    if (!challenge) {
      return res.status(401).json({ error: 'Sign-in session expired. Please enter your email and password again.' });
    }

    await verifySubmittedOtp({
      email,
      code: req.body?.code,
      otpToken: req.body?.otpToken,
    });

    if (req.body?.accountSnapshot) {
      await hydrateUserFromSnapshot(req.body.accountSnapshot, email);
    }

    const found = await db.execute({ sql: 'SELECT * FROM users WHERE email = ?', args: [email] });
    if (found.rows.length === 0) {
      return res.status(401).json({ error: 'Account not found.' });
    }
    const row = found.rows[0];
    if (row.role === 'admin') {
      return res.status(401).json({ error: 'Admin login requires your private Admin ID number.' });
    }
    if (!row.is_active) {
      return res.status(403).json({ error: 'This account has been suspended.' });
    }

    const user = sanitizeUser(row);
    res.json({
      user,
      token: signToken(user),
      accountSnapshot: encryptAccountSnapshot(row),
    });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
});

app.post('/api/auth/forgot-password', async (req, res) => {
  try {
    const email = normalizeEmail(req.body?.email);
    if (!email || !isValidEmail(email)) {
      return res.status(400).json({ error: 'Please enter a valid email address.' });
    }

    if (req.body?.accountSnapshot) {
      await hydrateUserFromSnapshot(req.body.accountSnapshot, email);
    }

    const found = await db.execute({ sql: 'SELECT * FROM users WHERE email = ?', args: [email] });
    if (found.rows.length === 0) {
      return res.status(404).json({ error: 'No account found with this email address.' });
    }
    const row = found.rows[0];
    if (row.role === 'admin') {
      return res.status(403).json({ error: 'Admin password cannot be reset via email recovery.' });
    }
    if (!row.is_active) {
      return res.status(403).json({ error: 'This account has been suspended.' });
    }

    const { otpToken } = await sendOtpEmailAndStore(row.email, row.name, 'reset your account password');
    const resetChallengeToken = signResetChallengeToken(row);
    return res.json({
      ok: true,
      mode: 'gmail',
      email: row.email,
      message: `Password reset OTP sent to ${row.email}`,
      otpToken,
      resetChallengeToken,
    });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
});

app.post('/api/auth/resend-reset-otp', async (req, res) => {
  try {
    const email = normalizeEmail(req.body?.email);
    const challenge = verifyResetChallengeToken(req.body?.resetChallengeToken, email);
    if (!challenge) {
      return res.status(401).json({ error: 'Password reset session expired. Please request a new reset code.' });
    }
    if (req.body?.accountSnapshot) {
      await hydrateUserFromSnapshot(req.body.accountSnapshot, email);
    }
    const found = await db.execute({ sql: 'SELECT id, name, email, role, is_active FROM users WHERE email = ?', args: [email] });
    if (found.rows.length === 0 || found.rows[0].role === 'admin' || !found.rows[0].is_active) {
      return res.status(403).json({ error: 'Account unavailable for password reset.' });
    }
    const row = found.rows[0];
    const { otpToken } = await sendOtpEmailAndStore(row.email, row.name, 'reset your account password');
    return res.json({ ok: true, mode: 'gmail', message: `Password reset OTP sent to ${row.email}`, otpToken });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
});

app.post('/api/auth/reset-password', async (req, res) => {
  try {
    const email = normalizeEmail(req.body?.email);
    const newPassword = String(req.body?.newPassword || '');
    const challenge = verifyResetChallengeToken(req.body?.resetChallengeToken, email);
    if (!challenge) {
      return res.status(401).json({ error: 'Password reset session expired. Please request a new reset code.' });
    }
    if (newPassword.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters.' });
    }

    await verifySubmittedOtp({
      email,
      code: req.body?.code,
      otpToken: req.body?.otpToken,
    });

    if (req.body?.accountSnapshot) {
      await hydrateUserFromSnapshot(req.body.accountSnapshot, email);
    }

    const found = await db.execute({ sql: 'SELECT * FROM users WHERE email = ?', args: [email] });
    if (found.rows.length === 0) {
      return res.status(404).json({ error: 'Account not found.' });
    }
    const row = found.rows[0];
    if (row.role === 'admin') {
      return res.status(403).json({ error: 'Admin password cannot be reset via email recovery.' });
    }

    const nextHash = bcrypt.hashSync(newPassword, 10);
    const syncTs = Date.now();
    await db.execute({
      sql: 'UPDATE users SET password_hash = ?, sync_ts = ? WHERE email = ?',
      args: [nextHash, syncTs, email],
    });
    await db.execute({
      sql: `INSERT INTO audit_logs (actor_email, action, target_type, target_id, details) VALUES (?, 'RESET_PASSWORD', 'user', ?, 'Password reset via OTP verification')`,
      args: [email, String(row.id)],
    });

    const updated = await db.execute({ sql: 'SELECT * FROM users WHERE email = ?', args: [email] });
    const updatedRow = updated.rows[0];
    return res.json({
      ok: true,
      message: 'Password updated! Please sign in with your new password.',
      accountSnapshot: encryptAccountSnapshot(updatedRow),
    });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
});

app.post('/api/auth/send-otp', async (req, res) => {
  try {
    const email = normalizeEmail(req.body?.email);
    const name = String(req.body?.name || 'User').trim() || 'User';
    const checkAvailability = Boolean(req.body?.checkAvailability);

    if (!email || !isValidEmail(email)) {
      return res.status(400).json({ error: 'Valid email address is required.' });
    }

    if (checkAvailability) {
      if (req.body?.accountSnapshot) {
        await hydrateUserFromSnapshot(req.body.accountSnapshot, email);
      }
      const existing = await db.execute({ sql: 'SELECT id FROM users WHERE email = ?', args: [email] });
      if (existing.rows.length > 0) {
        return res.status(409).json({ error: 'An account with this email already exists.' });
      }
    }

    const { otpToken } = await sendOtpEmailAndStore(email, name, 'verify your email address');
    return res.json({ ok: true, mode: 'gmail', message: `Verification code sent to ${email}`, otpToken });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
});

app.post('/api/auth/verify-otp', async (req, res) => {
  try {
    const email = normalizeEmail(req.body?.email);
    await verifySubmittedOtp({
      email,
      code: req.body?.code,
      otpToken: req.body?.otpToken,
    });
    return res.json({
      ok: true,
      verified: true,
      verificationToken: signEmailVerificationToken(email),
    });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
});

app.get('/api/auth/me', authMiddleware, async (req, res) => {
  try {
    const found = await db.execute({ sql: 'SELECT * FROM users WHERE id = ?', args: [req.user.id] });
    if (found.rows.length === 0) return res.status(404).json({ error: 'User not found' });
    const row = found.rows[0];
    res.json({ user: sanitizeUser(row), accountSnapshot: encryptAccountSnapshot(row) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/auth/profile', authMiddleware, async (req, res) => {
  try {
    const { name, phone, business_name, city, pincode, state, address, capacity_mta, lat, lng, auth_license, verified_status, materials_accepted } = req.body;
    let finalLat = lat != null && lat !== '' ? Number(lat) : null;
    let finalLng = lng != null && lng !== '' ? Number(lng) : null;
    if ((finalLat == null || finalLng == null) && (address || city || pincode || state)) {
      const geo = await geocodeIndiaLocation({ address, city, state, pincode });
      if (geo) {
        finalLat = geo.lat;
        finalLng = geo.lng;
      }
    }
    const syncTs = Date.now();
    await db.execute({
      sql: `UPDATE users SET name = COALESCE(?, name), phone = COALESCE(?, phone),
            business_name = COALESCE(?, business_name), city = COALESCE(?, city),
            pincode = COALESCE(?, pincode), state = COALESCE(?, state),
            address = COALESCE(?, address), capacity_mta = COALESCE(?, capacity_mta),
            lat = COALESCE(?, lat), lng = COALESCE(?, lng),
            auth_license = COALESCE(?, auth_license), verified_status = COALESCE(?, verified_status),
            materials_accepted = COALESCE(?, materials_accepted),
            sync_ts = ?
            WHERE id = ?`,
      args: [
        name ?? null,
        phone ?? null,
        business_name ?? null,
        city ?? null,
        pincode ?? null,
        state ?? null,
        address ?? null,
        capacity_mta ?? null,
        finalLat,
        finalLng,
        auth_license ?? null,
        verified_status ?? null,
        materials_accepted ?? null,
        syncTs,
        req.user.id,
      ],
    });
    const updated = await db.execute({ sql: 'SELECT * FROM users WHERE id = ?', args: [req.user.id] });
    if (updated.rows.length === 0) return res.status(404).json({ error: 'User not found' });
    const row = updated.rows[0];
    res.json({ user: sanitizeUser(row), accountSnapshot: encryptAccountSnapshot(row) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/auth/account', authMiddleware, async (req, res) => {
  try {
    const uid = req.user.id;
    await db.execute({ sql: 'DELETE FROM listing_messages WHERE sender_id = ?', args: [uid] });
    await db.execute({ sql: 'DELETE FROM waste_offers WHERE buyer_id = ?', args: [uid] });
    await db.execute({ sql: 'DELETE FROM waste_listings WHERE poster_id = ?', args: [uid] });
    await db.execute({ sql: 'DELETE FROM users WHERE id = ?', args: [uid] });
    await db.execute({
      sql: `INSERT INTO audit_logs (actor_email, action, target_type, target_id, details) VALUES (?, 'DELETE_ACCOUNT', 'user', ?, ?)`,
      args: [req.user.email, String(uid), `Account deleted by user (${req.user.role})`],
    });
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Live Market Benchmarks (free Yahoo Finance Chart API with SWR caching & in-flight dedupe)
const MARKET_CACHE_TTL_MS = 5 * 60 * 1000;
const MARKET_STALE_TTL_MS = 15 * 60 * 1000;
const MARKET_COLD_BUDGET_MS = 1200;
const marketCacheByKey = new Map();
const marketInFlightByKey = new Map();

const RANGE_LABELS = {
  '1d': 'Previous Close',
  '5d': '5 Days Ago',
  '1mo': '1 Month Ago',
  '3mo': '3 Months Ago',
  '1y': '1 Year Ago',
};

const MATERIAL_MARKET_MAP = {
  'copper-wire': { symbol: 'HG=F', name: 'COMEX Copper' },
  aluminium: { symbol: 'ALI=F', name: 'LME Aluminium' },
  'circuit-boards': { symbol: 'SI=F', name: 'COMEX Silver (PCB)' },
  'brass-steel': { symbol: 'HG=F', name: 'Copper & Alloy Index' },
  'pet-plastic': { symbol: 'CL=F', name: 'Polymer / Crude Index' },
  appliances: { symbol: 'ALI=F', name: 'Metal & Appliance Index' },
  batteries: { symbol: 'SI=F', name: 'E-Waste & Battery Index' },
  'cardboard-paper': { symbol: 'INR=X', name: 'Domestic Paper / FX' },
};

async function fetchYahooQuote(symbol, range = '1d', compareDate = '') {
  const fetchRange = compareDate ? '1y' : range === '1d' ? '5d' : range;
  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?interval=1d&range=${encodeURIComponent(fetchRange)}`;
  const res = await fetch(url, {
    headers: { 'User-Agent': 'Mozilla/5.0' },
    signal: AbortSignal.timeout(2500),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();
  const result = data?.chart?.result?.[0];
  const meta = result?.meta;
  if (!meta || meta.regularMarketPrice == null) throw new Error('Missing quote');

  const price = Number(meta.regularMarketPrice);
  const timestamps = result?.timestamp || [];
  const closes = result?.indicators?.quote?.[0]?.close || [];

  // Always compute today's daily change vs the most recent prior trading day's close
  let yesterdayClose = Number(meta.chartPreviousClose || price);
  let validClosesCount = 0;
  for (let i = closes.length - 1; i >= 0; i--) {
    if (closes[i] != null) {
      validClosesCount++;
      if (validClosesCount === 2) {
        yesterdayClose = Number(closes[i]);
        break;
      }
    }
  }
  const dailyChangePct = yesterdayClose ? Number((((price - yesterdayClose) / yesterdayClose) * 100).toFixed(2)) : 0;

  let comparePrice = yesterdayClose;
  let actualCompareDate = null;

  if (compareDate && timestamps.length > 0) {
    const targetTs = Math.floor(new Date(`${compareDate}T23:59:59Z`).getTime() / 1000);
    let bestIdx = -1;
    for (let i = 0; i < timestamps.length; i++) {
      if (closes[i] != null && timestamps[i] <= targetTs) {
        bestIdx = i;
      }
    }
    if (bestIdx === -1) {
      bestIdx = closes.findIndex((c) => c != null);
    }
    if (bestIdx !== -1 && closes[bestIdx] != null) {
      comparePrice = Number(closes[bestIdx]);
      actualCompareDate = new Date(timestamps[bestIdx] * 1000).toISOString().slice(0, 10);
    }
  } else if (range !== '1d' && timestamps.length > 0) {
    const firstIdx = closes.findIndex((c) => c != null);
    if (firstIdx !== -1) {
      comparePrice = Number(closes[firstIdx]);
      actualCompareDate = new Date(timestamps[firstIdx] * 1000).toISOString().slice(0, 10);
    }
  } else if (timestamps.length >= 2) {
    // 1d: use second-to-last valid close or chartPreviousClose
    for (let i = timestamps.length - 2; i >= 0; i--) {
      if (closes[i] != null) {
        comparePrice = Number(closes[i]);
        actualCompareDate = new Date(timestamps[i] * 1000).toISOString().slice(0, 10);
        break;
      }
    }
  }

  const changePercent = comparePrice ? Number((((price - comparePrice) / comparePrice) * 100).toFixed(2)) : 0;
  return {
    symbol,
    price,
    prevClose: comparePrice,
    dailyChangePct,
    changePercent,
    compareDate: actualCompareDate,
    currency: meta.currency || 'USD',
  };
}

function refreshMarketBenchmarks(cacheKey, validRange, compareDate, cached) {
  if (marketInFlightByKey.has(cacheKey)) {
    return marketInFlightByKey.get(cacheKey);
  }
  const symbols = ['INR=X', 'HG=F', 'ALI=F', 'SI=F', 'CL=F'];
  const task = Promise.allSettled(symbols.map((s) => fetchYahooQuote(s, validRange, compareDate)))
    .then((results) => {
      const quotes = {};
      for (let i = 0; i < symbols.length; i++) {
        if (results[i].status === 'fulfilled') {
          quotes[symbols[i]] = results[i].value;
        }
      }
      const entry = {
        fetchedAt: Date.now(),
        quotes,
        usdInr: quotes['INR=X']?.price || cached?.usdInr || 85.0,
        range: validRange,
        compareDate: compareDate || null,
      };
      if (Object.keys(quotes).length > 0) {
        marketCacheByKey.set(cacheKey, entry);
        return entry;
      }
      return cached || entry;
    })
    .finally(() => {
      marketInFlightByKey.delete(cacheKey);
    });
  marketInFlightByKey.set(cacheKey, task);
  return task;
}

async function getLiveMarketBenchmarks({ range = '1d', compareDate = '', forceRefresh = false } = {}) {
  const validRange = RANGE_LABELS[range] ? range : '1d';
  const cacheKey = `${validRange}|${compareDate}`;
  const now = Date.now();
  const cached = marketCacheByKey.get(cacheKey);

  if (!forceRefresh && cached) {
    const age = now - cached.fetchedAt;
    if (age < MARKET_CACHE_TTL_MS) {
      return cached;
    }
    if (age < MARKET_STALE_TTL_MS) {
      // Stale-while-revalidate: serve immediately and refresh in background
      refreshMarketBenchmarks(cacheKey, validRange, compareDate, cached).catch(() => {});
      return cached;
    }
  }

  const inFlight = refreshMarketBenchmarks(cacheKey, validRange, compareDate, cached);
  if (forceRefresh) {
    return inFlight;
  }

  // On cold start without cache, avoid stalling the API response if Yahoo Finance is slow
  const fallbackEntry = cached || {
    fetchedAt: 0,
    quotes: {},
    usdInr: 85.0,
    range: validRange,
    compareDate: compareDate || null,
  };
  return Promise.race([
    inFlight,
    new Promise((resolve) => setTimeout(() => resolve(fallbackEntry), MARKET_COLD_BUDGET_MS)),
  ]);
}

// Public Materials & Recyclers
app.get('/api/materials', async (req, res) => {
  const forceRefresh = req.query.refresh === '1';
  const range = RANGE_LABELS[req.query.range] ? req.query.range : '1d';
  const compareDate = /^\d{4}-\d{2}-\d{2}$/.test(req.query.compareDate || '') ? req.query.compareDate : '';

  const [result, market] = await Promise.all([
    db.execute('SELECT * FROM materials WHERE is_active = 1 ORDER BY id ASC'),
    getLiveMarketBenchmarks({ range, compareDate, forceRefresh }).catch(() => ({ quotes: {}, usdInr: 85.0 })),
  ]);

  const quotes = market?.quotes || {};
  const usdInr = market?.usdInr || 85.0;
  const materials = result.rows.map((m) => {
    const mapping = MATERIAL_MARKET_MAP[m.slug];
    const quote = mapping ? quotes[mapping.symbol] : null;
    const dailyFactor = quote ? 1 + quote.dailyChangePct / 100 : 1;
    const liveMin = quote ? Math.max(1, Math.round(m.min_price * dailyFactor)) : m.min_price;
    const liveMax = quote ? Math.max(1, Math.round(m.max_price * dailyFactor)) : m.max_price;

    const changePercent = quote ? quote.changePercent : 0;
    const rangeFactor = 1 + changePercent / 100;
    const prevMin = quote && rangeFactor > 0 ? Math.max(1, Math.round(liveMin / rangeFactor)) : liveMin;
    const prevMax = quote && rangeFactor > 0 ? Math.max(1, Math.round(liveMax / rangeFactor)) : liveMax;
    const diffMin = liveMin - prevMin;
    const diffMax = liveMax - prevMax;
    const trend = changePercent > 0.05 ? 'up' : changePercent < -0.05 ? 'down' : 'flat';

    let marketDisplay = null;
    if (quote) {
      if (mapping.symbol === 'HG=F') {
        const spotInrKg = Math.round(quote.price * 2.20462 * usdInr);
        marketDisplay = `$${quote.price.toFixed(2)}/lb · ₹${spotInrKg.toLocaleString('en-IN')}/kg spot`;
      } else if (mapping.symbol === 'ALI=F') {
        const spotInrKg = Math.round((quote.price / 1000) * usdInr);
        marketDisplay = `$${Math.round(quote.price).toLocaleString('en-US')}/t · ₹${spotInrKg.toLocaleString('en-IN')}/kg spot`;
      } else if (mapping.symbol === 'SI=F') {
        marketDisplay = `$${quote.price.toFixed(2)}/oz silver spot`;
      } else if (mapping.symbol === 'CL=F') {
        marketDisplay = `$${quote.price.toFixed(2)}/bbl crude`;
      } else if (mapping.symbol === 'INR=X') {
        marketDisplay = `₹${quote.price.toFixed(2)} / USD`;
      }
    }

    return {
      ...m,
      base_min_price: m.min_price,
      base_max_price: m.max_price,
      min_price: liveMin,
      max_price: liveMax,
      prev_min_price: prevMin,
      prev_max_price: prevMax,
      diff_min: diffMin,
      diff_max: diffMax,
      change_percent: changePercent,
      trend,
      compare_date: quote?.compareDate || null,
      compare_label: compareDate ? `vs ${quote?.compareDate || compareDate}` : `vs ${RANGE_LABELS[range]}`,
      market_symbol: mapping?.symbol || null,
      market_name: mapping?.name || 'Local Market',
      market_price: quote?.price || null,
      market_prev_price: quote?.prevClose || null,
      market_currency: quote?.currency || 'USD',
      market_display: marketDisplay,
    };
  });

  if (!forceRefresh) {
    res.set('Cache-Control', 'public, max-age=30, s-maxage=120, stale-while-revalidate=300');
  }
  res.json({
    materials,
    market_meta: {
      live: Object.keys(quotes).length > 0,
      source: 'Yahoo Finance Commodity & FX Feed',
      range,
      compare_date: compareDate || null,
      usd_inr: market?.usdInr || null,
      updated_at: market?.fetchedAt ? new Date(market.fetchedAt).toISOString() : null,
    },
  });
});

app.post('/api/materials', authMiddleware, async (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Admin only' });
  const { slug, name, category, min_price, max_price, unit = 'kg', co2_per_kg = 1.6, description = '', icon_name = 'recycle' } = req.body;
  const result = await db.execute({
    sql: `INSERT INTO materials (slug, name, category, min_price, max_price, unit, co2_per_kg, description, icon_name)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    args: [slug, name, category, Number(min_price), Number(max_price), unit, Number(co2_per_kg), description, icon_name],
  });
  await db.execute({
    sql: `INSERT INTO audit_logs (actor_email, action, target_type, target_id, details) VALUES (?, 'CREATE_MATERIAL', 'material', ?, ?)`,
    args: [req.user.email, String(result.lastInsertRowid), `Added ${name} (₹${min_price}-₹${max_price}/${unit})`],
  });
  const created = await db.execute({ sql: 'SELECT * FROM materials WHERE id = ?', args: [Number(result.lastInsertRowid)] });
  res.status(201).json({ material: created.rows[0] });
});

app.put('/api/materials/:id', authMiddleware, async (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Admin only' });
  const { min_price, max_price, is_active } = req.body;
  await db.execute({
    sql: `UPDATE materials SET min_price = COALESCE(?, min_price), max_price = COALESCE(?, max_price),
          is_active = COALESCE(?, is_active) WHERE id = ?`,
    args: [min_price ?? null, max_price ?? null, is_active ?? null, Number(req.params.id)],
  });
  await db.execute({
    sql: `INSERT INTO audit_logs (actor_email, action, target_type, target_id, details) VALUES (?, 'UPDATE_MATERIAL_RATE', 'material', ?, ?)`,
    args: [req.user.email, req.params.id, `Updated rate to ₹${min_price}-₹${max_price}`],
  });
  const updated = await db.execute({ sql: 'SELECT * FROM materials WHERE id = ?', args: [Number(req.params.id)] });
  res.json({ material: updated.rows[0] });
});

app.get('/api/recyclers', async (req, res) => {
  const { city, state, material } = req.query;
  const result = await db.execute(
    `SELECT * FROM users
     WHERE role = 'recycler' AND is_active = 1
     ORDER BY CASE
       WHEN email NOT LIKE 'spcb-rec-%' AND id > 7 THEN 0
       WHEN capacity_mta > 0 THEN 1
       ELSE 2
     END, id DESC`
  );
  const dbRecyclers = result.rows.map(sanitizeUser);
  const seenKeys = new Set(
    dbRecyclers.map((r) => `${String(r.business_name || r.name || '').trim().toLowerCase()}::${String(r.city || '').trim().toLowerCase()}`)
  );
  const directoryRecyclers = SPCB_DIRECTORY_RECYCLERS.filter(
    (r) => !seenKeys.has(`${String(r.business_name || '').trim().toLowerCase()}::${String(r.city || '').trim().toLowerCase()}`)
  );
  let recyclers = [...dbRecyclers, ...directoryRecyclers];
  if (state) {
    recyclers = recyclers.filter(r => (r.state || '').toLowerCase() === state.toLowerCase());
  }
  if (city) {
    const q = city.toLowerCase();
    recyclers = recyclers.filter(r =>
      (r.city || '').toLowerCase().includes(q) ||
      (r.pincode || '').includes(city) ||
      (r.state || '').toLowerCase().includes(q) ||
      (r.address || '').toLowerCase().includes(q) ||
      (r.business_name || '').toLowerCase().includes(q)
    );
  }
  if (material) {
    recyclers = recyclers.filter(r => (r.materials_accepted || '').toLowerCase().includes(material.toLowerCase()));
  }
  res.set('Cache-Control', 'public, max-age=30, s-maxage=120, stale-while-revalidate=300');
  res.json({ recyclers });
});

// Pickups
app.get('/api/pickups', authMiddleware, async (req, res) => {
  let result;
  if (req.user.role === 'admin') {
    result = await db.execute(`
      SELECT p.*, u.name as seller_name, u.email as seller_email, u.phone as seller_phone,
             r.business_name as recycler_name
      FROM pickups p
      LEFT JOIN users u ON p.seller_id = u.id
      LEFT JOIN users r ON p.recycler_id = r.id
      ORDER BY p.id DESC
    `);
  } else if (req.user.role === 'recycler') {
    result = await db.execute({
      sql: `SELECT p.*, u.name as seller_name, u.email as seller_email, u.phone as seller_phone,
                   r.business_name as recycler_name
            FROM pickups p
            LEFT JOIN users u ON p.seller_id = u.id
            LEFT JOIN users r ON p.recycler_id = r.id
            WHERE p.recycler_id = ? OR p.recycler_id IS NULL
            ORDER BY p.id DESC`,
      args: [req.user.id],
    });
  } else {
    result = await db.execute({
      sql: `SELECT p.*, u.name as seller_name, u.email as seller_email,
                   r.business_name as recycler_name
            FROM pickups p
            LEFT JOIN users u ON p.seller_id = u.id
            LEFT JOIN users r ON p.recycler_id = r.id
            WHERE p.seller_id = ?
            ORDER BY p.id DESC`,
      args: [req.user.id],
    });
  }
  const pickups = (result.rows || []).map((p) => {
    if (!p.recycler_name && p.recycler_id != null) {
      const dirRec = DIRECTORY_RECYCLER_MAP.get(Number(p.recycler_id));
      if (dirRec) return { ...p, recycler_name: dirRec.business_name };
    }
    return p;
  });
  res.json({ pickups });
});

app.post('/api/pickups', authMiddleware, async (req, res) => {
  try {
    const { material_id, recycler_id = null, estimated_weight_kg, pickup_address, pincode = '560038', scheduled_date, scheduled_slot = '10:00 AM - 12:00 PM', payout_method = 'UPI', notes = '' } = req.body;
    const matRes = await db.execute({ sql: 'SELECT * FROM materials WHERE id = ?', args: [Number(material_id)] });
    if (matRes.rows.length === 0) return res.status(404).json({ error: 'Material not found' });
    const mat = matRes.rows[0];
    const weight = Math.max(0.5, Number(estimated_weight_kg) || 1);
    const estMin = Math.round(mat.min_price * weight);
    const estMax = Math.round(mat.max_price * weight);
    const code = `KC-PK-${Math.floor(1000 + Math.random() * 9000)}`;

    const insertRes = await db.execute({
      sql: `INSERT INTO pickups (code, seller_id, recycler_id, material_id, material_name, estimated_weight_kg, estimated_min, estimated_max, payout_method, pickup_address, pincode, scheduled_date, scheduled_slot, status, notes)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'requested', ?)`,
      args: [code, req.user.id, recycler_id ? Number(recycler_id) : null, mat.id, mat.name, weight, estMin, estMax, payout_method, pickup_address, pincode, scheduled_date || new Date().toISOString().slice(0, 10), scheduled_slot, notes],
    });

    await db.execute({
      sql: `INSERT INTO audit_logs (actor_email, action, target_type, target_id, details) VALUES (?, 'CREATE_PICKUP', 'pickup', ?, ?)`,
      args: [req.user.email, code, `${weight} ${mat.unit} of ${mat.name}`],
    });

    const created = await db.execute({ sql: 'SELECT * FROM pickups WHERE id = ?', args: [Number(insertRes.lastInsertRowid)] });
    res.status(201).json({ pickup: created.rows[0] });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.patch('/api/pickups/:id', authMiddleware, async (req, res) => {
  try {
    const { status, quoted_amount, actual_weight_kg, final_payout, notes } = req.body;
    const id = Number(req.params.id);
    const existing = await db.execute({ sql: 'SELECT * FROM pickups WHERE id = ?', args: [id] });
    if (existing.rows.length === 0) return res.status(404).json({ error: 'Pickup not found' });

    const current = existing.rows[0];
    await db.execute({
      sql: `UPDATE pickups SET
              status = COALESCE(?, status),
              quoted_amount = COALESCE(?, quoted_amount),
              actual_weight_kg = COALESCE(?, actual_weight_kg),
              final_payout = COALESCE(?, final_payout),
              recycler_id = COALESCE(recycler_id, ?),
              notes = COALESCE(?, notes),
              updated_at = datetime('now')
            WHERE id = ?`,
      args: [
        status ?? null,
        quoted_amount !== undefined ? Number(quoted_amount) : null,
        actual_weight_kg !== undefined ? Number(actual_weight_kg) : null,
        final_payout !== undefined ? Number(final_payout) : null,
        req.user.role === 'recycler' ? req.user.id : null,
        notes ?? null,
        id,
      ],
    });

    await db.execute({
      sql: `INSERT INTO audit_logs (actor_email, action, target_type, target_id, details) VALUES (?, 'UPDATE_PICKUP', 'pickup', ?, ?)`,
      args: [req.user.email, current.code, `Status -> ${status || current.status}`],
    });

    const updated = await db.execute({ sql: 'SELECT * FROM pickups WHERE id = ?', args: [id] });
    res.json({ pickup: updated.rows[0] });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Admin endpoints
app.get('/api/admin/overview', authMiddleware, async (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Admin only' });
  const usersRes = await db.execute('SELECT * FROM users ORDER BY id DESC');
  const pickupsRes = await db.execute(`
    SELECT p.*, u.name as seller_name, r.business_name as recycler_name
    FROM pickups p
    LEFT JOIN users u ON p.seller_id = u.id
    LEFT JOIN users r ON p.recycler_id = r.id
    ORDER BY p.id DESC
  `);
  const disputesRes = await db.execute('SELECT * FROM disputes ORDER BY id DESC');
  const auditRes = await db.execute('SELECT * FROM audit_logs ORDER BY id DESC LIMIT 50');

  res.json({
    users: usersRes.rows.map(sanitizeUser),
    pickups: pickupsRes.rows,
    disputes: disputesRes.rows,
    audit_logs: auditRes.rows,
  });
});

app.patch('/api/admin/users/:id', authMiddleware, async (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Admin only' });
  const { verified_status, is_active } = req.body;
  const id = Number(req.params.id);
  await db.execute({
    sql: `UPDATE users SET verified_status = COALESCE(?, verified_status), is_active = COALESCE(?, is_active) WHERE id = ?`,
    args: [verified_status ?? null, is_active !== undefined ? (is_active ? 1 : 0) : null, id],
  });
  await db.execute({
    sql: `INSERT INTO audit_logs (actor_email, action, target_type, target_id, details) VALUES (?, 'ADMIN_USER_UPDATE', 'user', ?, ?)`,
    args: [req.user.email, String(id), `verified_status=${verified_status}, is_active=${is_active}`],
  });
  const updated = await db.execute({ sql: 'SELECT * FROM users WHERE id = ?', args: [id] });
  res.json({ user: sanitizeUser(updated.rows[0]) });
});

app.patch('/api/admin/disputes/:id', authMiddleware, async (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Admin only' });
  const { status, resolution_note } = req.body;
  const id = Number(req.params.id);
  await db.execute({
    sql: `UPDATE disputes SET status = COALESCE(?, status), resolution_note = COALESCE(?, resolution_note) WHERE id = ?`,
    args: [status ?? null, resolution_note ?? null, id],
  });
  await db.execute({
    sql: `INSERT INTO audit_logs (actor_email, action, target_type, target_id, details) VALUES (?, 'RESOLVE_DISPUTE', 'dispute', ?, ?)`,
    args: [req.user.email, String(id), resolution_note || 'Dispute updated'],
  });
  const updated = await db.execute({ sql: 'SELECT * FROM disputes WHERE id = ?', args: [id] });
  res.json({ dispute: updated.rows[0] });
});

app.post('/api/disputes', authMiddleware, async (req, res) => {
  try {
    const { pickup_id, pickup_code, reason } = req.body;
    if (!pickup_code || !reason) {
      return res.status(400).json({ error: 'Pickup code and reason are required.' });
    }
    const result = await db.execute({
      sql: `INSERT INTO disputes (pickup_id, pickup_code, raised_by_name, reason, status)
            VALUES (?, ?, ?, ?, 'open')`,
      args: [Number(pickup_id) || 0, pickup_code, req.user.name, reason],
    });
    await db.execute({
      sql: `INSERT INTO audit_logs (actor_email, action, target_type, target_id, details) VALUES (?, 'RAISE_DISPUTE', 'dispute', ?, ?)`,
      args: [req.user.email, pickup_code, reason],
    });
    const created = await db.execute({ sql: 'SELECT * FROM disputes WHERE id = ?', args: [Number(result.lastInsertRowid)] });
    res.status(201).json({ dispute: created.rows[0] });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Open Waste Marketplace Listings
app.get('/api/listings', async (_req, res) => {
  res.set('Cache-Control', 'no-store');
  try {
    const listingsRes = await db.execute('SELECT * FROM waste_listings ORDER BY id DESC');
    const offersRes = await db.execute('SELECT * FROM waste_offers ORDER BY id DESC');
    const offersByListing = {};
    for (const o of offersRes.rows) {
      if (!offersByListing[o.listing_id]) offersByListing[o.listing_id] = [];
      offersByListing[o.listing_id].push(o);
    }
    const listings = listingsRes.rows.map((l) => ({
      ...l,
      offers: offersByListing[l.id] || [],
    }));
    res.json({ listings, ephemeral: isEphemeralVercelDb() });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/listings/:id', async (req, res) => {
  res.set('Cache-Control', 'no-store');
  try {
    const listingId = Number(req.params.id);
    const listingRes = await db.execute({ sql: 'SELECT * FROM waste_listings WHERE id = ?', args: [listingId] });
    if (listingRes.rows.length === 0) {
      return res.status(404).json({ error: 'Listing not found', ephemeral: isEphemeralVercelDb() });
    }
    const offersRes = await db.execute({ sql: 'SELECT * FROM waste_offers WHERE listing_id = ? ORDER BY id DESC', args: [listingId] });
    res.json({
      listing: { ...listingRes.rows[0], offers: offersRes.rows || [] },
      ephemeral: isEphemeralVercelDb(),
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/listings', authMiddleware, async (req, res) => {
  try {
    const {
      title,
      material_category,
      weight_kg,
      unit = 'kg',
      asking_price = 0,
      listing_type = 'sell',
      city = 'Bengaluru',
      pincode = '560038',
      area = 'Indiranagar',
      description = '',
      photo_data = '',
    } = req.body;
    if (!title || !material_category || !weight_kg) {
      return res.status(400).json({ error: 'Title, material category, and weight are required.' });
    }
    const code = `KC-WL-${Math.floor(2000 + Math.random() * 8000)}`;
    const priceVal = listing_type === 'free' ? 0 : Math.max(0, Number(asking_price) || 0);
    const posterEmail = normalizeEmail(req.user.email);
    let posterRow = posterEmail
      ? await db.execute({ sql: 'SELECT id, name, business_name, role FROM users WHERE email = ?', args: [posterEmail] })
      : { rows: [] };
    if (posterRow.rows.length === 0) {
      posterRow = await db.execute({ sql: 'SELECT id, name, business_name, role FROM users WHERE id = ?', args: [req.user.id] });
    }
    const posterId = posterRow.rows[0]?.id ?? req.user.id;
    const posterName = posterRow.rows[0]?.business_name || posterRow.rows[0]?.name || req.user.name || 'Member';
    const posterRole = posterRow.rows[0]?.role || req.user.role || 'collector';

    const result = await db.execute({
      sql: `INSERT INTO waste_listings (code, poster_id, poster_email, poster_name, poster_role, title, material_category, weight_kg, unit, asking_price, listing_type, city, pincode, area, description, photo_data, status)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'open')`,
      args: [
        code,
        posterId,
        posterEmail,
        posterName,
        posterRole,
        String(title),
        String(material_category),
        Number(weight_kg),
        String(unit || 'kg'),
        priceVal,
        String(listing_type || 'sell'),
        String(city || 'Bengaluru'),
        String(pincode || '560038'),
        String(area || 'Indiranagar'),
        String(description || ''),
        String(photo_data || ''),
      ],
    });

    await db.execute({
      sql: `INSERT INTO audit_logs (actor_email, action, target_type, target_id, details) VALUES (?, 'POST_WASTE_LISTING', 'listing', ?, ?)`,
      args: [req.user.email, code, `${title} (${weight_kg} ${unit})`],
    });

    const created = await db.execute({ sql: 'SELECT * FROM waste_listings WHERE id = ?', args: [Number(result.lastInsertRowid)] });
    res.status(201).json({ listing: { ...created.rows[0], offers: [] } });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/listings/:id/interest', authMiddleware, async (req, res) => {
  try {
    const listingId = Number(req.params.id);
    const { offer_price = 0, pickup_time = 'Tomorrow, 10:00 AM - 12:00 PM', message = '' } = req.body;
    const found = await db.execute({ sql: 'SELECT * FROM waste_listings WHERE id = ?', args: [listingId] });
    if (found.rows.length === 0) return res.status(404).json({ error: 'Listing not found' });

    const result = await db.execute({
      sql: `INSERT INTO waste_offers (listing_id, buyer_id, buyer_email, buyer_name, buyer_role, offer_price, pickup_time, message, status)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending')`,
      args: [listingId, req.user.id, normalizeEmail(req.user.email), req.user.name, req.user.role, Number(offer_price), pickup_time, message],
    });

    await db.execute({
      sql: `INSERT INTO audit_logs (actor_email, action, target_type, target_id, details) VALUES (?, 'INTEREST_OFFER', 'listing', ?, ?)`,
      args: [req.user.email, found.rows[0].code, `Offer ₹${offer_price} by ${req.user.name}`],
    });

    const created = await db.execute({ sql: 'SELECT * FROM waste_offers WHERE id = ?', args: [Number(result.lastInsertRowid)] });
    res.status(201).json({ offer: created.rows[0] });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.patch('/api/listings/:id/accept-offer', authMiddleware, async (req, res) => {
  try {
    const listingId = Number(req.params.id);
    const { offer_id } = req.body;
    const offerRes = await db.execute({ sql: 'SELECT * FROM waste_offers WHERE id = ? AND listing_id = ?', args: [Number(offer_id), listingId] });
    if (offerRes.rows.length === 0) return res.status(404).json({ error: 'Offer not found' });
    const offer = offerRes.rows[0];

    await db.execute({ sql: "UPDATE waste_offers SET status = 'declined' WHERE listing_id = ?", args: [listingId] });
    await db.execute({ sql: "UPDATE waste_offers SET status = 'accepted' WHERE id = ?", args: [offer.id] });
    await db.execute({
      sql: "UPDATE waste_listings SET status = 'claimed', claimed_by_id = ?, claimed_by_name = ? WHERE id = ?",
      args: [offer.buyer_id, offer.buyer_name, listingId],
    });

    const updated = await db.execute({ sql: 'SELECT * FROM waste_listings WHERE id = ?', args: [listingId] });
    res.json({ listing: updated.rows[0] });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.patch('/api/listings/:id/complete', authMiddleware, async (req, res) => {
  try {
    const listingId = Number(req.params.id);
    await db.execute({ sql: "UPDATE waste_listings SET status = 'completed' WHERE id = ?", args: [listingId] });
    const updated = await db.execute({ sql: 'SELECT * FROM waste_listings WHERE id = ?', args: [listingId] });
    res.json({ listing: updated.rows[0] });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Real-Time Listing Chat Messages
app.get('/api/listings/:id/messages', async (req, res) => {
  res.set('Cache-Control', 'no-store');
  try {
    const listingId = Number(req.params.id);
    const result = await db.execute({
      sql: 'SELECT * FROM listing_messages WHERE listing_id = ? ORDER BY id ASC',
      args: [listingId],
    });
    res.json({ messages: result.rows, ephemeral: isEphemeralVercelDb() });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/listings/:id/messages', authMiddleware, async (req, res) => {
  try {
    const listingId = Number(req.params.id);
    const text = String(req.body?.message || '').trim();
    if (!text) return res.status(400).json({ error: 'Message cannot be empty' });

    const listingFound = await db.execute({ sql: 'SELECT id FROM waste_listings WHERE id = ?', args: [listingId] });
    if (listingFound.rows.length === 0) {
      return res.status(404).json({ error: 'Listing not found' });
    }

    const senderRow = await db.execute({ sql: 'SELECT name, business_name FROM users WHERE id = ?', args: [req.user.id] });
    const senderName = senderRow.rows[0]?.business_name || senderRow.rows[0]?.name || req.user.name;

    const result = await db.execute({
      sql: `INSERT INTO listing_messages (listing_id, sender_id, sender_email, sender_name, sender_role, message)
            VALUES (?, ?, ?, ?, ?, ?)`,
      args: [listingId, req.user.id, normalizeEmail(req.user.email), senderName, req.user.role, text],
    });
    const created = await db.execute({
      sql: 'SELECT * FROM listing_messages WHERE id = ?',
      args: [Number(result.lastInsertRowid)],
    });
    res.status(201).json({ message: created.rows[0] });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Free Scrap Photo Classification API (visual feature scoring + live market rates)
app.post('/api/classify-scrap', async (req, res) => {
  try {
    const f = req.body?.features || {};
    const fname = String(f.filename || '').toLowerCase();

    const scores = {
      'circuit-boards': (Number(f.pcbRatio) || 0) * 3.2 + (Number(f.edgeDensity) || 0) * 0.8,
      'copper-wire': (Number(f.copperRatio) || 0) * 3.0 + (Number(f.edgeDensity) || 0) * 0.4,
      aluminium: (Number(f.silverRatio) || 0) * 2.1 + (Number(f.edgeDensity) || 0) * 0.5,
      'cardboard-paper': (Number(f.kraftRatio) || 0) * 2.4,
      'pet-plastic': (Number(f.plasticRatio) || 0) * 2.3,
      batteries: (Number(f.darkRatio) || 0) * 2.0,
      'brass-steel': (Number(f.copperRatio) || 0) * 1.4 + (Number(f.silverRatio) || 0) * 1.1,
      appliances: (Number(f.darkRatio) || 0) * 1.1 + (Number(f.silverRatio) || 0) * 1.2 + (Number(f.edgeDensity) || 0) * 0.6,
    };

    if (fname.includes('pcb') || fname.includes('board') || fname.includes('motherboard') || fname.includes('cpu')) {
      scores['circuit-boards'] += 1.5;
    }
    if (fname.includes('copper') || fname.includes('wire') || fname.includes('cable')) {
      scores['copper-wire'] += 1.5;
    }
    if (fname.includes('alum') || fname.includes('can') || fname.includes('foil')) {
      scores.aluminium += 1.5;
    }
    if (fname.includes('paper') || fname.includes('cardboard') || fname.includes('carton') || fname.includes('book')) {
      scores['cardboard-paper'] += 1.5;
    }
    if (fname.includes('plastic') || fname.includes('pet') || fname.includes('bottle')) {
      scores['pet-plastic'] += 1.5;
    }
    if (fname.includes('battery') || fname.includes('inverter') || fname.includes('ups')) {
      scores.batteries += 1.5;
    }
    if (fname.includes('brass') || fname.includes('steel') || fname.includes('loha') || fname.includes('iron')) {
      scores['brass-steel'] += 1.5;
    }
    if (fname.includes('laptop') || fname.includes('tv') || fname.includes('fridge') || fname.includes('appliance')) {
      scores.appliances += 1.5;
    }

    const sorted = Object.entries(scores).sort((a, b) => b[1] - a[1]);
    const bestSlug = sorted[0][0];
    const bestScore = sorted[0][1];
    const confidence = `${Math.min(97, Math.max(76, Math.round(74 + bestScore * 14)))}%`;

    const reasons = {
      'circuit-boards': 'Detected PCB solder-mask tones & fine electronic trace density',
      'copper-wire': 'Detected warm metallic copper/orange sheen & wire texture',
      aluminium: 'Detected bright silver-gray metallic reflectance',
      'cardboard-paper': 'Detected matte kraft/paper tones & low surface glare',
      'pet-plastic': 'Detected cool translucent/rigid polymer highlights',
      batteries: 'Detected dense dark casing profile typical of lead-acid/UPS units',
      'brass-steel': 'Detected mixed alloy/metallic luster & heavy edge contrast',
      appliances: 'Detected multi-material chassis & glass/metal contrast',
    };

    const [matRes, market, recRes] = await Promise.all([
      db.execute({ sql: 'SELECT * FROM materials WHERE slug = ? AND is_active = 1', args: [bestSlug] }),
      getLiveMarketBenchmarks({ range: '1d' }).catch(() => ({ quotes: {} })),
      db.execute(
        "SELECT id, business_name, name, city, pincode FROM users WHERE role = 'recycler' AND is_active = 1 ORDER BY CASE WHEN capacity_mta > 0 THEN 0 ELSE 1 END, id ASC LIMIT 1"
      ),
    ]);

    const m = matRes.rows[0];
    if (!m) return res.status(404).json({ error: 'Material not found' });

    const mapping = MATERIAL_MARKET_MAP[m.slug];
    const quote = mapping ? market?.quotes?.[mapping.symbol] : null;
    const factor = quote ? 1 + quote.dailyChangePct / 100 : 1;
    const minPrice = Math.max(1, Math.round(m.min_price * factor));
    const maxPrice = Math.max(1, Math.round(m.max_price * factor));
    const pct = quote ? quote.changePercent : 0;

    res.json({
      classification: {
        material_id: m.id,
        slug: m.slug,
        name: m.name,
        category: m.category,
        min_price: minPrice,
        max_price: maxPrice,
        unit: m.unit,
        change_percent: pct,
        trend: pct > 0.05 ? 'up' : pct < -0.05 ? 'down' : 'flat',
        confidence,
        reason: reasons[bestSlug] || 'Matched visual & material characteristics',
        recommended_recycler: recRes.rows[0] || null,
      },
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Notifications Feed: Chat/Offers (recipient-only), New Products (other users), & Live Price Hikes/Drops
app.get('/api/notifications', async (req, res) => {
  res.set('Cache-Control', 'no-store');
  try {
    let currentUser = null;
    const authHeader = req.headers.authorization || '';
    if (authHeader.startsWith('Bearer ')) {
      try {
        const decoded = jwt.verify(authHeader.slice(7), JWT_SECRET);
        if (decoded?.tokenType === 'session' && !decoded?.purpose) {
          currentUser = { ...decoded, email: normalizeEmail(decoded.email) };
          if (isEphemeralVercelDb()) {
            const syncToken = req.headers['x-kc-account-sync'];
            if (syncToken) {
              await hydrateUserFromSnapshot(syncToken, currentUser.email);
            }
            if (currentUser.email) {
              const localRow = await db.execute({ sql: 'SELECT id FROM users WHERE email = ?', args: [currentUser.email] });
              if (localRow.rows.length > 0) {
                currentUser.id = localRow.rows[0].id;
              }
            }
          }
        }
      } catch {
        currentUser = null;
      }
    }

    const isCurrentUser = (targetId, targetEmail) => {
      if (!currentUser) return false;
      const cleanTargetEmail = normalizeEmail(targetEmail);
      if (cleanTargetEmail && currentUser.email) {
        return cleanTargetEmail === currentUser.email;
      }
      return targetId != null && Number(targetId) === Number(currentUser.id);
    };

    const queries = [
      db.execute(
        "SELECT id, poster_id, poster_email, title, weight_kg, unit, city, area, asking_price, listing_type, created_at FROM waste_listings WHERE status = 'open' ORDER BY id DESC LIMIT 10"
      ),
      db.execute('SELECT * FROM materials WHERE is_active = 1 ORDER BY id ASC'),
      getLiveMarketBenchmarks({ range: '1d' }).catch(() => ({ quotes: {} })),
    ];

    if (currentUser) {
      queries.push(
        db.execute(
          `SELECT o.*, l.title as listing_title, l.weight_kg, l.unit, l.poster_id, l.poster_email
           FROM waste_offers o
           LEFT JOIN waste_listings l ON o.listing_id = l.id
           ORDER BY o.id DESC LIMIT 15`
        ),
        db.execute(
          `SELECT m.*, l.title as listing_title, l.poster_id, l.poster_email, l.claimed_by_id
           FROM listing_messages m
           LEFT JOIN waste_listings l ON m.listing_id = l.id
           ORDER BY m.id DESC LIMIT 20`
        ),
        db.execute({
          sql: `SELECT DISTINCT listing_id FROM listing_messages WHERE sender_id = ? OR (sender_email != '' AND sender_email = ?)
                UNION
                SELECT DISTINCT listing_id FROM waste_offers WHERE buyer_id = ? OR (buyer_email != '' AND buyer_email = ?)`,
          args: [currentUser.id, currentUser.email, currentUser.id, currentUser.email],
        }),
        db.execute({
          sql: `SELECT * FROM pickups WHERE seller_id = ? OR recycler_id = ? ORDER BY id DESC LIMIT 5`,
          args: [currentUser.id, currentUser.id],
        })
      );
    }

    const [listingsRes, matRes, market, offersRes, chatRes, participatedRes, pickupsRes] = await Promise.all(queries);

    const notifications = [];

    // 1. Live Price Hikes & Drops
    const quotes = market?.quotes || {};
    for (const m of matRes.rows) {
      const mapping = MATERIAL_MARKET_MAP[m.slug];
      const quote = mapping ? quotes[mapping.symbol] : null;
      if (!quote) continue;
      const pct = quote.changePercent;
      if (Math.abs(pct) < 0.1) continue;
      const isUp = pct > 0;
      const factor = 1 + quote.dailyChangePct / 100;
      const liveMin = Math.max(1, Math.round(m.min_price * factor));
      const liveMax = Math.max(1, Math.round(m.max_price * factor));
      notifications.push({
        id: `price-${m.slug}-${isUp ? 'up' : 'down'}`,
        type: 'price',
        trend: isUp ? 'up' : 'down',
        title: `${m.name}`,
        body: `₹${liveMin}–₹${liveMax}/${m.unit} · ${isUp ? 'Up' : 'Down'} vs yesterday`,
        badge: `${isUp ? '▲ +' : '▼ '}${pct.toFixed(1)}%`,
        time: 'Live',
        link: '/materials',
      });
    }

    // 2. New Products with Weight (never notify the poster about their own listing)
    let addedProducts = 0;
    for (const l of listingsRes.rows) {
      if (isCurrentUser(l.poster_id, l.poster_email)) continue;
      const priceLabel = l.listing_type === 'free' ? 'Free pickup' : `₹${l.asking_price}`;
      notifications.push({
        id: `product-${l.id}`,
        type: 'product',
        title: `New Waste Product · ${l.weight_kg} ${l.unit}`,
        body: `${l.title} (${priceLabel}) in ${l.area || l.city}`,
        badge: `${l.weight_kg} ${l.unit}`,
        time: l.created_at || 'Recent',
        link: `/marketplace?listing=${l.id}`,
      });
      addedProducts++;
      if (addedProducts >= 5) break;
    }

    // 3. Chat & Offer Messages (only for logged-in recipients; never notify the sender)
    if (currentUser) {
      const participatedIds = new Set((participatedRes?.rows || []).map((r) => Number(r.listing_id)));

      let addedChats = 0;
      for (const m of chatRes?.rows || []) {
        if (isCurrentUser(m.sender_id, m.sender_email)) continue;
        const isListingOwner = isCurrentUser(m.poster_id, m.poster_email);
        const isClaimer = m.claimed_by_id != null && Number(m.claimed_by_id) === Number(currentUser.id);
        const isParticipant = participatedIds.has(Number(m.listing_id));
        if (!isListingOwner && !isClaimer && !isParticipant) continue;

        notifications.push({
          id: `msg-${m.id}`,
          type: 'chat',
          title: `Message from ${m.sender_name}`,
          body: `"${m.message}" · ${m.listing_title || 'Waste Listing'}`,
          badge: 'Chat',
          time: m.created_at || 'Recent',
          link: `/marketplace?listing=${m.listing_id}`,
        });
        addedChats++;
        if (addedChats >= 5) break;
      }

      let addedOffers = 0;
      for (const o of offersRes?.rows || []) {
        if (isCurrentUser(o.buyer_id, o.buyer_email)) continue;
        if (!isCurrentUser(o.poster_id, o.poster_email)) continue;

        notifications.push({
          id: `offer-${o.id}`,
          type: 'chat',
          title: `Offer from ${o.buyer_name}`,
          body: `${o.message ? `"${o.message}"` : `Offered ₹${o.offer_price}`} · ${o.listing_title || 'Waste Listing'}`,
          badge: Number(o.offer_price) > 0 ? `₹${o.offer_price}` : 'Free',
          time: o.created_at || 'Recent',
          link: `/marketplace?listing=${o.listing_id}`,
        });
        addedOffers++;
        if (addedOffers >= 5) break;
      }

      // 4. Personal Pickup Updates (don't notify seller of their own new 'requested' submission)
      for (const p of pickupsRes?.rows || []) {
        if (p.status === 'requested' && Number(p.seller_id) === Number(currentUser.id)) continue;
        const statusLabel = p.status ? p.status.charAt(0).toUpperCase() + p.status.slice(1) : 'Updated';
        notifications.push({
          id: `pickup-${p.id}-${p.status}`,
          type: 'pickup',
          title: `Pickup ${p.code}`,
          body: `${p.material_name} (${p.estimated_weight_kg} kg) · ${p.scheduled_slot}`,
          badge: statusLabel,
          time: p.updated_at || p.created_at || 'Recent',
          link: currentUser.role === 'recycler' ? '/recycler' : '/portal',
        });
      }
    }

    res.json({ notifications });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

if (!process.env.VERCEL) {
  ensureDbInitialized()
    .then(async () => {
      // Backfill real coordinates for any recycler accounts missing lat/lng
      try {
        const missing = await db.execute(
          "SELECT id, address, city, state, pincode FROM users WHERE role = 'recycler' AND (lat IS NULL OR lng IS NULL)"
        );
        for (const u of missing.rows) {
          const geo = await geocodeIndiaLocation({
            address: u.address || '',
            city: u.city || '',
            state: u.state || '',
            pincode: u.pincode || '',
          });
          if (geo) {
            await db.execute({
              sql: 'UPDATE users SET lat = ?, lng = ? WHERE id = ?',
              args: [geo.lat, geo.lng, u.id],
            });
          }
        }
      } catch {
        // non-fatal backfill
      }

      app.listen(PORT, () => {
        console.log(`Kabadiwala Connect API running on http://localhost:${PORT} (Turso/libSQL ready)`);
      });
    })
    .catch((err) => {
      console.error('Failed to initialize Turso/libSQL database:', err);
      process.exit(1);
    });
}

export default app;
