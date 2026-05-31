import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { Request } from 'express';

/**
 * Stub auth (spec FR-025 / research D5): identity from X-Player-Id header.
 * Real JWT verification is out of scope. Attaches req.playerId for downstream use.
 */
@Injectable()
export class AuthGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest<Request & { playerId?: string }>();
    const playerId = req.headers['x-player-id'];
    if (!playerId || typeof playerId !== 'string') {
      throw new UnauthorizedException('X-Player-Id header is required');
    }
    req.playerId = playerId;
    return true;
  }
}
