import { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { query } from '../db/pool.js';
import { AuthUser, UserRole } from '../types/auth.js';
import { forbidden, unauthorized } from '../utils/errors.js';

interface AccessTokenPayload {
  sub: string;
  email: string;
  fullName: string;
  roles: UserRole[];
}

export function signAccessToken(user: AuthUser): string {
  return jwt.sign(
    {
      sub: user.id,
      email: user.email,
      fullName: user.fullName,
      roles: user.roles,
    } satisfies AccessTokenPayload,
    env.jwtAccessSecret,
    { expiresIn: env.jwtAccessExpiresIn as jwt.SignOptions['expiresIn'] }
  );
}

export function signRefreshToken(userId: string): string {
  return jwt.sign({ sub: userId }, env.jwtRefreshSecret, {
    expiresIn: env.jwtRefreshExpiresIn as jwt.SignOptions['expiresIn'],
  });
}

async function resolveUserFromToken(token: string): Promise<AuthUser | null> {
  const payload = jwt.verify(token, env.jwtAccessSecret) as AccessTokenPayload;
  // Re-verify active status and current roles in PostgreSQL so revoked users/roles take effect immediately
  const userRes = await query<{ id: string; email: string; full_name: string; is_active: boolean }>(
    'SELECT id, email, full_name, is_active FROM profiles WHERE id = $1',
    [payload.sub]
  );
  if (!userRes.rows[0] || !userRes.rows[0].is_active) {
    return null;
  }
  const rolesRes = await query<{ role: UserRole }>(
    'SELECT role FROM user_roles WHERE user_id = $1',
    [payload.sub]
  );
  return {
    id: userRes.rows[0].id,
    email: userRes.rows[0].email,
    fullName: userRes.rows[0].full_name,
    roles: rolesRes.rows.map((r) => r.role),
  };
}

export async function requireAuth(req: Request, _res: Response, next: NextFunction) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith('Bearer ')) {
      return next(unauthorized('Missing or invalid authorization token'));
    }
    const token = authHeader.slice(7).trim();
    const user = await resolveUserFromToken(token);
    if (!user) {
      return next(unauthorized('Account inactive or not found'));
    }
    req.user = user;
    return next();
  } catch {
    return next(unauthorized('Invalid or expired access token'));
  }
}

export async function optionalAuth(req: Request, _res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) {
    return next();
  }
  try {
    const token = authHeader.slice(7).trim();
    const user = await resolveUserFromToken(token);
    if (user) req.user = user;
  } catch {
    // Ignore invalid optional token for public routes
  }
  return next();
}

export function requireRoles(...allowedRoles: UserRole[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) {
      return next(unauthorized('Authentication required'));
    }
    if (req.user.roles.includes('super_admin')) {
      return next();
    }
    const hasRole = req.user.roles.some((r) => allowedRoles.includes(r));
    if (!hasRole) {
      return next(forbidden('You do not have permission to perform this action'));
    }
    return next();
  };
}
