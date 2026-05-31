import { Injectable } from '@nestjs/common';
import { ulid } from 'ulid';
import { NotificationsRepository } from './notifications.repository';
import { Notification, NotificationType } from '../../shared-types';

@Injectable()
export class NotificationsService {
  constructor(private readonly repo: NotificationsRepository) {}

  /** Create a notification record (spec FR-018). Used by points/tiers on events. */
  async create(
    playerId: string,
    type: NotificationType,
    title: string,
    description: string,
  ): Promise<Notification> {
    const item: Notification = {
      playerId,
      notificationId: ulid(),
      type,
      title,
      description,
      dismissed: false,
      createdAt: new Date().toISOString(),
    };
    await this.repo.put(item);
    return item;
  }
}
