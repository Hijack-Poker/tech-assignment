import { Controller, Get, UseGuards } from '@nestjs/common';
import { DashboardService } from './dashboard.service';
import { LeaderboardService } from '../leaderboard/leaderboard.service';
import { NotificationsService } from '../notifications/notifications.service';
import { AuthGuard } from '../../common/auth/auth.guard';
import { CurrentPlayer } from '../../common/auth/current-player.decorator';

/** Web BFF — one composed call for the dashboard (contracts/player-api.md, FR-016). */
@Controller('api/v1/dashboard')
@UseGuards(AuthGuard)
export class DashboardController {
  constructor(
    private readonly dashboard: DashboardService,
    private readonly leaderboard: LeaderboardService,
    private readonly notifications: NotificationsService,
  ) {}

  @Get('summary')
  async summary(@CurrentPlayer() playerId: string) {
    const [summary, board, unread] = await Promise.all([
      this.dashboard.summary(playerId),
      this.leaderboard.getLeaderboard(playerId, 10),
      this.notifications.unreadCount(playerId),
    ]);
    return {
      data: {
        summary: {
          tier: summary.tier,
          monthlyPoints: summary.monthlyPoints,
          pointsToNextTier: summary.pointsToNextTier,
          progressPct: summary.progressPct,
        },
        leaderboardTop: board.entries,
        ownRank: board.ownRank,
        unreadNotifications: unread,
      },
    };
  }
}
