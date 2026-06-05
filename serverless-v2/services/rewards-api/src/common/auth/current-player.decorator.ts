import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { Request } from 'express';

/** Injects the authenticated player id set by AuthGuard. */
export const CurrentPlayer = createParamDecorator((_data: unknown, ctx: ExecutionContext): string => {
  const req = ctx.switchToHttp().getRequest<Request & { playerId?: string }>();
  return req.playerId ?? '';
});
