/* ============================================================
   Streaks view — Hijack Poker
   ============================================================ */

function StreakHeroes({ streak }) {
  return (
    <div className="card fade-up">
      <div className="streak-hero">
        <div className="streak-cell">
          <div className="streak-ic flame"><I.flame s={28} /></div>
          <div className="streak-num" style={{ color: 'var(--flame-bright)' }}><CountUp value={streak.login} duration={900} /></div>
          <div className="streak-lab">Login streak</div>
          <div className="streak-best">personal best {streak.loginBest}</div>
        </div>
        <div className="streak-cell">
          <div className="streak-ic play"><I.cards s={26} /></div>
          <div className="streak-num" style={{ color: '#a5b0fc' }}><CountUp value={streak.play} duration={900} /></div>
          <div className="streak-lab">Play streak</div>
          <div className="streak-best">personal best {streak.playBest}</div>
        </div>
      </div>
    </div>
  );
}

function Milestones({ streak }) {
  return (
    <div className="card fade-up" style={{ animationDelay: '.08s' }}>
      <div className="card-pad">
        <div className="card-head">
          <div className="card-title"><span className="ic"><I.target s={19} /></span>Next Milestones</div>
        </div>
        {streak.milestones.map((m, i) => {
          const pct = (m.current / m.target) * 100;
          return (
            <div className="ms" key={i}>
              <div className="ms-top">
                <span className="ms-lab">
                  <span className={'ms-icchip ' + m.color}>{m.color === 'flame' ? <I.flame s={14} /> : <I.cards s={13} />}</span>
                  {`${m.kind} → ${m.target}-day`}<span className="pts">&nbsp;· {m.pts} pts</span>
                </span>
                <span className="ms-days">{m.days} days to go</span>
              </div>
              <ProgressBar pct={pct} variant={m.color} delay={300 + i * 150} />
            </div>
          );
        })}
      </div>
    </div>
  );
}

function ActivityHeatmap({ activity }) {
  const { daysInMonth, firstWeekday, days, today } = activity;
  const dow = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
  const cells = [];
  for (let i = 0; i < firstWeekday; i++) cells.push({ empty: true, key: 'e' + i });
  for (let d = 1; d <= daysInMonth; d++) cells.push({ day: d, lvl: days[d - 1], key: 'd' + d });
  return (
    <div className="card fade-up" style={{ animationDelay: '.14s' }}>
      <div className="card-pad">
        <div className="card-head">
          <div className="card-title"><span className="ic"><I.bolt s={18} /></span>Activity — June 2026</div>
          <span className="pill pill-felt">4 ACTIVE DAYS</span>
        </div>
        <div className="heat-wrap">
          <div className="heat-grid" style={{ marginBottom: 8 }}>
            {dow.map((d, i) => <div className="heat-dow" key={i}>{d}</div>)}
          </div>
          <div className="heat-grid">
            {cells.map((c) => c.empty
              ? <div className="heat-cell empty" key={c.key}></div>
              : <div className={'heat-cell' + (c.day === today ? ' today' : '')} data-lvl={c.lvl} key={c.key}>{c.day}</div>
            )}
          </div>
        </div>
        <div className="heat-legend">
          <div className="lg"><span className="sw" style={{ background: 'var(--surface-3)', border: '1px solid var(--line)' }}></span>None</div>
          <div className="lg"><span className="sw" style={{ background: 'rgba(70,201,142,0.32)' }}></span>Logged in</div>
          <div className="lg"><span className="sw" style={{ background: 'var(--felt)' }}></span>Played</div>
          <div className="lg"><span className="sw" style={{ background: 'rgba(90,176,255,0.4)' }}></span>Freeze used</div>
          <div className="lg"><span className="sw" style={{ background: 'rgba(255,92,108,0.35)' }}></span>Streak broken</div>
        </div>
      </div>
    </div>
  );
}

function Freezes({ streak }) {
  const total = streak.freezesAvailable + streak.freezesUsed;
  return (
    <div className="card fade-up" style={{ animationDelay: '.2s' }}>
      <div className="card-pad">
        <div className="card-head">
          <div className="card-title"><span className="ic" style={{ color: 'var(--frost)' }}><I.snowflake s={18} /></span>Streak Freezes</div>
          <span className="pill pill-frost">{streak.freezesAvailable} AVAILABLE</span>
        </div>
        <div className="freeze-tokens">
          {Array.from({ length: total }).map((_, i) => (
            <div className={'freeze-tok' + (i < streak.freezesUsed ? ' used' : '')} key={i}><I.snowflake s={22} /></div>
          ))}
        </div>
        <div className="freeze-note">
          <b>{streak.freezesUsed} used</b> this month. A freeze automatically protects your streak on a missed day — you're covered for {streak.freezesAvailable} more.
        </div>
      </div>
    </div>
  );
}

function StreakRewards({ streak }) {
  return (
    <div className="card fade-up" style={{ animationDelay: '.24s' }}>
      <div className="card-pad">
        <div className="card-head">
          <div className="card-title"><span className="ic"><I.star s={18} /></span>Streak Rewards</div>
        </div>
        <table className="table">
          <thead>
            <tr><th>Date</th><th>Type</th><th>Milestone</th><th className="ta-r">Points</th></tr>
          </thead>
          <tbody>
            {streak.rewards.map((r, i) => (
              <tr key={i}>
                <td className="tnum">{r.date}</td>
                <td><span className="tag"><span className="tag-dot" style={{ background: r.type === 'Login' ? 'var(--flame)' : '#818cf8' }}></span>{r.type}</span></td>
                <td className="tnum" style={{ color: 'var(--ink-soft)' }}>{r.milestone}</td>
                <td className="ta-r tnum" style={{ color: 'var(--felt-bright)', fontWeight: 700 }}>+{r.pts}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function StreaksView({ streak, activity }) {
  return (
    <div className="grid">
      <div className="row-2c">
        <StreakHeroes streak={streak} />
        <Milestones streak={streak} />
      </div>
      <ActivityHeatmap activity={activity} />
      <div className="row-2b">
        <Freezes streak={streak} />
        <StreakRewards streak={streak} />
      </div>
    </div>
  );
}

Object.assign(window, { StreaksView });
