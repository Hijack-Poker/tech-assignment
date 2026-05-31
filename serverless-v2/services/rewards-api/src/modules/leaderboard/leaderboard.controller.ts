import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { Type } from 'class-transformer';
import { IsInt, IsOptional, IsString, Max, Min, Matches } from 'class-validator';
import { LeaderboardService } from './leaderboard.service';
import { AuthGuard } from '../../common/auth/auth.guard';
import { CurrentPlayer } from '../../common/auth/current-player.decorator';

class LeaderboardQuery {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit = 10;

  @IsOptional()
  @IsString()
  @Matches(/^\d{4}-\d{2}$/, { message: 'month must be YYYY-MM' })
  month?: string;
}

@Controller('api/v1/leaderboard')
@UseGuards(AuthGuard)
export class LeaderboardController {
  constructor(private readonly leaderboard: LeaderboardService) {}

  @Get()
  async get(@Query() query: LeaderboardQuery, @CurrentPlayer() playerId: string) {
    const view = await this.leaderboard.getLeaderboard(playerId, query.limit, query.month);
    return {
      data: { monthKey: view.monthKey, entries: view.entries, ownRank: view.ownRank },
      meta: { limit: query.limit, totalRanked: view.totalRanked },
    };
  }
}
