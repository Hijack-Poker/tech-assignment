import { Injectable } from '@nestjs/common';
import {
  PutCommand,
  QueryCommand,
  UpdateCommand,
  GetCommand,
} from '@aws-sdk/lib-dynamodb';
import { DynamoService } from '../../common/dynamo/dynamo.service';
import { TABLES } from '../../config/rewards.config';
import { Notification } from '../../shared-types';

@Injectable()
export class NotificationsRepository {
  constructor(private readonly dynamo: DynamoService) {}

  async put(item: Notification): Promise<void> {
    await this.dynamo.doc.send(new PutCommand({ TableName: TABLES.notifications, Item: item }));
  }

  async listForPlayer(playerId: string): Promise<Notification[]> {
    const res = await this.dynamo.doc.send(
      new QueryCommand({
        TableName: TABLES.notifications,
        KeyConditionExpression: 'playerId = :pid',
        ExpressionAttributeValues: { ':pid': playerId },
        ScanIndexForward: false, // ULID SK → newest first
      }),
    );
    return (res.Items as Notification[]) ?? [];
  }

  async get(playerId: string, notificationId: string): Promise<Notification | null> {
    const res = await this.dynamo.doc.send(
      new GetCommand({ TableName: TABLES.notifications, Key: { playerId, notificationId } }),
    );
    return (res.Item as Notification) ?? null;
  }

  async markDismissed(playerId: string, notificationId: string): Promise<void> {
    await this.dynamo.doc.send(
      new UpdateCommand({
        TableName: TABLES.notifications,
        Key: { playerId, notificationId },
        UpdateExpression: 'SET dismissed = :d',
        ExpressionAttributeValues: { ':d': true },
      }),
    );
  }
}
