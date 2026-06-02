import { IsISO8601, IsNotEmpty, IsOptional, IsString, IsNumber } from 'class-validator';
import { Type } from 'class-transformer';

/** POST /internal/streaks/hand-completed (contracts/streaks-internal-api.md). */
export class HandCompletedDto {
  @IsString()
  @IsNotEmpty()
  playerId!: string;

  @IsOptional()
  @IsISO8601()
  completedAt?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  tableId?: number;

  @IsOptional()
  @IsString()
  handId?: string;
}
