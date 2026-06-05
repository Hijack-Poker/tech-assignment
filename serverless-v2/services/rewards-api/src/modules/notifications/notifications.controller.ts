import { Controller, Get, Param, Patch, Query, UseGuards } from '@nestjs/common';
import { Transform } from 'class-transformer';
import { IsBoolean, IsOptional } from 'class-validator';
import { NotificationsService } from './notifications.service';
import { AuthGuard } from '../../common/auth/auth.guard';
import { CurrentPlayer } from '../../common/auth/current-player.decorator';

class ListQuery {
  @IsOptional()
  @Transform(({ value }) => value === 'true' || value === true)
  @IsBoolean()
  unread = false;
}

@Controller('api/v1/player/notifications')
@UseGuards(AuthGuard)
export class NotificationsController {
  constructor(private readonly notifications: NotificationsService) {}

  @Get()
  async list(@Query() query: ListQuery, @CurrentPlayer() playerId: string) {
    const items = await this.notifications.list(playerId, query.unread);
    const unreadCount = await this.notifications.unreadCount(playerId);
    return { data: items, meta: { unreadCount, total: items.length } };
  }

  @Get('unread-count')
  async unread(@CurrentPlayer() playerId: string) {
    return { data: { unreadCount: await this.notifications.unreadCount(playerId) } };
  }

  @Patch(':id/dismiss')
  async dismiss(@Param('id') id: string, @CurrentPlayer() playerId: string) {
    const result = await this.notifications.dismiss(playerId, id);
    return { data: { notificationId: id, ...result } };
  }
}
