import { Injectable } from '@nestjs/common';
import { GetCommand, PutCommand, QueryCommand } from '@aws-sdk/lib-dynamodb';
import { DynamoService } from '../../common/dynamo/dynamo.service';
import { TABLES } from '../../config/rewards.config';
import { LeaderboardEntry } from '../../shared-types';

@Injectable()
export class LeaderboardRepository {
  constructor(private readonly dynamo: DynamoService) {}

  /** Denormalized upsert of a player's monthly standing (spec FR-011). */
  async upsert(entry: LeaderboardEntry): Promise<void> {
    await this.dynamo.doc.send(new PutCommand({ TableName: TABLES.leaderboard, Item: entry }));
  }

  /** A single player's standing for a month (used by the tier timeline, T068). */
  async get(monthKey: string, playerId: string): Promise<LeaderboardEntry | null> {
    const res = await this.dynamo.doc.send(
      new GetCommand({ TableName: TABLES.leaderboard, Key: { monthKey, playerId } }),
    );
    return (res.Item as LeaderboardEntry) ?? null;
  }

  /** All standings for a month (PK query — no Scan). Sorting happens in the service. */
  async queryMonth(monthKey: string): Promise<LeaderboardEntry[]> {
    const res = await this.dynamo.doc.send(
      new QueryCommand({
        TableName: TABLES.leaderboard,
        KeyConditionExpression: 'monthKey = :mk',
        ExpressionAttributeValues: { ':mk': monthKey },
      }),
    );
    return (res.Items as LeaderboardEntry[]) ?? [];
  }
}
