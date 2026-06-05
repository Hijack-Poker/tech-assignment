/* ============================================================
   Rewards view — Hijack Poker
   ============================================================ */
function initials(name) {
  const parts = name.replace(/([a-z])([A-Z])/g, '$1 $2').split(' ');
  return (parts[0][0] + (parts[1] ? parts[1][0] : parts[0][1] || '')).toUpperCase();
}
function fmtDate(d) {
  return d.toLocaleDateString('en-US') + ', ' + d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', second: '2-digit' });
}

/* ---- Tier hero ---- */
function TierHero() {
  const { points, tiers, currentTierIdx, toNext, nextTierMin } = window.HP;
  const cur = tiers[currentTierIdx];
  const prevMin = cur.min;
  const pct = ((points - prevMin) / (nextTierMin - prevMin)) * 100;
  return (
    <div className="card tier-hero fade-up">
      <div className="tier-glow"></div>
      <div className="card-pad">
        <div className="card-head" style={{ marginBottom: 22 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <div className="tier-badge"><div className="ring"></div><I.trophy s={30} /></div>
            <div>
              <div className="tier-name">{cur.name} Tier</div>
              <div className="tier-sub">Season standing · {cur.mult}× points</div>
            </div>
          </div>
          <span className="pill pill-gold"><I.bolt s={13} />{cur.mult}× points</span>
        </div>

        <div className="bignum"><CountUp value={points} duration={1400} /></div>
        <div className="bignum-label">monthly points earned</div>

        <div className="next-row">
          <span className="lab">Next: <b>{tiers[currentTierIdx + 1].name}</b></span>
          <span className="lab"><CountUp value={toNext} /> pts to go</span>
        </div>
        <ProgressBar pct={pct} variant="gold" />

        <div className="tier-stats">
          <div className="stat-tile"><div className="k">Global Rank</div><div className="v gold">#49</div></div>
          <div className="stat-tile"><div className="k">This Month</div><div className="v">+{(1125).toLocaleString()}</div></div>
          <div className="stat-tile"><div className="k">Multiplier</div><div className="v felt">{cur.mult}×</div></div>
        </div>
      </div>
    </div>
  );
}

/* ---- Leaderboard ---- */
function Leaderboard() {
  const { leaderboard, me } = window.HP;
  return (
    <div className="card fade-up" style={{ animationDelay: '.08s' }}>
      <div className="card-pad">
        <div className="card-head">
          <div className="card-title"><span className="ic"><I.star s={19} /></span>Leaderboard</div>
          <span className="pill">SEASON</span>
        </div>
        <div className="lb-list">
          {leaderboard.map((p) => (
            <div className="lb-row" key={p.rank}>
              {p.rank <= 3
                ? <div className={'lb-medal g' + p.rank}>{p.rank}</div>
                : <div className="lb-rank">{p.rank}</div>}
              <div className="lb-name"><span className="lb-av">{initials(p.name)}</span>{p.name}</div>
              <div className="lb-pts"><CountUp value={p.pts} duration={1000 + p.rank * 60} /></div>
            </div>
          ))}
          <div className="lb-divider"></div>
          <div className="lb-row you">
            <div className="lb-rank">{me.rank}</div>
            <div className="lb-name"><span className="lb-av">YOU</span>{me.name}</div>
            <div className="lb-pts"><CountUp value={me.pts} /></div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ---- Tier ladder (replaces empty Tier Timeline) ---- */
function TierLadder() {
  const { tiers, currentTierIdx, points } = window.HP;
  const span = tiers[tiers.length - 1].min;
  const trackPct = Math.min(100, (points / span) * 100) + '%';
  return (
    <div className="card fade-up" style={{ animationDelay: '.14s' }}>
      <div className="card-pad">
        <div className="card-head">
          <div className="card-title"><span className="ic"><I.target s={19} /></span>Tier Ladder</div>
          <span className="pill pill-gold">{tiers[currentTierIdx].name.toUpperCase()} · {points.toLocaleString()} PTS</span>
        </div>
        <div className="ladder">
          <div className="ladder-track"><span style={{ '--w': trackPct, width: trackPct }}></span></div>
          {tiers.map((t, i) => {
            const state = i < currentTierIdx ? 'done' : i === currentTierIdx ? 'current' : 'locked';
            return (
              <div className={'rung ' + state} key={t.name}>
                <div className="rung-dot" style={state === 'done' ? { borderColor: t.hex + '55' } : null}>
                  {state === 'current' && <div className="rung-badge">YOU</div>}
                  <span className="rung-suit" style={state === 'current' ? null : { color: t.hex }}>{t.name[0]}</span>
                </div>
                <div style={{ textAlign: 'center' }}>
                  <div className="rung-name">{t.name}</div>
                  <div className="rung-min">{t.min.toLocaleString()} pts</div>
                  <div className="rung-mult">{t.mult}×</div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/* ---- Points history ---- */
function PointsHistory() {
  const { history } = window.HP;
  const [rows, setRows] = useState(10);
  const [page, setPage] = useState(0);
  const total = history.length;
  const pages = Math.ceil(total / rows);
  const start = page * rows;
  const slice = history.slice(start, start + rows);
  const changeRows = (n) => { setRows(n); setPage(0); };

  return (
    <div className="card fade-up" style={{ animationDelay: '.2s' }}>
      <div className="card-pad">
        <div className="card-head">
          <div className="card-title"><span className="ic"><I.clock s={19} /></span>Points History</div>
          <span className="pill">{total} ENTRIES</span>
        </div>
        <div style={{ overflowX: 'auto' }}>
          <table className="table">
            <thead>
              <tr>
                <th>Date</th><th>Type</th><th>Stakes</th>
                <th className="ta-r">Base</th><th className="ta-r">Mult</th><th className="ta-r">Earned</th>
              </tr>
            </thead>
            <tbody>
              {slice.map((r) => (
                <tr key={r.id}>
                  <td className="tnum" style={{ color: 'var(--ink-soft)' }}>{fmtDate(r.date)}</td>
                  <td><span className="tag"><span className="tag-dot" style={{ background: r.typeColor }}></span>{r.type}</span></td>
                  <td className="tnum">{r.stakes}</td>
                  <td className="ta-r tnum">{r.base}</td>
                  <td className="ta-r tnum" style={{ color: 'var(--ink-mute)' }}>{r.x.toFixed(2)}×</td>
                  <td className="ta-r tnum" style={{ color: 'var(--gold-bright)', fontWeight: 700 }}>+{r.earned}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="pager">
          <div className="pager-rows">
            Rows per page:
            <select value={rows} onChange={(e) => changeRows(+e.target.value)}>
              <option value={10}>10</option><option value={25}>25</option><option value={50}>50</option>
            </select>
          </div>
          <div className="pager-info">{start + 1}–{Math.min(start + rows, total)} of {total}</div>
          <div className="pager-btns">
            <button className="pg-btn" disabled={page === 0} onClick={() => setPage((p) => p - 1)}><I.chevL s={18} /></button>
            <button className="pg-btn" disabled={page >= pages - 1} onClick={() => setPage((p) => p + 1)}><I.chevR s={18} /></button>
          </div>
        </div>
      </div>
    </div>
  );
}

function RewardsView() {
  return (
    <div className="grid">
      <div className="row-2">
        <TierHero />
        <Leaderboard />
      </div>
      <TierLadder />
      <PointsHistory />
    </div>
  );
}

Object.assign(window, { RewardsView });
