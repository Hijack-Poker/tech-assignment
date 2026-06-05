import { Controller, Get } from '@nestjs/common';
import { Raw } from '../../common/interceptors/response.interceptor';

@Controller('api/v1/health')
export class HealthController {
  @Get()
  @Raw()
  check() {
    return { service: 'rewards-api', status: 'ok', timestamp: new Date().toISOString() };
  }
}
