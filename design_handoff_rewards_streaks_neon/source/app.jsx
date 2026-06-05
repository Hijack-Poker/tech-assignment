/* ============================================================
   App shell — Hijack Poker
   ============================================================ */
function App() {
  const params = new URLSearchParams(location.search);
  const initView = params.get('view') === 'streaks' ? 'streaks' : 'rewards';
  const [view, setView] = useState(initView);
  const [theme, setTheme] = useState(params.get('theme') || 'gold');
  const [toast, setToast] = useState(null);
  const [streak, setStreak] = useState(() => JSON.parse(JSON.stringify(window.HP.streak)));
  const [activity, setActivity] = useState(() => JSON.parse(JSON.stringify(window.HP.activity)));
  const [checkedIn, setCheckedIn] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const toastTimer = useRef(0);

  useEffect(() => {
    document.body.classList.remove('theme-gold', 'theme-neon', 'theme-fintech');
    document.body.classList.add('theme-' + theme);
  }, [theme]);

  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!reduce && !document.hidden) requestAnimationFrame(() => document.body.classList.add('ready'));
  }, []);

  const THEMES = [
    { id: 'gold', grad: 'linear-gradient(135deg,#f4dd95,#c8a64e)', label: 'Premium' },
    { id: 'neon', grad: 'linear-gradient(135deg,#6ef0ff,#7b5cff)', label: 'Neon' },
    { id: 'fintech', grad: 'linear-gradient(135deg,#8a9dff,#5468e6)', label: 'Fintech' },
  ];

  const showToast = useCallback((title, sub) => {
    clearTimeout(toastTimer.current);
    setToast({ id: Date.now(), title, sub });
    toastTimer.current = setTimeout(() => setToast(null), 3800);
  }, []);

  const checkIn = () => {
    if (checkedIn) { showToast('Already checked in today', 'Come back tomorrow to extend your streak'); return; }
    const nextLogin = streak.login + 1;
    setStreak((s) => ({
      ...s,
      login: nextLogin,
      loginBest: Math.max(s.loginBest, nextLogin),
    }));
    setActivity((a) => {
      const days = a.days.slice();
      days[a.today] = Math.max(days[a.today] || 0, 1);
      return { ...a, days };
    });
    setCheckedIn(true);
    fireConfetti();
    showToast(`Checked in! Login streak ${nextLogin}`, `+50 points · 3-day milestone secured`);
  };

  const notifications = [
    { ic: 'star', col: 'var(--gold)', t: 'You climbed to Silver Tier', s: 'Earn 875 more for Gold (1.5×)' },
    { ic: 'flame', col: 'var(--flame)', t: '3-day login streak reward', s: '+50 points credited' },
    { ic: 'target', col: 'var(--felt-bright)', t: 'Play streak hit 7 days', s: '+300 points · best ever' },
  ];

  return (
    <div className="shell">
      <header className="appbar">
        <div className="brand">
          <div className="brand-mark"><HijackMark size={30} /></div>
          <div>
            <div className="brand-name">{view === 'rewards' ? 'Rewards Dashboard' : 'Streaks'}</div>
            <div className="brand-sub">Hijack Poker · signed in as <b>demo-player</b></div>
          </div>
        </div>

        <div className="appbar-right">
          <div className="theme-swatches" role="group" aria-label="Accent direction">
            {THEMES.map((t) => (
              <button key={t.id} className={'sw-btn' + (theme === t.id ? ' active' : '')} title={t.label}
                onClick={() => setTheme(t.id)} style={{ background: t.grad }} aria-label={t.label}></button>
            ))}
          </div>
          <div className="nav-seg">
            <button className={'nav-tab' + (view === 'rewards' ? ' active' : '')} onClick={() => setView('rewards')}>
              <I.trophy s={15} />Rewards
            </button>
            <button className={'nav-tab' + (view === 'streaks' ? ' active' : '')} onClick={() => setView('streaks')}>
              <I.flame s={15} />Streaks
            </button>
          </div>

          <div style={{ position: 'relative' }}>
            <button className="icon-btn" onClick={() => setNotifOpen((o) => !o)} aria-label="Notifications">
              <I.bell s={20} /><span className="badge">3</span>
            </button>
            {notifOpen && (
              <div className="notif-pop">
                <div className="notif-head">Notifications</div>
                {notifications.map((n, i) => (
                  <div className="notif-item" key={i}>
                    <span className="notif-ic" style={{ color: n.col, background: 'color-mix(in srgb, ' + n.col + ' 14%, transparent)' }}>
                      {n.ic === 'star' ? <I.star s={15} /> : n.ic === 'flame' ? <I.flame s={15} /> : <I.target s={15} />}
                    </span>
                    <div><div className="notif-t">{n.t}</div><div className="notif-s">{n.s}</div></div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {view === 'streaks'
            ? <button className="btn btn-gold" onClick={checkIn}><I.check s={16} />{checkedIn ? 'Checked in' : 'Daily check-in'}</button>
            : <button className="btn btn-ghost" aria-label="Log out"><I.logout s={16} />Log out</button>}
        </div>
      </header>

      {view === 'rewards' ? <RewardsView /> : <StreaksView streak={streak} activity={activity} />}

      <Toast toast={toast} />
      {notifOpen && <div className="notif-scrim" onClick={() => setNotifOpen(false)}></div>}
    </div>
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(<App />);
