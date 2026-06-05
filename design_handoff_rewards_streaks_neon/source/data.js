/* ============================================================
   Mock data for Hijack Poker — Rewards & Streaks
   Exposed on window.HP
   ============================================================ */
(function () {
  const leaderboard = [
    { rank: 1, name: 'ValueTown', pts: 17556 },
    { rank: 2, name: 'PocketKings', pts: 17362 },
    { rank: 3, name: 'Satellite', pts: 17225 },
    { rank: 4, name: 'LooseCall', pts: 16615 },
    { rank: 5, name: 'RockSolid', pts: 16613 },
    { rank: 6, name: 'BadBeat', pts: 16449 },
    { rank: 7, name: 'MiddleStack', pts: 16377 },
    { rank: 8, name: 'ManiacMode', pts: 15265 },
    { rank: 9, name: 'RunItTwice', pts: 14722 },
    { rank: 10, name: 'ThreeWay', pts: 14075 },
  ];

  const me = { rank: 49, name: 'You', pts: 1125 };

  // Tier ladder
  const tiers = [
    { name: 'Bronze',   min: 0,    mult: 1.0,  hex: '#c98a5e' },
    { name: 'Silver',   min: 750,  mult: 1.25, hex: '#cdd3da' },
    { name: 'Gold',     min: 2000, mult: 1.5,  hex: '#e7c873' },
    { name: 'Platinum', min: 4000, mult: 1.75, hex: '#8fe3d4' },
    { name: 'Diamond',  min: 7500, mult: 2.0,  hex: '#9bc7ff' },
  ];
  const currentTierIdx = 1;            // Silver
  const points = 1125;
  const nextTierMin = tiers[2].min;    // Gold @ 2000
  const toNext = nextTierMin - points; // 875

  // Points history — 62 rows
  const stakesPool = ['2/5', '5/10', '5/10', '10/20', '1/2', '5/10'];
  const typePool = [
    { t: 'gameplay', base: 10, x: 1.25, color: 'var(--felt-bright)' },
    { t: 'gameplay', base: 10, x: 1.25, color: 'var(--felt-bright)' },
    { t: 'bonus',    base: 50, x: 1.25, color: 'var(--gold)' },
    { t: 'tourney',  base: 25, x: 1.25, color: 'var(--frost)' },
    { t: 'streak',   base: 100, x: 1.0, color: 'var(--flame)' },
  ];
  const history = [];
  let ts = new Date('2026-06-02T15:57:31');
  for (let i = 0; i < 62; i++) {
    const tp = typePool[i % 7 === 0 ? 2 : (i % 5 === 0 ? 3 : (i % 11 === 0 ? 4 : 0))];
    const stakes = stakesPool[i % stakesPool.length];
    const earned = +(tp.base * tp.x).toFixed(2);
    const d = new Date(ts.getTime() - i * 37 * 60000);
    history.push({
      id: i,
      date: d,
      type: tp.t,
      typeColor: tp.color,
      stakes: tp.t === 'gameplay' || tp.t === 'tourney' ? stakes : '—',
      base: tp.base,
      x: tp.x,
      earned,
    });
  }

  // Streaks
  const streak = {
    login: 3, loginBest: 3,
    play: 7, playBest: 7,
    freezesAvailable: 3, freezesUsed: 0,
    milestones: [
      { kind: 'Login', target: 7, pts: 150, current: 3, days: 4, color: 'flame' },
      { kind: 'Play', target: 14, pts: 800, current: 7, days: 7, color: 'indigo' },
    ],
    rewards: [
      { date: '6/4/2026', type: 'Login', milestone: '3-day', pts: 50 },
      { date: '6/2/2026', type: 'Play', milestone: '7-day', pts: 300 },
      { date: '5/29/2026', type: 'Play', milestone: '3-day', pts: 100 },
      { date: '5/26/2026', type: 'Login', milestone: '3-day', pts: 50 },
    ],
  };

  // Activity heatmap for 2026-06 (30 days). 0 none, 1 logged, 2 played, 3 freeze, 4 broken
  // First 4 days active per screenshot (played, played, logged, logged), then today.
  const activity = {
    year: 2026, month: 6, daysInMonth: 30, firstWeekday: 1, // Mon
    today: 4,
    days: (() => {
      const arr = Array(30).fill(0);
      arr[0] = 2; arr[1] = 2; arr[2] = 1; arr[3] = 1; // days 1-4
      return arr;
    })(),
  };

  window.HP = { leaderboard, me, tiers, currentTierIdx, points, nextTierMin, toNext, history, streak, activity };
})();
