import { Module } from '@nestjs/common';
import { DashboardService } from './dashboard.service';
import { PlayerController } from './player.controller';
import { DashboardController } from './dashboard.controller';
import { PointsModule } from '../points/points.module';
import { LeaderboardModule } from '../leaderboard/leaderboard.module';
import { TiersModule } from '../tiers/tiers.module';
import { NotificationsModule } from '../notifications/notifications.module';

@Module({
  imports: [PointsModule, LeaderboardModule, TiersModule, NotificationsModule],
  controllers: [PlayerController, DashboardController],
  providers: [DashboardService],
  exports: [DashboardService],
})
export class DashboardModule {}
