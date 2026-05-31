import { Injectable } from '@nestjs/common';
import { GetCommand, PutCommand, UpdateCommand, ScanCommand } from '@aws-sdk/lib-dynamodb';
import { DynamoService } from '../../common/dynamo/dynamo.service';
import { TABLES } from '../../config/rewards.config';
import { PlayerProfile } from '../../shared-types';

@Injectable()
export class PlayersRepository {
  constructor(private readonly dynamo: DynamoService) {}

  async get(playerId: string): Promise<PlayerProfile | null> {
    const res = await this.dynamo.doc.send(
      new GetCommand({ TableName: TABLES.players, Key: { playerId } }),
    );
    return (res.Item as PlayerProfile) ?? null;
  }

  async put(player: PlayerProfile): Promise<void> {
    await this.dynamo.doc.send(new PutCommand({ TableName: TABLES.players, Item: player }));
  }

  /**
   * Enumerate all players (used by bulk monthly reset).
   * NOTE: a full Scan — acceptable at evaluation scale; see plan Complexity Tracking
   * (Constitution IV). For production, prefer a paginated/indexed enumeration.
   */
  async scanAll(): Promise<PlayerProfile[]> {
    const items: PlayerProfile[] = [];
    let lastKey: Record<string, unknown> | undefined;
    do {
      const res = await this.dynamo.doc.send(
        new ScanCommand({ TableName: TABLES.players, ExclusiveStartKey: lastKey }),
      );
      items.push(...((res.Items as PlayerProfile[]) ?? []));
      lastKey = res.LastEvaluatedKey;
    } while (lastKey);
    return items;
  }

  /** Persist the supplied attributes (monthlyPoints floored at 0 by callers). */
  async update(playerId: string, attrs: Partial<PlayerProfile>): Promise<void> {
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
        TableName: TABLES.players,
        Key: { playerId },
        UpdateExpression: `SET ${sets.join(', ')}`,
        ExpressionAttributeNames: names,
        ExpressionAttributeValues: values,
      }),
    );
  }
}
