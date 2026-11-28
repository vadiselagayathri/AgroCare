const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const defaultDb = require('../config/db');
const env = require('../config/env');
const {
  validateRegisterPayload,
  validateLoginPayload,
  validateLanguage,
  normalizeMobile,
  createValidationError,
} = require('../middleware/validate');

const BCRYPT_ROUNDS = 12;

function getDb(req) {
  return req.app.locals.db || defaultDb;
}

function signToken(user) {
  return jwt.sign(
    {
      id: user.id,
      email: user.email,
      role: user.role,
      preferred_language: user.preferred_language,
    },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn }
  );
}

function sanitizeUser(user) {
  return {
    id: user.id,
    full_name: user.full_name,
    email: user.email,
    mobile: user.mobile,
    preferred_language: user.preferred_language,
    role: user.role,
    created_at: user.created_at,
  };
}

async function register(req, res, next) {
  try {
    const db = getDb(req);
    const data = validateRegisterPayload(req.body || {});

    const existing = await db.query(
      'SELECT id, email, mobile FROM users WHERE email = ? OR mobile = ? LIMIT 1',
      [data.email, data.mobile]
    );

    if (existing.length > 0) {
      const conflictField = existing[0].email === data.email ? 'Email address' : 'Mobile number';
      return res.status(409).json({
        success: false,
        error: `${conflictField} is already registered. Please log in instead.`,
      });
    }

    const passwordHash = await bcrypt.hash(data.password, BCRYPT_ROUNDS);

    const result = await db.query(
      `INSERT INTO users (full_name, email, mobile, password_hash, preferred_language, role)
       VALUES (?, ?, ?, ?, ?, 'farmer')`,
      [data.full_name, data.email, data.mobile, passwordHash, data.preferred_language]
    );

    const createdRows = await db.query(
      'SELECT id, full_name, email, mobile, preferred_language, role, created_at FROM users WHERE id = ? LIMIT 1',
      [result.insertId]
    );

    const user = createdRows[0];
    const token = signToken(user);

    return res.status(201).json({
      success: true,
      message: 'Registration successful.',
      token,
      user: sanitizeUser(user),
    });
  } catch (err) {
    return next(err);
  }
}

async function login(req, res, next) {
  try {
    const db = getDb(req);
    const { identifier, password } = validateLoginPayload(req.body || {});
    const cleanEmail = identifier.toLowerCase();
    const cleanMobile = normalizeMobile(identifier);

    const rows = await db.query(
      `SELECT id, full_name, email, mobile, password_hash, preferred_language, role, created_at
       FROM users
       WHERE email = ? OR mobile = ?
       LIMIT 1`,
      [cleanEmail, cleanMobile]
    );

    if (rows.length === 0) {
      return res.status(401).json({
        success: false,
        error: 'Invalid email/mobile number or password.',
      });
    }

    const user = rows[0];
    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        error: 'Invalid email/mobile number or password.',
      });
    }

    const token = signToken(user);
    return res.status(200).json({
      success: true,
      message: 'Login successful.',
      token,
      user: sanitizeUser(user),
    });
  } catch (err) {
    return next(err);
  }
}

async function me(req, res, next) {
  try {
    const db = getDb(req);
    const rows = await db.query(
      'SELECT id, full_name, email, mobile, preferred_language, role, created_at FROM users WHERE id = ? LIMIT 1',
      [req.user.id]
    );

    if (rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'User account not found.',
      });
    }

    const statsRows = await db.query(
      'SELECT COUNT(*) AS total_analyses FROM analysis_history WHERE user_id = ?',
      [req.user.id]
    );

    return res.status(200).json({
      success: true,
      user: sanitizeUser(rows[0]),
      total_analyses: Number(statsRows[0]?.total_analyses || 0),
    });
  } catch (err) {
    return next(err);
  }
}

async function updateLanguage(req, res, next) {
  try {
    const db = getDb(req);
    const lang = validateLanguage(req.body?.preferred_language);
    if (!lang) {
      throw createValidationError('Preferred language must be one of: en, te, hi.');
    }

    await db.query('UPDATE users SET preferred_language = ? WHERE id = ?', [lang, req.user.id]);
    const rows = await db.query(
      'SELECT id, full_name, email, mobile, preferred_language, role, created_at FROM users WHERE id = ? LIMIT 1',
      [req.user.id]
    );

    return res.status(200).json({
      success: true,
      user: sanitizeUser(rows[0]),
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  register,
  login,
  me,
  updateLanguage,
};
