import { Controller, Get, HttpCode, Post, UseGuards } from '@nestjs/common';
import { StreaksService } from './streaks.service';
import { AuthGuard } from '../../common/auth/auth.guard';
import { CurrentPlayer } from '../../common/auth/current-player.decorator';

/** Player-scoped streak endpoints (contracts/streaks-player-api.md, FR-021/FR-023). */
@Controller('api/v1/player/streaks')
@UseGuards(AuthGuard)
export class StreaksController {
  constructor(private readonly streaks: StreaksService) {}

  @Get()
  async state(@CurrentPlayer() playerId: string) {
    return { data: await this.streaks.getState(playerId) };
  }

  @Post('check-in')
  @HttpCode(200)
  async checkIn(@CurrentPlayer() playerId: string) {
    return { data: await this.streaks.checkIn(playerId) };
  }

  @Get('rewards')
  async rewards(@CurrentPlayer() playerId: string) {
    return { data: await this.streaks.getRewards(playerId) };
  }
}
