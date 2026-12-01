import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { unauthenticatedError } from './errors';
import type { GraphQLContext } from '../graphql/context';

const SALT_ROUNDS = 10;

export interface JwtPayload {
  userId: string;
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, SALT_ROUNDS);
}

export async function comparePassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export function signToken(userId: string, rememberMe = false): string {
  const expiresIn = rememberMe ? '30d' : '1d';
  return jwt.sign({ userId }, env.jwtSecret, { expiresIn });
}

export function verifyToken(token: string): JwtPayload | null {
  try {
    const decoded = jwt.verify(token, env.jwtSecret) as JwtPayload;
    if (!decoded || typeof decoded.userId !== 'string') {
      return null;
    }
    return decoded;
  } catch {
    return null;
  }
}

export function extractBearerToken(authorizationHeader?: string): string | null {
  if (!authorizationHeader) return null;
  const [scheme, token] = authorizationHeader.split(' ');
  if (scheme !== 'Bearer' || !token) return null;
  return token.trim();
}

export function requireAuth(ctx: GraphQLContext): string {
  if (!ctx.userId) {
    throw unauthenticatedError();
  }
  return ctx.userId;
}
