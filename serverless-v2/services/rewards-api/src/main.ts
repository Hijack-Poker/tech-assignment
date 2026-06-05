import 'reflect-metadata';
import { ValidationPipe } from '@nestjs/common';
import { NestFactory, Reflector } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import serverless from 'serverless-http';
import { AppModule } from './app.module';
import { ResponseInterceptor } from './common/interceptors/response.interceptor';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';

let cachedHandler: ReturnType<typeof serverless> | undefined;

async function bootstrap(): Promise<ReturnType<typeof serverless>> {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    logger: ['error', 'warn', 'log'],
  });
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
  app.useGlobalInterceptors(new ResponseInterceptor(app.get(Reflector)));
  app.useGlobalFilters(new AllExceptionsFilter());
  app.enableCors({
    origin: '*',
    allowedHeaders: 'Content-Type,Authorization,X-Player-Id,X-Admin-Token',
    methods: 'GET,POST,PATCH,PUT,DELETE,OPTIONS',
  });
  await app.init();
  // The underlying express instance from Nest's default adapter — no direct express import.
  const expressInstance = app.getHttpAdapter().getInstance();
  return serverless(expressInstance);
}

/** Lambda handler consumed by serverless-offline (serverless.offline.yml → dist/main.api). */
export const api = async (event: unknown, context: unknown): Promise<unknown> => {
  if (!cachedHandler) {
    cachedHandler = await bootstrap();
  }
  return (cachedHandler as (e: unknown, c: unknown) => Promise<unknown>)(event, context);
};
