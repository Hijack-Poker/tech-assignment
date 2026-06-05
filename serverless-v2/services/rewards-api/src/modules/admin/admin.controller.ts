import { Body, Controller, Get, HttpCode, Param, Post, Query, UseGuards } from '@nestjs/common';
import { Type } from 'class-transformer';
import { IsInt, IsOptional, IsString, Matches, Max, Min } from 'class-validator';
import { AdminService } from './admin.service';
import { AdjustPointsDto } from './dto/adjust-points.dto';
import { TierOverrideDto } from './dto/tier-override.dto';
import { AdminGuard } from '../../common/auth/admin.guard';

class AdminBoardQuery {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit = 100;

  @IsOptional()
  @IsString()
  @Matches(/^\d{4}-\d{2}$/, { message: 'month must be YYYY-MM' })
  month?: string;
}

class ResetBody {
  @IsOptional()
  @IsString()
  @Matches(/^\d{4}-\d{2}$/, { message: 'month must be YYYY-MM' })
  month?: string;
}

@Controller('admin')
@UseGuards(AdminGuard)
export class AdminController {
  constructor(private readonly admin: AdminService) {}

  @Get('players/:playerId/rewards')
  async profile(@Param('playerId') playerId: string) {
    return { data: await this.admin.getProfile(playerId) };
  }

  @Post('points/adjust')
  @HttpCode(201)
  async adjust(@Body() dto: AdjustPointsDto) {
    return { data: await this.admin.adjustPoints(dto) };
  }

  @Post('tier/override')
  @HttpCode(200)
  async override(@Body() dto: TierOverrideDto) {
    return { data: await this.admin.overrideTier(dto) };
  }

  @Get('leaderboard')
  async leaderboard(@Query() query: AdminBoardQuery) {
    return { data: await this.admin.adminLeaderboard(query.limit, query.month) };
  }

  @Post('maintenance/monthly-reset')
  async reset(@Body() body: ResetBody) {
    return { data: await this.admin.monthlyReset(body.month) };
  }
}
