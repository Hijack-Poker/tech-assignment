import { Type } from 'class-transformer';
import { IsInt, Max, Min, IsOptional } from 'class-validator';

/** Shared pagination query (spec FR-015): limit 1..100 (default 20), offset >= 0. */
export class PaginationDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit = 20;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  offset = 0;
}
