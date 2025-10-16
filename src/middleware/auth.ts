// src/middleware/auth.ts
import { Request, Response, NextFunction } from 'express';
import { UserRole } from '../types/user.types';
import { JwtUtils, JwtPayload } from '../utils/jwt';
import { UnauthorizedError, ForbiddenError } from '../utils/errors';

export interface AuthRequest extends Request {
  user?: JwtPayload;
}

/**
 * Authentication middleware - Verifies JWT token
 */
export const authenticate = (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new UnauthorizedError('No token provided');
    }

    const token = authHeader.substring(7); // Remove 'Bearer ' prefix
    const decoded = JwtUtils.verifyToken(token);

    req.user = decoded;
    next();
  } catch (error) {
    if (error instanceof UnauthorizedError) {
      return res.status(401).json({ success: false, message: error.message });
    }
    return res.status(401).json({ success: false, message: 'Invalid or expired token' });
  }
};

/**
 * Authorization middleware - Checks if user has required role
 */
export const authorize = (...allowedRoles: UserRole[]) => {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ success: false, message: 'Unauthorized' });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: Insufficient permissions'
      });
    }

    next();
  };
};

/**
 * Check if user is admin
 */
export const isAdmin = authorize(UserRole.ADMIN);

/**
 * Check if user is admin or technician
 */
export const isAdminOrTechnician = authorize(UserRole.ADMIN, UserRole.TECHNICIAN);

/**
 * Check if user is accessing their own resource or is an admin
 */
export const isSelfOrAdmin = (req: AuthRequest, res: Response, next: NextFunction) => {
  if (!req.user) {
    return res.status(401).json({ success: false, message: 'Unauthorized' });
  }

  const resourceUserId = req.params.id || req.params.userId;

  if (req.user.role === UserRole.ADMIN || req.user.id === resourceUserId) {
    return next();
  }

  return res.status(403).json({
    success: false,
    message: 'Forbidden: You can only access your own resources'
  });
};