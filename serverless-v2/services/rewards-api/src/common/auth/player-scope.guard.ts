import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { Request } from 'express';

/**
 * Enforces that a player only acts on their own data (spec FR-025).
 * If a route carries a :playerId param or body.playerId, it MUST match the identity.
 */
@Injectable()
export class PlayerScopeGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest<
      Request & { playerId?: string; params: Record<string, string>; body: Record<string, unknown> }
    >();
    const identity = req.playerId;
    const target = req.params?.playerId ?? (req.body?.playerId as string | undefined);
    if (target && identity && target !== identity) {
      throw new ForbiddenException('You may only access your own rewards data');
    }
    return true;
  }
}
