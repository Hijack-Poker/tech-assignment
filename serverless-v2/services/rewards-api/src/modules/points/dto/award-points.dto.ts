import { Type } from 'class-transformer';
import { IsBoolean, IsNumber, IsOptional, IsString, Min, IsNotEmpty } from 'class-validator';

/** POST /api/v1/points/award (contracts/points-api.md). */
export class AwardPointsDto {
  @IsString()
  @IsNotEmpty()
  playerId!: string;

  @Type(() => Number)
  @IsNumber()
  @Min(0.00000001, { message: 'bigBlind must be greater than 0' })
  bigBlind!: number;

  @IsBoolean()
  dealtIn!: boolean;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  tableId?: number;

  @IsOptional()
  @IsString()
  tableStakes?: string;

  @IsOptional()
  @IsString()
  handId?: string;

  /** Optional display name to seed a profile on first award. */
  @IsOptional()
  @IsString()
  displayName?: string;
}
