import { Request, Response, NextFunction } from 'express';
import { TokenExpiredError, JsonWebTokenError } from 'jsonwebtoken';
import { verifyAccessToken } from '../utils/tokenUtils';
import { ApiError } from '../utils/ApiError';

export function authenticate(req: Request, _res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;

  if (!authHeader?.startsWith('Bearer ')) {
    return next(ApiError.unauthorized('No token provided', 'NO_TOKEN'));
  }

  const token = authHeader.slice(7);

  try {
    const payload = verifyAccessToken(token);
    req.user = { _id: payload.sub, email: payload.email };
    next();
  } catch (err) {
    if (err instanceof TokenExpiredError) {
      next(ApiError.unauthorized('Token expired', 'TOKEN_EXPIRED'));
    } else if (err instanceof JsonWebTokenError) {
      next(ApiError.unauthorized('Invalid token', 'INVALID_TOKEN'));
    } else {
      next(err);
    }
  }
}
