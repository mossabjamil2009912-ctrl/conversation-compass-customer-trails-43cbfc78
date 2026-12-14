import { useEffect, useRef, useState } from "react";
import { MapPin, Music, Music2, ShieldCheck, Zap } from "lucide-react";
import { nocWorkingPages, type nocSummary } from "@/lib/noc";
import { NocStationFlow } from "./NocStationFlow";

type Summary = ReturnType<typeof nocSummary>;
type Row = Summary["rows"][number];

// Approximate positions on the stylised map (viewBox 400x260).
const CITY_POINTS: [string, number, number][] = [
  ["صعدة", 120, 40],
  ["حجة", 85, 85],
  ["عمران", 120, 88],
  ["صنعاء", 130, 112],
  ["الحديدة", 62, 130],
  ["مأرب", 190, 108],
  ["ذمار", 132, 148],
  ["إب", 118, 178],
  ["تعز", 98, 205],
  ["عدن", 140, 232],
  ["سيئون", 290, 92],
  ["المكلا", 300, 168],
];
const YEMEN =
  "M40 120 L60 60 L110 20 L170 35 L230 30 L300 40 L370 60 L390 95 L360 130 L310 170 L250 190 L190 220 L140 245 L95 230 L70 200 L50 165 Z";

function useCountUp(target: number) {
  const [value, setValue] = useState(target);
  const from = useRef(target);
  useEffect(() => {
    const start = from.current,
      t0 = performance.now();
    let raf = 0;
    const step = (t: number) => {
      const k = Math.min(1, (t - t0) / 1200);
      const v = start + (target - start) * (1 - (1 - k) ** 3);
      setValue(v);
      from.current = v;
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target]);
  return value;
}

function useAmbient() {
  const [on, setOn] = useState(false);
  const ctx = useRef<AudioContext | null>(null);
  const stop = useRef<(() => void) | null>(null);
  useEffect(() => () => void ctx.current?.close(), []);
  const toggle = async () => {
    if (on) {
      stop.current?.();
      setOn(false);
      return;
    }
    try {
      ctx.current ??= new AudioContext();
      const c = ctx.current;
      await c.resume();
      const master = c.createGain();
      master.gain.value = 0;
      master.gain.linearRampToValueAtTime(0.05, c.currentTime + 2);
      master.connect(c.destination);
      const oscs = [220, 277.18, 329.63, 440].map((f, i) => {
        const o = c.createOscillator(),
          g = c.createGain(),
          lfo = c.createOscillator(),
          lg = c.createGain();
        o.type = "sine";
        o.frequency.value = f;
        g.gain.value = 0.25;
        lfo.frequency.value = 0.08 + i * 0.03;
        lg.gain.value = 0.2;
        lfo.connect(lg).connect(g.gain);
        o.connect(g).connect(master);
        o.start();
        lfo.start();
        return [o, lfo];
      });
      stop.current = () => {
        master.gain.linearRampToValueAtTime(0, c.currentTime + 0.6);
        oscs.flat().forEach((o) => o.stop(c.currentTime + 0.7));
      };
      setOn(true);
    } catch {
      setOn(false);
    }
  };
  return { on, toggle };
}

export function NocShowcase({
  summary,
  paused,
  onFocus,
}: {
  summary: Summary;
  paused: boolean;
  onFocus: (id: string) => void;
}) {
  const pages = nocWorkingPages(summary.rows);
  const [page, setPage] = useState(0);
  const current = pages.length ? page % pages.length : 0;
  useEffect(() => {
    if (paused || pages.length < 2) return;
    const id = setInterval(() => setPage((p) => p + 1), 10_000);
    return () => clearInterval(id);
  }, [paused, pages.length]);
  const total = useCountUp((summary.load ?? summary.pv ?? 0) / 1000);
  const ambient = useAmbient();
  const [clock, setClock] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setClock(new Date()), 1000);
    return () => clearInterval(id);
  }, []);
  const activeCities = new Set(
    summary.rows.filter((s) => s.fresh && s.state === "ok").map((s) => s.city ?? ""),
  );
  const cards: Row[] = pages[current] ?? [];
  const critical = summary.critical;
  return (
    <section className="noc-show" aria-label="عرض المحطات العاملة">
      <div className="noc-show-top">
        <article className="noc-show-total">
          <span>
            <Zap size={22} /> إجمالي القدرة المغذية الآن
          </span>
          <strong>
            <bdi>{total.toFixed(2)}</bdi> <small>MW</small>
          </strong>
          <p>
            {pages.flat().length} محطة تعمل الآن من {summary.rows.length}
          </p>
          <time dir="ltr">
            {new Intl.DateTimeFormat("en-GB", {
              timeZone: "Asia/Aden",
              hour: "2-digit",
              minute: "2-digit",
              second: "2-digit",
            }).format(clock)}
          </time>
        </article>
        <div className="noc-show-map" aria-label="خريطة المدن">
          <svg viewBox="0 0 400 260" role="img" aria-label="خريطة اليمن ومحطات أكتس">
            <path d={YEMEN} className="noc-map-land" />
            {CITY_POINTS.map(([name, x, y]) => {
              const active = [...activeCities].some((c) => c.includes(name));
              return (
                <g key={name} className={active ? "noc-map-city is-active" : "noc-map-city"}>
                  {active && <circle cx={x} cy={y} r={9} className="noc-map-pulse" />}
                  <circle cx={x} cy={y} r={4} />
                  <text x={x + 8} y={y + 4}>
                    {name}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
        <button
          type="button"
          className="noc-show-sound"
          aria-pressed={ambient.on}
          onClick={() => void ambient.toggle()}
        >
          {ambient.on ? <Music2 size={18} /> : <Music size={18} />}
          {ambient.on ? "إيقاف النغمة" : "تشغيل النغمة"}
        </button>
      </div>
      <div className="noc-show-cards" key={current}>
        {cards.map((s) => (
          <article key={s.id} className={`noc-show-card station-${s.brand}`}>
            <header>
              <MapPin size={16} />
              <h3>{s.name}</h3>
              {s.vital && <ShieldCheck size={16} />}
            </header>
            <button
              type="button"
              className="noc-show-flow"
              aria-label={`تكبير مخطط ${s.name}`}
              onClick={() => onFocus(s.id)}
            >
              <NocStationFlow station={s} />
            </button>
            <footer>
              <span className="noc-show-online">● تعمل</span>
              <span>{s.city || "مدينة غير مصنفة"}</span>
            </footer>
          </article>
        ))}
        {!cards.length && <p className="noc-empty">لا توجد محطات تعمل بقراءة حديثة الآن.</p>}
      </div>
      {pages.length > 1 && (
        <div className="noc-show-dots" aria-label="صفحات المحطات">
          {pages.map((_, i) => (
            <button
              key={i}
              type="button"
              aria-label={`الصفحة ${i + 1}`}
              aria-current={i === current}
              onClick={() => setPage(i)}
            />
          ))}
        </div>
      )}
      <div className={`noc-show-ticker ${critical.length ? "is-alert" : ""}`} role="status">
        <b>{critical.length ? "تنبيهات هامة" : "شبكة أكتس"}</b>
        <div>
          <span>
            {critical.length
              ? critical.map((s) => `توقف ${s.name}${s.city ? ` · ${s.city}` : ""}`).join("   ◆   ")
              : `${pages.flat().length} محطة تعمل الآن   ◆   ${summary.fresh} قراءة حديثة   ◆   طاقة مستدامة لحياة أفضل`}
          </span>
        </div>
      </div>
    </section>
  );
}
