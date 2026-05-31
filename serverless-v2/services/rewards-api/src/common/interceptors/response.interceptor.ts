import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
  SetMetadata,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

/** Mark a handler to bypass the success envelope (e.g. health check). */
export const RAW_RESPONSE = 'raw_response';
export const Raw = () => SetMetadata(RAW_RESPONSE, true);

/**
 * Wraps successful payloads in the consistent envelope { data, meta } (Constitution III).
 * A handler may return { data, meta } already (it is passed through unchanged), or a bare
 * payload which becomes { data: payload }. Handlers marked @Raw() are not wrapped.
 */
@Injectable()
export class ResponseInterceptor implements NestInterceptor {
  constructor(private readonly reflector: Reflector) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const isRaw = this.reflector.getAllAndOverride<boolean>(RAW_RESPONSE, [
      context.getHandler(),
      context.getClass(),
    ]);
    return next.handle().pipe(
      map((payload: unknown) => {
        if (isRaw) return payload;
        if (payload && typeof payload === 'object' && 'data' in (payload as Record<string, unknown>)) {
          return payload;
        }
        return { data: payload };
      }),
    );
  }
}
