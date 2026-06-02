import { Injectable } from '@nestjs/common';
import { GetCommand, PutCommand, QueryCommand, UpdateCommand } from '@aws-sdk/lib-dynamodb';
import { DynamoService } from '../../common/dynamo/dynamo.service';
import { STREAK_TABLES } from '../../config/streaks.config';
import { StreakProfile, DailyActivity } from '../../shared-types/streaks';

@Injectable()
export class StreaksRepository {
  constructor(private readonly dynamo: DynamoService) {}

  // --- streaks-players ---

  async getProfile(playerId: string): Promise<StreakProfile | null> {
    const res = await this.dynamo.doc.send(
      new GetCommand({ TableName: STREAK_TABLES.players, Key: { playerId } }),
    );
    return (res.Item as StreakProfile) ?? null;
  }

  async putProfile(profile: StreakProfile): Promise<void> {
    await this.dynamo.doc.send(new PutCommand({ TableName: STREAK_TABLES.players, Item: profile }));
  }

  async updateProfile(playerId: string, attrs: Partial<StreakProfile>): Promise<void> {
    const entries = Object.entries(attrs).filter(([, v]) => v !== undefined);
    if (entries.length === 0) return;
    const names: Record<string, string> = {};
    const values: Record<string, unknown> = {};
    const sets = entries.map(([k, v], i) => {
      names[`#k${i}`] = k;
      values[`:v${i}`] = v;
      return `#k${i} = :v${i}`;
    });
    await this.dynamo.doc.send(
      new UpdateCommand({
        TableName: STREAK_TABLES.players,
        Key: { playerId },
        UpdateExpression: `SET ${sets.join(', ')}`,
        ExpressionAttributeNames: names,
        ExpressionAttributeValues: values,
      }),
    );
  }

  // --- streaks-activity ---

  /** Upsert (merge) a day's activity row. */
  async putActivity(activity: DailyActivity): Promise<void> {
    await this.dynamo.doc.send(new PutCommand({ TableName: STREAK_TABLES.activity, Item: activity }));
  }

  async getActivity(playerId: string, date: string): Promise<DailyActivity | null> {
    const res = await this.dynamo.doc.send(
      new GetCommand({ TableName: STREAK_TABLES.activity, Key: { playerId, date } }),
    );
    return (res.Item as DailyActivity) ?? null;
  }

  /** All activity rows in a month (single partition query — no Scan). */
  async queryMonth(playerId: string, monthKey: string): Promise<DailyActivity[]> {
    const res = await this.dynamo.doc.send(
      new QueryCommand({
        TableName: STREAK_TABLES.activity,
        KeyConditionExpression: 'playerId = :pid AND #d BETWEEN :start AND :end',
        ExpressionAttributeNames: { '#d': 'date' },
        ExpressionAttributeValues: { ':pid': playerId, ':start': `${monthKey}-00`, ':end': `${monthKey}-99` },
      }),
    );
    return (res.Items as DailyActivity[]) ?? [];
  }
}
