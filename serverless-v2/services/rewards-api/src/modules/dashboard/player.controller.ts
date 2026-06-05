import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { DashboardService } from './dashboard.service';
import { AuthGuard } from '../../common/auth/auth.guard';
import { PlayerScopeGuard } from '../../common/auth/player-scope.guard';
import { CurrentPlayer } from '../../common/auth/current-player.decorator';
import { PaginationDto } from '../../common/dto/pagination.dto';

/** Player-scoped rewards reads — web + mobile (contracts/player-api.md, FR-014/015/017/025). */
@Controller('api/v1/player')
@UseGuards(AuthGuard, PlayerScopeGuard)
export class PlayerController {
  constructor(private readonly dashboard: DashboardService) {}

  @Get('rewards')
  async rewards(@CurrentPlayer() playerId: string) {
    return { data: await this.dashboard.summary(playerId) };
  }

  @Get('rewards/history')
  async history(@Query() page: PaginationDto, @CurrentPlayer() playerId: string) {
    const { rows, total } = await this.dashboard.history(playerId, page.limit, page.offset);
    return { data: rows, meta: { limit: page.limit, offset: page.offset, total } };
  }

  @Get('rewards/timeline')
  async timeline(@CurrentPlayer() playerId: string) {
    return { data: await this.dashboard.timeline(playerId) };
  }
}
