import { Module } from '@nestjs/common';
import { DynamoModule } from './common/dynamo/dynamo.module';
import { HealthController } from './modules/health/health.controller';
import { PointsModule } from './modules/points/points.module';
import { TiersModule } from './modules/tiers/tiers.module';
import { NotificationsModule } from './modules/notifications/notifications.module';

@Module({
  imports: [DynamoModule, NotificationsModule, TiersModule, PointsModule],
  controllers: [HealthController],
})
export class AppModule {}
