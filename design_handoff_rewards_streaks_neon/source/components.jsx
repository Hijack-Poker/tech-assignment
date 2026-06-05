/* ============================================================
   Shared components, icons, hooks — Hijack Poker
   ============================================================ */
const { useState, useEffect, useRef, useCallback } = React;

/* ---------- Icons (simple line/solid, Lucide-ish) ---------- */
const Svg = ({ s = 20, sw = 1.9, fill = 'none', children, ...p }) => (
  <svg width={s} height={s} viewBox="0 0 24 24" fill={fill} stroke={fill === 'none' ? 'currentColor' : 'none'}
       strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" {...p}>{children}</svg>
);
const I = {
  trophy: (p) => <Svg {...p}><path d="M7 4h10v5a5 5 0 0 1-10 0V4Z"/><path d="M7 5H4v2a3 3 0 0 0 3 3M17 5h3v2a3 3 0 0 1-3 3"/><path d="M12 14v3M9 21h6M9.5 21l.5-4M14.5 21l-.5-4"/></Svg>,
  flame: (p) => <Svg fill="currentColor" sw={0} {...p}><path d="M12 2c.7 2.8-1.4 4.3-2.6 6C8 10 8 12.4 9.6 13.6c.2-1.1.9-2 1.7-2.6-.3 1.6.2 2.6 1.1 3.6 1.4 1.5 1 3.4-.2 4.4 3.6-.5 6-3 6-6.3 0-3.4-2.6-5.2-3.4-8C14.2 6 13 6.6 12.6 7.7 12.1 6 12.4 3.7 12 2Z"/></Svg>,
  cards: (p) => <Svg {...p}><rect x="3.5" y="6" width="11" height="14" rx="2" transform="rotate(-9 9 13)"/><path d="M14.5 6.5 19 8a2 2 0 0 1 1.3 2.5l-2.4 8"/></Svg>,
  snowflake: (p) => <Svg {...p}><path d="M12 2v20M4.2 6.5l15.6 9M19.8 6.5 4.2 15.5"/><path d="M12 5l2 1.6M12 5l-2 1.6M12 19l2-1.6M12 19l-2-1.6"/></Svg>,
  bell: (p) => <Svg {...p}><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.7 21a2 2 0 0 1-3.4 0"/></Svg>,
  logout: (p) => <Svg {...p}><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/></Svg>,
  arrowLeft: (p) => <Svg {...p}><path d="M19 12H5M12 19l-7-7 7-7"/></Svg>,
  check: (p) => <Svg {...p}><path d="M20 6 9 17l-5-5"/></Svg>,
  chevL: (p) => <Svg {...p}><path d="m15 18-6-6 6-6"/></Svg>,
  chevR: (p) => <Svg {...p}><path d="m9 18 6-6-6-6"/></Svg>,
  chevD: (p) => <Svg {...p}><path d="m6 9 6 6 6-6"/></Svg>,
  bolt: (p) => <Svg fill="currentColor" sw={0} {...p}><path d="M13 2 4 14h6l-1 8 9-12h-6l1-8Z"/></Svg>,
  target: (p) => <Svg {...p}><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.4" fill="currentColor"/></Svg>,
  star: (p) => <Svg fill="currentColor" sw={0} {...p}><path d="m12 3 2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9 6.8 19.2l1-5.8L3.5 9.2l5.9-.9L12 3Z"/></Svg>,
  spade: (p) => <Svg fill="currentColor" sw={0} {...p}><path d="M12 3C9 6 4 8.5 4 12.5A4 4 0 0 0 10 16c0 1.4-.6 2.6-2 3.5h8c-1.4-.9-2-2.1-2-3.5a4 4 0 0 0 6-3.5C20 8.5 15 6 12 3Z"/></Svg>,
  clock: (p) => <Svg {...p}><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></Svg>,
};

/* ---------- Suit glyph mark ---------- */
function HijackMark({ size = 30 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" style={{ position: 'relative', zIndex: 1 }}>
      <defs>
        <linearGradient id="hgGold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f4dd95" /><stop offset="1" stopColor="#c8a64e" />
        </linearGradient>
      </defs>
      <path fill="url(#hgGold)" d="M12 3C9 6 4 8.5 4 12.5A4 4 0 0 0 10 16c0 1.4-.6 2.6-2 3.5h8c-1.4-.9-2-2.1-2-3.5a4 4 0 0 0 6-3.5C20 8.5 15 6 12 3Z" />
    </svg>
  );
}

