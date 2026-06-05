import { Injectable, NotFoundException } from '@nestjs/common';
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

  /** List a player's notifications, optionally unread-only (spec FR-019). */
  async list(playerId: string, unreadOnly = false): Promise<Notification[]> {
    const all = await this.repo.listForPlayer(playerId);
    return unreadOnly ? all.filter((n) => !n.dismissed) : all;
  }

  /** Count of non-dismissed notifications (spec FR-019). */
  async unreadCount(playerId: string): Promise<number> {
    const all = await this.repo.listForPlayer(playerId);
    return all.filter((n) => !n.dismissed).length;
  }

  /**
   * Dismiss a notification, idempotently (spec FR-020). 404 if it is not the player's.
   * Returns the resulting unread count, which never goes negative.
   */
  async dismiss(playerId: string, notificationId: string): Promise<{ dismissed: true; unreadCount: number }> {
    const existing = await this.repo.get(playerId, notificationId);
    if (!existing) {
      throw new NotFoundException('Notification not found');
    }
    if (!existing.dismissed) {
      await this.repo.markDismissed(playerId, notificationId);
    }
    return { dismissed: true, unreadCount: await this.unreadCount(playerId) };
  }
}
