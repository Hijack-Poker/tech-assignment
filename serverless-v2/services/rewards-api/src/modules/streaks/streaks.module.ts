import { Module } from '@nestjs/common';
import { StreaksController } from './streaks.controller';
import { StreaksInternalController } from './streaks-internal.controller';
import { StreaksService } from './streaks.service';
import { StreaksRepository } from './streaks.repository';
import { StreakRewardsRepository } from './streak-rewards.repository';
import { PointsModule } from '../points/points.module';

@Module({
  imports: [PointsModule], // for the PointsService.creditBonus() integration seam
  controllers: [StreaksController, StreaksInternalController],
  providers: [StreaksService, StreaksRepository, StreakRewardsRepository],
  exports: [StreaksService],
})
export class StreaksModule {}
