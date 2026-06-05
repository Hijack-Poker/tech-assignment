import { Injectable } from '@nestjs/common';
import { GetCommand, PutCommand, QueryCommand } from '@aws-sdk/lib-dynamodb';
import { DynamoService } from '../../common/dynamo/dynamo.service';
import { STREAK_TABLES } from '../../config/streaks.config';
import { FreezeRecord } from '../../shared-types/streaks';

@Injectable()
export class FreezeRepository {
  constructor(private readonly dynamo: DynamoService) {}

  /** Record a freeze consumption for a protected day (append-only, FR-015). */
  async append(record: FreezeRecord): Promise<void> {
    await this.dynamo.doc.send(new PutCommand({ TableName: STREAK_TABLES.freezeHistory, Item: record }));
  }

  /** Has a freeze already been consumed for this day? (cross-streak coordination, FR-014) */
  async get(playerId: string, date: string): Promise<FreezeRecord | null> {
    const res = await this.dynamo.doc.send(
      new GetCommand({ TableName: STREAK_TABLES.freezeHistory, Key: { playerId, date } }),
    );
    return (res.Item as FreezeRecord) ?? null;
  }

  async listForPlayer(playerId: string): Promise<FreezeRecord[]> {
    const res = await this.dynamo.doc.send(
      new QueryCommand({
        TableName: STREAK_TABLES.freezeHistory,
        KeyConditionExpression: 'playerId = :pid',
        ExpressionAttributeValues: { ':pid': playerId },
        ScanIndexForward: false,
      }),
    );
    return (res.Items as FreezeRecord[]) ?? [];
  }
}
