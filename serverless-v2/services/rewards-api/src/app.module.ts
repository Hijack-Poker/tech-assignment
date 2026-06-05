import { Module } from '@nestjs/common';
import { DynamoModule } from './common/dynamo/dynamo.module';
import { HealthController } from './modules/health/health.controller';
import { PointsModule } from './modules/points/points.module';
import { TiersModule } from './modules/tiers/tiers.module';
import { NotificationsModule } from './modules/notifications/notifications.module';
import { LeaderboardModule } from './modules/leaderboard/leaderboard.module';
import { DashboardModule } from './modules/dashboard/dashboard.module';
import { AdminModule } from './modules/admin/admin.module';
import { StreaksModule } from './modules/streaks/streaks.module';

@Module({
  imports: [
    DynamoModule,
    NotificationsModule,
    TiersModule,
    LeaderboardModule,
    PointsModule,
    DashboardModule,
    AdminModule,
    StreaksModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
