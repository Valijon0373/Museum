import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { Router } from 'express';
import { z } from 'zod';
import { env } from '../../config/env.js';
import { query } from '../../db/pool.js';
import { requireAuth, signAccessToken, signRefreshToken } from '../../middleware/auth.js';
import { authLimiter } from '../../middleware/rateLimit.js';
import { validateBody } from '../../middleware/validate.js';
import { UserRole } from '../../types/auth.js';
import { logActivity } from '../../utils/audit.js';
import { conflict, unauthorized } from '../../utils/errors.js';

export const authRouter = Router();

function normalizePhone(raw: string): string {
  return raw.replace(/[^\d+]/g, '');
}

const loginSchema = z
  .object({
    email: z.string().trim().min(3).max(255).optional(),
    phone: z.string().trim().min(3).max(50).optional(),
    identifier: z.string().trim().min(3).max(255).optional(),
    password: z.string().min(6).max(128),
  })
  .refine((d) => Boolean(d.email || d.phone || d.identifier), {
    message: 'Email or phone number is required',
  });

const registerSchema = z.object({
  firstName: z.string().trim().min(2).max(100),
  lastName: z.string().trim().min(2).max(100),
  phone: z
    .string()
    .trim()
    .min(7)
    .max(30)
    .refine((v) => v.replace(/\D/g, '').length >= 9, 'Valid phone number is required'),
  email: z.string().trim().email().optional().or(z.literal('')),
  password: z.string().min(6).max(128),
});

const refreshSchema = z.object({
  refreshToken: z.string().min(10),
});

const changePasswordSchema = z.object({
  currentPassword: z.string().min(6),
  newPassword: z.string().min(8).max(128),
});

function hashToken(token: string) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

authRouter.post('/login', authLimiter, validateBody(loginSchema), async (req, res, next) => {
  try {
    const body = req.body as z.infer<typeof loginSchema>;
    const rawIdentifier = (body.identifier || body.email || body.phone || '').trim();
    const password = body.password;
    const isEmail = rawIdentifier.includes('@');
    const isPhone = !isEmail && /^[+\d\s()-]{7,}$/.test(rawIdentifier);

    const userRes = await query<{
      id: string;
      full_name: string;
      email: string;
      password_hash: string;
      phone: string | null;
      avatar_url: string | null;
      is_active: boolean;
    }>(
      isEmail
        ? 'SELECT id, full_name, email, password_hash, phone, avatar_url, is_active FROM profiles WHERE LOWER(email) = $1'
        : isPhone
        ? `SELECT id, full_name, email, password_hash, phone, avatar_url, is_active
           FROM profiles
           WHERE regexp_replace(COALESCE(phone, ''), '[^0-9+]', '', 'g') = $1`
        : `SELECT id, full_name, email, password_hash, phone, avatar_url, is_active
           FROM profiles
           WHERE LOWER(email) = $1
              OR (email NOT LIKE '%@users.lazgi-avesto.local' AND LOWER(SPLIT_PART(email, '@', 1)) = $1)
           LIMIT 1`,
      [isPhone ? normalizePhone(rawIdentifier) : rawIdentifier.toLowerCase()]
    );

    const user = userRes.rows[0];
    if (!user || !user.is_active) {
      return next(unauthorized('Invalid email/phone or password'));
    }

    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) {
      return next(unauthorized('Invalid email/phone or password'));
    }

    const rolesRes = await query<{ role: UserRole }>(
      'SELECT role FROM user_roles WHERE user_id = $1',
      [user.id]
    );
    const roles = rolesRes.rows.map((r) => r.role);

    const authUser = {
      id: user.id,
      email: user.email,
      fullName: user.full_name,
      roles,
    };

    const accessToken = signAccessToken(authUser);
    const refreshToken = signRefreshToken(user.id);
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    await query(
      'INSERT INTO refresh_tokens (user_id, token_hash, expires_at) VALUES ($1, $2, $3)',
      [user.id, hashToken(refreshToken), expiresAt]
    );

    await logActivity({
      userId: user.id,
      action: 'LOGIN',
      entityType: 'auth',
      entityId: user.id,
      ipAddress: req.ip,
    });

    res.json({
      accessToken,
      refreshToken,
      user: {
        id: user.id,
        fullName: user.full_name,
        email: user.email,
        phone: user.phone,
        avatarUrl: user.avatar_url,
        roles,
      },
    });
  } catch (err) {
    next(err);
  }
});

