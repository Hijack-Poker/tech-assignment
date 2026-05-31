import { Injectable } from '@nestjs/common';
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient } from '@aws-sdk/lib-dynamodb';

/**
 * Typed DynamoDB document client provider (foundational T006).
 * Honors DYNAMODB_ENDPOINT for local dev; mirrors shared/config/dynamo.js.
 */
@Injectable()
export class DynamoService {
  readonly doc: DynamoDBDocumentClient;

  constructor() {
    const config: ConstructorParameters<typeof DynamoDBClient>[0] = {
      region: process.env.AWS_REGION || 'us-east-1',
    };
    if (process.env.DYNAMODB_ENDPOINT) {
      config.endpoint = process.env.DYNAMODB_ENDPOINT;
      config.credentials = {
        accessKeyId: process.env.AWS_ACCESS_KEY_ID || 'local',
        secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || 'local',
      };
    }
    const client = new DynamoDBClient(config);
    this.doc = DynamoDBDocumentClient.from(client, {
      marshallOptions: { removeUndefinedValues: true },
    });
  }
}
