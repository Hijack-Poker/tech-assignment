import { Injectable } from '@nestjs/common';
import { PutCommand, QueryCommand } from '@aws-sdk/lib-dynamodb';
import { DynamoService } from '../../common/dynamo/dynamo.service';
import { STREAK_TABLES } from '../../config/streaks.config';
import { StreakReward } from '../../shared-types/streaks';

@Injectable()
export class StreakRewardsRepository {
  constructor(private readonly dynamo: DynamoService) {}

  /** Append an earned streak reward (append-only, FR-010). */
  async append(reward: StreakReward): Promise<void> {
    await this.dynamo.doc.send(new PutCommand({ TableName: STREAK_TABLES.rewards, Item: reward }));
  }

  /** A player's streak reward history, newest-first (ULID SK). */
  async listForPlayer(playerId: string): Promise<StreakReward[]> {
    const res = await this.dynamo.doc.send(
      new QueryCommand({
        TableName: STREAK_TABLES.rewards,
        KeyConditionExpression: 'playerId = :pid',
        ExpressionAttributeValues: { ':pid': playerId },
        ScanIndexForward: false,
      }),
    );
    return (res.Items as StreakReward[]) ?? [];
  }
}
