import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  Activity,
  Bell,
  BellOff,
  Maximize,
  Minimize,
  RefreshCw,
  Settings,
  ShieldCheck,
  MapPin,
  Zap,
  Sun,
  ArrowRight,
  Volume2,
} from "lucide-react";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getNoc, saveNocMetadata } from "@/lib/noc.functions";
import { nocSummary, type NocStation } from "@/lib/noc";
import logo from "@/assets/actes-station-default.png.asset.json";
import { NocStationFlow } from "./NocStationFlow";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";

type Snapshot = { stations: NocStation[]; fetchedAt: string };
const number = (v: number | null, scale = 1) =>
  v == null ? "—" : new Intl.NumberFormat("en-US", { maximumFractionDigits: 3 }).format(v / scale);
const time = (ts: string | null) =>
  ts && Number.isFinite(Date.parse(ts))
    ? new Intl.DateTimeFormat("ar", {
        timeZone: "Asia/Aden",
        hour: "2-digit",
        minute: "2-digit",
        day: "numeric",
        month: "short",
      }).format(new Date(ts))
    : "لا توجد قراءة";
export function NocWallboard({
  pw,
  initial,
  onLogout,
}: {
  pw: string;
  initial: Snapshot;
  onLogout: () => void;
}) {
  const get = useServerFn(getNoc),
    save = useServerFn(saveNocMetadata),
    qc = useQueryClient();
  const [paused, setPaused] = useState(false),
    [settings, setSettings] = useState(false),
    [sound, setSound] = useState(false),
    [full, setFull] = useState(false);
  const [now, setNow] = useState(Date.parse(initial.fetchedAt)),
    [message, setMessage] = useState("");
  const [chosen, setChosen] = useState(""),
    [city, setCity] = useState(""),
    [vital, setVital] = useState(false);
  const [focused, setFocused] = useState<string | null>(null),
    [motion, setMotion] = useState(true);
  const audio = useRef<AudioContext | null>(null),
    sounded = useRef(new Set<string>());
  const q = useQuery({
    queryKey: ["noc"],
    queryFn: () => get({ data: { pw } }),
    initialData: initial,
    meta: { private: true },
    retry: false,
    staleTime: 30_000,
    refetchInterval: paused ? false : 60_000,
    refetchIntervalInBackground: true,
  });
  const summary = nocSummary(q.data.stations, now);
  const selected = summary.rows.find((s) => s.id === focused);
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 10_000);
    setNow(Date.now());
    return () => clearInterval(id);
  }, []);
  useEffect(() => {
    const sync = () => setFull(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", sync);
    return () => document.removeEventListener("fullscreenchange", sync);
  }, []);
  useEffect(
    () => () => {
      void audio.current?.close();
    },
    [],
  );
  const alarmIds = summary.critical
    .flatMap((s) =>
      s.alerts.filter((a) => a.kind === "fault" || a.kind === "offline").map((a) => a.id),
    )
    .sort()
    .join("|");
  useEffect(() => {
    if (!sound || !audio.current || !alarmIds) return;
    const ids = alarmIds.split("|"),
      fresh = ids.filter((id) => !sounded.current.has(id));
    if (!fresh.length) return;
    ids.forEach((id) => sounded.current.add(id));
    const context = audio.current;
    if (context.state !== "running") return;
    for (let i = 0; i < 2; i++) {
      const oscillator = context.createOscillator(),
        gain = context.createGain();
      oscillator.connect(gain);
      gain.connect(context.destination);
      oscillator.frequency.value = 660;
      const start = context.currentTime + i * 0.35;
      gain.gain.setValueAtTime(0.08, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.2);
      oscillator.start(start);
      oscillator.stop(start + 0.22);
    }
  }, [alarmIds, sound]);
  const mutation = useMutation({
    mutationFn: () => save({ data: { pw, systemId: chosen, city, vital } }),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ["noc"] });
      setMessage("تم حفظ تصنيف المحطة");
    },
    onError: () => setMessage("تعذر الحفظ؛ حاول مجدداً"),
  });
  const cities = [...new Set(summary.rows.map((s) => s.city || "غير مصنفة"))].sort((a, b) =>
    a.localeCompare(b, "ar"),
  );
  const toggleFull = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
      setMessage("");
    } catch {
      setMessage("تعذر ملء الشاشة؛ يمكنك استخدام F11 على الكمبيوتر.");
    }
  };
  const toggleSound = async () => {
    if (sound) {
      setSound(false);
      return;
    }
    try {
      audio.current ??= new AudioContext();
      await audio.current.resume();
      setSound(true);
    } catch {
      setMessage("الصوت غير متاح في هذا المتصفح");
    }
  };
  return (
    <main
      className="noc-screen noc-visual"
      dir="rtl"
      data-testid="noc-wallboard"
      data-motion={motion}
    >
      <header className="noc-header">
        <div className="noc-identity">
          <img src={logo.url} width={150} height={88} alt="أكتس ACTES" fetchPriority="high" />
          <div>
            <span className="noc-eyebrow">مركز المراقبة الموحد</span>
            <h1>غرفة عمليات أكتس</h1>
            <span className="noc-subtitle" dir="ltr">
              ACTES · OPERATIONS CENTER
            </span>
          </div>
        </div>
        <div className="noc-toolbar">
          <span className="noc-connection">
            <i />
            {paused ? "التحديث متوقف مؤقتاً" : q.isError ? "تعذر التحديث" : "تحديث كل دقيقة"}
          </span>
          <button aria-label="تحديث الآن" disabled={q.isFetching} onClick={() => void q.refetch()}>
            <RefreshCw size={18} />
          </button>
          <button
            aria-label={paused ? "استئناف التحديث" : "إيقاف التحديث مؤقتاً"}
            onClick={() => setPaused(!paused)}
          >
            {paused ? "استئناف" : "إيقاف مؤقت"}
          </button>
          <button
            aria-label={sound ? "كتم صوت التنبيهات" : "تفعيل صوت التنبيهات"}
            aria-pressed={sound}
            onClick={() => void toggleSound()}
          >
            {sound ? <Volume2 size={18} /> : <BellOff size={18} />}
          </button>
          <button
            aria-label="تصنيف المحطات"
            aria-pressed={settings}
            onClick={() => setSettings(!settings)}
          >
            <Settings size={18} />
          </button>
          <button
            aria-label={full ? "الخروج من ملء الشاشة" : "ملء الشاشة"}
            onClick={() => void toggleFull()}
          >
            {full ? <Minimize size={18} /> : <Maximize size={18} />}
          </button>
          <button
            onClick={() => {
              qc.removeQueries({ queryKey: ["noc"] });
              onLogout();
            }}
          >
            خروج
          </button>
        </div>
      </header>
      <div className="noc-update">
        <span>آخر جلب: {time(q.data.fetchedAt)} · توقيت اليمن</span>
        <span>القراءات محفوظة من مصادر المحطات؛ التحديث لا يعني وصول قياس جديد.</span>
      </div>
      {(message || q.isError || paused) && (
        <p className="noc-notice" role="status">
          {message ||
            (q.isError
              ? "تعذر التحديث؛ الأرقام أدناه من آخر جلب ناجح، وتُستبعد القراءات القديمة تلقائياً."
              : "التحديث متوقف مؤقتاً؛ القراءات القديمة لا تدخل في عدادات القدرة.")}
        </p>
      )}
      {settings && (
        <section className="noc-panel noc-settings" aria-label="إعداد تصنيف المحطات">
          <h2>
            <Settings size={20} /> تصنيف المدن والمنشآت الحيوية
          </h2>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              mutation.mutate();
            }}
          >
            <label>
              المحطة
              <select
                aria-label="المحطة"
                value={chosen}
                onChange={(e) => {
                  const s = summary.rows.find((s) => s.id === e.target.value);
                  setChosen(e.target.value);
                  setCity(s?.city ?? "");
                  setVital(s?.vital ?? false);
                  setMessage("");
                }}
              >
                <option value="">اختر محطة</option>
                {summary.rows.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              المدينة
              <input
                aria-label="المدينة"
                maxLength={80}
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="اكتب مدينة المحطة"
              />
            </label>
            <label className="noc-check">
              <input type="checkbox" checked={vital} onChange={(e) => setVital(e.target.checked)} />
              منشأة حيوية
            </label>
            <button type="submit" disabled={!chosen || mutation.isPending}>
              {mutation.isPending ? "جارٍ الحفظ..." : "حفظ التصنيف"}
            </button>
          </form>
          <p>لا يُحدد الموقع أو نوع المنشأة من اسمها تلقائياً.</p>
        </section>
      )}
      <section className="noc-metrics" aria-label="عدادات الشبكة">
        <article className="noc-panel noc-main-metric">
          <span className="noc-eyebrow">
            <Sun size={20} /> إجمالي قدرة الألواح الآن
          </span>
          <div className="noc-power">
            <bdi>{number(summary.pv, 1000)}</bdi>
            <span>ميجاوات</span>
          </div>
          <p>مجموع توليد الألواح المقاس · دون إضافة قدرة الأحمال</p>
          <div className="noc-meter">
            <span
              style={{
                width: `${summary.rows.length ? (summary.fresh / summary.rows.length) * 100 : 0}%`,
              }}
            />
          </div>
          <small>
            {summary.rows.filter((s) => s.pv != null).length} من {summary.rows.length} محطة لديها
            قراءة قدرة خلال 15 دقيقة
          </small>
        </article>
        <article className="noc-panel noc-side-metric">
          <span className="noc-eyebrow">
            <Zap size={20} /> إجمالي تغذية الأحمال الآن
          </span>
          <strong>
            <bdi>{number(summary.load, 1000)}</bdi> <small>ميجاوات</small>
          </strong>
          <p>من جميع المصادر، وليست كلها طاقة شمسية</p>
        </article>
        <article className="noc-panel noc-side-metric">
          <span className="noc-eyebrow">
            <Sun size={20} /> إنتاج الألواح اليوم
          </span>
          <strong>
            <bdi>{number(summary.daily, 1000)}</bdi> <small>ميجاوات ساعة</small>
          </strong>
          <p>
            آخر إنتاج مسجل اليوم بتوقيت اليمن · {summary.rows.filter((s) => s.daily != null).length}{" "}
            محطة
          </p>
        </article>
      </section>
      <section className="noc-counts" aria-label="حالة المحطات">
        {[
          ["المحطات المراقبة", summary.rows.length],
          ["تعمل حسب آخر حالة", summary.working],
          ["قراءات خلال 15 دقيقة", summary.fresh],
          ["منشآت حيوية", summary.rows.filter((s) => s.vital).length],
          ["تنبيهات حيوية حديثة", summary.critical.length],
        ].map(([label, value]) => (
          <div key={label}>
            <b>{value}</b>
            <span>{label}</span>
          </div>
        ))}
      </section>
      <section className="noc-flow-wall" aria-label="تدفقات طاقة المحطات">
        <div className="noc-flow-wall-heading">
          <div>
            <span className="noc-eyebrow">شبكة أكتس · مشهد الطاقة</span>
            <h2>
              <Activity size={24} /> تدفقات الطاقة في المحطات
            </h2>
          </div>
          <button onClick={() => setMotion(!motion)} aria-pressed={!motion}>
            {motion ? "إيقاف حركة التدفق" : "تشغيل حركة التدفق"}
          </button>
        </div>
        <div className="noc-visual-grid">
          {summary.rows.map((s) => (
            <article
              key={s.id}
              className={`noc-flow-card station-${s.brand} ${s.critical ? "noc-critical" : ""}`}
            >
              <header>
                <div>
                  <span className="noc-status" data-state={s.fresh ? s.state : "stale"} />
                  <h3>{s.name}</h3>
                  {s.vital && <ShieldCheck size={18} />}
                </div>
                <button aria-label={`تكبير مخطط ${s.name}`} onClick={() => setFocused(s.id)}>
                  <Maximize size={16} />
                </button>
              </header>
              <p className="noc-flow-location">
                {s.city || "مدينة غير مصنفة"} · <bdi>{s.brand === "deye" ? "Deye" : "Solis"}</bdi>
              </p>
              <NocStationFlow station={s} />
              <footer>
                <span
                  className={`noc-flow-condition ${s.fresh && s.state === "ok" ? "is-working" : ""}`}
                >
                  {!s.fresh
                    ? "تحتاج قراءة أحدث"
                    : s.state === "ok"
                      ? "تعمل"
                      : s.state === "alert"
                        ? "تنبيه مسجل"
                        : "متوقفة حسب البيانات"}
                </span>
                <span>{time(s.reading?.ts ?? null)}</span>
              </footer>
            </article>
          ))}
        </div>
        {!summary.rows.length && <p className="noc-empty">لا توجد محطات نشطة مسجلة بعد.</p>}
      </section>
      <div className="noc-content">
        <section className="noc-panel noc-cities">
          <h2>
            <MapPin size={22} /> انتشار شبكة أكتس <span>حسب المدن المسجلة</span>
          </h2>
          {!cities.length ? (
            <p className="noc-empty">لا توجد محطات نشطة مسجلة بعد.</p>
          ) : (
            <div className="noc-city-grid">
              {cities.map((city) => {
                const rows = summary.rows.filter((s) => (s.city || "غير مصنفة") === city),
                  pv = rows.some((s) => s.pv != null)
                    ? rows.reduce((a, s) => a + (s.pv ?? 0), 0)
                    : null,
                  critical = rows.filter((s) => s.critical).length;
                return (
                  <article key={city} className={`noc-city ${critical ? "noc-critical" : ""}`}>
                    <div className="noc-city-heading">
                      <MapPin size={18} />
                      <h3>{city}</h3>
                      <b>{rows.length}</b>
                    </div>
                    <strong>
                      <bdi>{number(pv)}</bdi> <small>كيلووات ألواح</small>
                    </strong>
                    <div
                      className="noc-city-dots"
                      aria-label={`${rows.filter((s) => s.state === "ok").length} محطة تعمل`}
                    >
                      {rows.map((s) => (
                        <span title={s.name} key={s.id} data-state={s.fresh ? s.state : "stale"} />
                      ))}
                    </div>
                    <p>
                      {rows.filter((s) => s.state === "ok").length} تعمل ·{" "}
                      {rows.filter((s) => s.vital).length} حيوية
                      {critical ? ` · ${critical} تنبيه` : ""}
                    </p>
                  </article>
                );
              })}
            </div>
          )}
          <p className="noc-footnote">
            المدينة غير المسجلة تظهر ضمن «غير مصنفة»؛ لا نضع نقاطاً جغرافية تقديرية.
          </p>
        </section>
        <section className="noc-panel noc-alerts" aria-label="تنبيهات المنشآت الحيوية">
          <h2>
            <Bell size={22} /> مراقبة المنشآت الحيوية <span>{summary.critical.length}</span>
          </h2>
          {summary.critical.length ? (
            summary.critical.map((s) => (
              <article key={s.id} className="noc-alert noc-critical">
                <b>{s.name}</b>
                <span>{s.city || "مدينة غير محددة"}</span>
                {s.alerts
                  .filter((a) => a.kind === "fault" || a.kind === "offline")
                  .map((a) => (
                    <p key={a.id}>
                      {a.detail || (a.kind === "fault" ? "عطل مسجل" : "تنبيه اتصال مسجل")} ·{" "}
                      {time(a.opened_at)}
                    </p>
                  ))}
                <small>وقت القراءة: {time(s.reading?.ts ?? null)}</small>
              </article>
            ))
          ) : (
            <div className="noc-empty">
              <ShieldCheck size={42} />
              <h3>لا توجد تنبيهات حيوية حديثة</h3>
              <p>هذا لا يثبت سلامة المحطات ذات القراءات المفقودة.</p>
            </div>
          )}
          <p className="noc-footnote">
            الحمل المتغذي لا يطلق إنذار توقف. البيانات المفقودة تعني أن الحالة تحتاج تحققاً.
          </p>
        </section>
      </div>
      <Dialog
        open={!!selected}
        onOpenChange={(open) => {
          if (!open) setFocused(null);
        }}
      >
        <DialogContent className="noc-screen noc-focus" dir="rtl" data-motion={motion}>
          <DialogTitle>{selected?.name ?? "مخطط المحطة"}</DialogTitle>
          <DialogDescription>
            تدفق الطاقة من آخر قياس · {time(selected?.reading?.ts ?? null)}
          </DialogDescription>
          {selected && (
            <div className={`station-${selected.brand}`}>
              <NocStationFlow station={selected} />
            </div>
          )}
        </DialogContent>
      </Dialog>
      <footer
        className={`noc-event-strip ${summary.critical.length ? "noc-critical" : ""}`}
        role={summary.critical.length ? "alert" : "status"}
      >
        <Bell size={20} />
        <b>{summary.critical.length ? "تنبيه منشأة حيوية" : "سجل المراقبة"}</b>
        <span>
          {summary.critical.length
            ? summary.critical.map((s) => s.name).join(" · ")
            : `${summary.fresh} قراءة حديثة من ${summary.rows.length} محطة · ${summary.rows.length - summary.fresh} تحتاج قراءة أحدث`}
        </span>
        <Link to="/">
          <ArrowRight size={16} /> الرئيسية
        </Link>
      </footer>
    </main>
  );
}
