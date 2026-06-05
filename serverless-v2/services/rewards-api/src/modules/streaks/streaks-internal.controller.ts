import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { StreaksService } from './streaks.service';
import { HandCompletedDto } from './dto/hand-completed.dto';

/** Trusted-caller internal endpoint for hand completions (FR-022). Not player-scoped. */
@Controller('internal/streaks')
export class StreaksInternalController {
  constructor(private readonly streaks: StreaksService) {}

  @Post('hand-completed')
  @HttpCode(200)
  async handCompleted(@Body() dto: HandCompletedDto) {
    const when = dto.completedAt ? new Date(dto.completedAt) : new Date();
    return { data: await this.streaks.recordHand(dto.playerId, when) };
  }
}
