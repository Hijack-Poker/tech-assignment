import { Type } from 'class-transformer';
import { IsNotEmpty, IsNumber, IsString } from 'class-validator';

/** POST /admin/points/adjust (contracts/admin-api.md, FR-022). */
export class AdjustPointsDto {
  @IsString()
  @IsNotEmpty()
  playerId!: string;

  @Type(() => Number)
  @IsNumber()
  points!: number; // may be negative; non-zero enforced in the service

  @IsString()
  @IsNotEmpty()
  reason!: string;
}
