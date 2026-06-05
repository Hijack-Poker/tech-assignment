import { Module } from '@nestjs/common';
import { AdminService } from './admin.service';
import { AdminController } from './admin.controller';
import { PointsModule } from '../points/points.module';
import { LeaderboardModule } from '../leaderboard/leaderboard.module';
import { TiersModule } from '../tiers/tiers.module';

@Module({
  imports: [PointsModule, LeaderboardModule, TiersModule],
  controllers: [AdminController],
  providers: [AdminService],
})
export class AdminModule {}
