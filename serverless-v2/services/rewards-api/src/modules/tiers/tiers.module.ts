import { Module } from '@nestjs/common';
import { TiersService } from './tiers.service';
import { NotificationsModule } from '../notifications/notifications.module';
import { PlayersRepository } from '../points/players.repository';

@Module({
  imports: [NotificationsModule],
  providers: [TiersService, PlayersRepository],
  exports: [TiersService],
})
export class TiersModule {}
