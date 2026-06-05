import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { Request } from 'express';

/**
 * Admin auth stub (remediation T067 / contracts/admin-api.md):
 * requires X-Admin-Token matching ADMIN_API_TOKEN (default 'local-admin').
 */
@Injectable()
export class AdminGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest<Request>();
    const expected = process.env.ADMIN_API_TOKEN || 'local-admin';
    const provided = req.headers['x-admin-token'];
    if (provided !== expected) {
      throw new ForbiddenException('Valid X-Admin-Token required');
    }
    return true;
  }
}