authRouter.post('/register', authLimiter, validateBody(registerSchema), async (req, res, next) => {
  try {
    const { firstName, lastName, phone, email, password } = req.body as z.infer<
      typeof registerSchema
    >;
    const normalizedPhone = normalizePhone(phone);
    const phoneDigits = normalizedPhone.replace(/\D/g, '');
    const resolvedEmail = email
      ? email.trim().toLowerCase()
      : `${phoneDigits}@users.lazgi-avesto.local`;
    const fullName = `${firstName} ${lastName}`.trim();

    const existing = await query<{ id: string }>(
      `SELECT id FROM profiles
       WHERE LOWER(email) = $1
          OR regexp_replace(COALESCE(phone, ''), '[^0-9+]', '', 'g') = $2`,
      [resolvedEmail, normalizedPhone]
    );
    if (existing.rows[0]) {
      return next(conflict('An account with this phone number or email already exists'));
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const inserted = await query<{
      id: string;
      full_name: string;
      email: string;
      phone: string | null;
      avatar_url: string | null;
    }>(
      `INSERT INTO profiles (full_name, email, phone, password_hash)
       VALUES ($1, $2, $3, $4)
       RETURNING id, full_name, email, phone, avatar_url`,
      [fullName, resolvedEmail, normalizedPhone, passwordHash]
    );

    const user = inserted.rows[0];
    const roles: UserRole[] = [];

    const accessToken = signAccessToken({
      id: user.id,
      email: user.email,
      fullName: user.full_name,
      roles,
    });
    const refreshToken = signRefreshToken(user.id);
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    await query(
      'INSERT INTO refresh_tokens (user_id, token_hash, expires_at) VALUES ($1, $2, $3)',
      [user.id, hashToken(refreshToken), expiresAt]
    );

    await logActivity({
      userId: user.id,
      action: 'REGISTER',
      entityType: 'auth',
      entityId: user.id,
      ipAddress: req.ip,
    });

    res.status(201).json({
      accessToken,
      refreshToken,
      user: {
        id: user.id,
        fullName: user.full_name,
        email: user.email,
        phone: user.phone,
        avatarUrl: user.avatar_url,
        roles,
      },
    });
  } catch (err) {
    next(err);
  }
});

authRouter.post('/refresh', authLimiter, validateBody(refreshSchema), async (req, res, next) => {
  try {
    const { refreshToken } = req.body as z.infer<typeof refreshSchema>;
    let payload: { sub: string };
    try {
      payload = jwt.verify(refreshToken, env.jwtRefreshSecret) as { sub: string };
    } catch {
      return next(unauthorized('Invalid or expired refresh token'));
    }

    const tokenHash = hashToken(refreshToken);
    const tokenRes = await query<{ id: string; user_id: string }>(
      `SELECT id, user_id FROM refresh_tokens
       WHERE token_hash = $1 AND revoked_at IS NULL AND expires_at > NOW()`,
      [tokenHash]
    );
    if (!tokenRes.rows[0]) {
      return next(unauthorized('Refresh token revoked or expired'));
    }

    const userRes = await query<{
      id: string;
      full_name: string;
      email: string;
      is_active: boolean;
    }>('SELECT id, full_name, email, is_active FROM profiles WHERE id = $1', [payload.sub]);

    const user = userRes.rows[0];
    if (!user || !user.is_active) {
      return next(unauthorized('User inactive'));
    }

    const rolesRes = await query<{ role: UserRole }>(
      'SELECT role FROM user_roles WHERE user_id = $1',
      [user.id]
    );
    const roles = rolesRes.rows.map((r) => r.role);

    const accessToken = signAccessToken({
      id: user.id,
      email: user.email,
      fullName: user.full_name,
      roles,
    });

    res.json({ accessToken });
  } catch (err) {
    next(err);
  }
});

authRouter.post('/logout', async (req, res, next) => {
  try {
    const refreshToken = typeof req.body?.refreshToken === 'string' ? req.body.refreshToken : null;
    if (refreshToken) {
      await query('UPDATE refresh_tokens SET revoked_at = NOW() WHERE token_hash = $1', [
        hashToken(refreshToken),
      ]);
    }
    res.json({ message: 'Logged out successfully' });
  } catch (err) {
    next(err);
  }
});

authRouter.get('/me', requireAuth, async (req, res, next) => {
  try {
    const userRes = await query<{
      id: string;
      full_name: string;
      email: string;
      phone: string | null;
      avatar_url: string | null;
      created_at: string;
    }>(
      'SELECT id, full_name, email, phone, avatar_url, created_at FROM profiles WHERE id = $1',
      [req.user!.id]
    );
    const profile = userRes.rows[0];
    res.json({
      user: {
        id: profile.id,
        fullName: profile.full_name,
        email: profile.email,
        phone: profile.phone,
        avatarUrl: profile.avatar_url,
        roles: req.user!.roles,
        createdAt: profile.created_at,
      },
    });
  } catch (err) {
    next(err);
  }
});

authRouter.post(
  '/change-password',
  requireAuth,
  validateBody(changePasswordSchema),
  async (req, res, next) => {
    try {
      const { currentPassword, newPassword } = req.body as z.infer<typeof changePasswordSchema>;
      const userRes = await query<{ password_hash: string }>(
        'SELECT password_hash FROM profiles WHERE id = $1',
        [req.user!.id]
      );
      const ok = await bcrypt.compare(currentPassword, userRes.rows[0].password_hash);
      if (!ok) {
        return next(unauthorized('Current password is incorrect'));
      }
      const nextHash = await bcrypt.hash(newPassword, 12);
      await query('UPDATE profiles SET password_hash = $1 WHERE id = $2', [
        nextHash,
        req.user!.id,
      ]);
      await logActivity({
        userId: req.user!.id,
        action: 'CHANGE_PASSWORD',
        entityType: 'auth',
        entityId: req.user!.id,
        ipAddress: req.ip,
      });
      res.json({ message: 'Password updated successfully' });
    } catch (err) {
      next(err);
    }
  }
);
