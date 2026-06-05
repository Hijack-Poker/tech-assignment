import { Controller, Get, HttpCode, Post, Query, UseGuards } from '@nestjs/common';
import { IsOptional, IsString, Matches } from 'class-validator';
import { StreaksService } from './streaks.service';
import { AuthGuard } from '../../common/auth/auth.guard';
import { CurrentPlayer } from '../../common/auth/current-player.decorator';
import { monthOf } from '../../config/streaks.rules';

class CalendarQuery {
  @IsOptional()
  @IsString()
  @Matches(/^\d{4}-\d{2}$/, { message: 'month must be YYYY-MM' })
  month?: string;
}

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

  @Get('calendar')
  async calendar(@Query() query: CalendarQuery, @CurrentPlayer() playerId: string) {
    const month = query.month ?? monthOf(new Date());
    return { data: await this.streaks.getCalendar(playerId, month) };
  }

  @Get('rewards')
  async rewards(@CurrentPlayer() playerId: string) {
    return { data: await this.streaks.getRewards(playerId) };
  }

  @Get('freezes')
  async freezes(@CurrentPlayer() playerId: string) {
    return { data: await this.streaks.getFreezes(playerId) };
  }
}
