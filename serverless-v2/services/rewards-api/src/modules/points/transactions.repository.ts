import { Injectable } from '@nestjs/common';
import { PutCommand, QueryCommand } from '@aws-sdk/lib-dynamodb';
import { DynamoService } from '../../common/dynamo/dynamo.service';
import { TABLES } from '../../config/rewards.config';
import { LedgerEntry } from '../../shared-types';

@Injectable()
export class TransactionsRepository {
  constructor(private readonly dynamo: DynamoService) {}

  /**
   * Append-only write — never updates/deletes an existing entry (spec FR-004, SC-003).
   * The sort key is epoch-ms; if two awards for the same player land in the same millisecond
   * the conditional put fails, so we bump the timestamp and retry to preserve every entry.
   */
  async append(entry: LedgerEntry): Promise<number> {
    let candidate = entry;
    for (let attempt = 0; attempt < 1000; attempt++) {
      try {
        await this.dynamo.doc.send(
          new PutCommand({
            TableName: TABLES.transactions,
            Item: candidate,
            ConditionExpression: 'attribute_not_exists(#ts)',
            ExpressionAttributeNames: { '#ts': 'timestamp' },
          }),
        );
        return candidate.timestamp;
      } catch (err) {
        if ((err as { name?: string }).name === 'ConditionalCheckFailedException') {
          candidate = { ...candidate, timestamp: candidate.timestamp + 1 };
          continue;
        }
        throw err;
      }
    }
    throw new Error('Could not allocate a unique ledger timestamp after 1000 attempts');
  }

  /** Newest-first page of a player's ledger (spec FR-015). */
  async query(playerId: string, limit: number, offset: number): Promise<{ items: LedgerEntry[]; total: number }> {
    const res = await this.dynamo.doc.send(
      new QueryCommand({
        TableName: TABLES.transactions,
        KeyConditionExpression: 'playerId = :pid',
        ExpressionAttributeValues: { ':pid': playerId },
        ScanIndexForward: false,
      }),
    );
    const all = (res.Items as LedgerEntry[]) ?? [];
    return { items: all.slice(offset, offset + limit), total: all.length };
  }
}
