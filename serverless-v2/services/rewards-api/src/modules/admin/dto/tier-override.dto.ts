import { Type } from 'class-transformer';
import { IsInt, IsISO8601, Max, Min } from 'class-validator';
import { IsNotEmpty, IsString } from 'class-validator';

/** POST /admin/tier/override (contracts/admin-api.md, FR-023). */
export class TierOverrideDto {
  @IsString()
  @IsNotEmpty()
  playerId!: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(4)
  tier!: number;

  @IsISO8601()
  expiresAt!: string;
}