/* ---------- Count-up hook ----------
   Initial value IS the target, so static / paused-tab renders are correct.
   We only animate from 0 when the page is genuinely visible & motion is allowed. */
function useCountUp(target, { duration = 1200, decimals = 0, start = true } = {}) {
  const [val, setVal] = useState(target);
  const raf = useRef(0);
  useEffect(() => {
    if (!start) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce || document.hidden) { setVal(target); return; }
    setVal(0);
    const t0 = performance.now();
    const tick = (now) => {
      const p = Math.min(1, (now - t0) / duration);
      const e = 1 - Math.pow(1 - p, 3);
      setVal(target * e);
      if (p < 1) raf.current = requestAnimationFrame(tick);
      else setVal(target);
    };
    raf.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf.current);
  }, [target, start]);
  const factor = Math.pow(10, decimals);
  const shown = Math.round(val * factor) / factor;
  return decimals ? shown.toFixed(decimals) : Math.round(shown).toLocaleString();
}

function CountUp({ value, decimals = 0, duration = 1200, className, prefix = '', suffix = '' }) {
  const txt = useCountUp(value, { decimals, duration });
  return <span className={'tnum ' + (className || '')}>{prefix}{txt}{suffix}</span>;
}

/* ---------- Animated bar ----------
   Width is set inline (final value) so it's correct even with no JS/animation.
   CSS `body.ready` adds a grow-in animation as enhancement. */
function ProgressBar({ pct, variant = 'gold' }) {
  const w = Math.max(0, Math.min(100, pct)) + '%';
  return <div className={'bar ' + variant}><span style={{ '--w': w, width: w }}></span></div>;
}

/* ---------- Confetti (canvas, gold/felt) ---------- */
function fireConfetti() {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce) return;
  const c = document.createElement('canvas');
  Object.assign(c.style, { position: 'fixed', inset: '0', width: '100%', height: '100%', pointerEvents: 'none', zIndex: 9999 });
  document.body.appendChild(c);
  const ctx = c.getContext('2d');
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const resize = () => { c.width = innerWidth * dpr; c.height = innerHeight * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); };
  resize();
  const colors = ['#e7c873', '#f4dd95', '#46c98e', '#5ab0ff', '#ff9460', '#f4f1e9'];
  const N = 150;
  const parts = Array.from({ length: N }, () => ({
    x: innerWidth / 2 + (Math.random() - 0.5) * 240,
    y: innerHeight * 0.32,
    vx: (Math.random() - 0.5) * 13,
    vy: -10 - Math.random() * 11,
    g: 0.32 + Math.random() * 0.15,
    s: 5 + Math.random() * 7,
    rot: Math.random() * 6.28, vr: (Math.random() - 0.5) * 0.35,
    col: colors[(Math.random() * colors.length) | 0],
    life: 0, max: 90 + Math.random() * 50,
  }));
  let frame = 0;
  (function loop() {
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    let alive = false;
    for (const p of parts) {
      p.life++; if (p.life > p.max) continue; alive = true;
      p.vy += p.g; p.x += p.vx; p.y += p.vy; p.vx *= 0.99; p.rot += p.vr;
      const a = Math.max(0, 1 - p.life / p.max);
      ctx.save(); ctx.globalAlpha = a; ctx.translate(p.x, p.y); ctx.rotate(p.rot);
      ctx.fillStyle = p.col; ctx.fillRect(-p.s / 2, -p.s / 2, p.s, p.s * 0.6);
      ctx.restore();
    }
    frame++;
    if (alive && frame < 200) requestAnimationFrame(loop);
    else c.remove();
  })();
  addEventListener('resize', resize, { once: true });
}

/* ---------- Toast ---------- */
function Toast({ toast }) {
  if (!toast) return null;
  return (
    <div className="toast-wrap">
      <div className="toast" key={toast.id}>
        <div className="toast-ic"><I.check s={18} /></div>
        <div>
          <div className="toast-title">{toast.title}</div>
          {toast.sub && <div className="toast-sub">{toast.sub}</div>}
        </div>
      </div>
    </div>
  );
}

Object.assign(window, { I, HijackMark, useCountUp, CountUp, ProgressBar, fireConfetti, Toast });
