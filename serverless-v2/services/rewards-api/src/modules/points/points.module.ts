import { Module } from '@nestjs/common';
import { PointsController } from './points.controller';
import { PointsService } from './points.service';
import { PlayersRepository } from './players.repository';
import { TransactionsRepository } from './transactions.repository';
import { TiersModule } from '../tiers/tiers.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { LeaderboardModule } from '../leaderboard/leaderboard.module';

@Module({
  imports: [TiersModule, NotificationsModule, LeaderboardModule],
  controllers: [PointsController],
  providers: [PointsService, PlayersRepository, TransactionsRepository],
  exports: [PointsService, PlayersRepository, TransactionsRepository],
})
export class PointsModule {}
