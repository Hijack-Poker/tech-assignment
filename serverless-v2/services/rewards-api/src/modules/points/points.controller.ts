import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { PointsService } from './points.service';
import { AwardPointsDto } from './dto/award-points.dto';

/**
 * Points ingestion (contracts/points-api.md). Trusted-caller endpoint (game processor);
 * not player-scoped — see FR-026 / research D5.
 */
@Controller('api/v1/points')
export class PointsController {
  constructor(private readonly points: PointsService) {}

  @Post('award')
  @HttpCode(201)
  async award(@Body() dto: AwardPointsDto) {
    return this.points.award(dto);
  }
}
