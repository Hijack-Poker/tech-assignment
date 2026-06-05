import { Injectable } from '@nestjs/common';
import { LeaderboardRepository } from './leaderboard.repository';
import { LeaderboardEntry } from '../../shared-types';
import { monthKey as monthKeyOf } from '../../config/rewards.rules';

export interface RankedEntry {
  rank: number;
  playerId: string;
  displayName: string;
  tier: number;
  monthlyPoints: number;
}

export interface LeaderboardView {
  monthKey: string;
  entries: Omit<RankedEntry, 'playerId'>[];
  ownRank: RankedEntry | null;
  totalRanked: number;
}

@Injectable()
export class LeaderboardService {
  constructor(private readonly repo: LeaderboardRepository) {}

  /**
   * Rank all standings for a month: monthlyPoints desc, tie-break earliest reachedAt asc
   * (spec FR-013 / Assumptions). Pure given the rows.
   */
  rank(rows: LeaderboardEntry[]): RankedEntry[] {
    return [...rows]
      .sort((a, b) => {
        if (b.monthlyPoints !== a.monthlyPoints) return b.monthlyPoints - a.monthlyPoints;
        return (a.reachedAt ?? 0) - (b.reachedAt ?? 0);
      })
      .map((e, i) => ({
        rank: i + 1,
        playerId: e.playerId,
        displayName: e.displayName,
        tier: e.tier,
        monthlyPoints: e.monthlyPoints,
      }));
  }

  /** Top-N plus the caller's own rank even if outside the top (FR-011, FR-012). */
  async getLeaderboard(
    ownPlayerId: string | undefined,
    limit: number,
    month?: string,
  ): Promise<LeaderboardView> {
    const mk = month ?? monthKeyOf(new Date());
    const ranked = this.rank(await this.repo.queryMonth(mk));
    const cappedLimit = Math.min(limit, 100); // top-100 ceiling (FR-011)
    const top = ranked.slice(0, cappedLimit).map(({ playerId: _pid, ...rest }) => rest);
    const own = ownPlayerId ? ranked.find((e) => e.playerId === ownPlayerId) ?? null : null;
    return { monthKey: mk, entries: top, ownRank: own, totalRanked: ranked.length };
  }

  /** Full ranked list with player ids retained (admin view, FR-024). */
  async getRankedRaw(limit: number, month?: string): Promise<RankedEntry[]> {
    const mk = month ?? monthKeyOf(new Date());
    return this.rank(await this.repo.queryMonth(mk)).slice(0, Math.min(limit, 100));
  }
}
