import {
  hasTelemetryMeasurement,
  isCriticalAlert,
  isLoadSupplied,
  stationState,
} from "./telemetry/alerts";
export type NocReading = {
  ts: string;
  pv_kw: number | null;
  load_kw: number | null;
  grid_kw: number | null;
  soc: number | null;
  battery_v: number | null;
  battery_kw?: number | null;
  day_pv_kwh: number | null;
};
export type NocStation = {
  id: string;
  name: string;
  brand: string;
  seen: string | null;
  city: string;
  vital: boolean;
  reading: NocReading | null;
  alerts: { id: string; kind: string; detail: string | null; opened_at: string }[];
};
export const NOC_FRESH_MS = 15 * 60_000;
export function nocSummary(stations: NocStation[], now: number) {
  const day = new Date(now + 3 * 3600_000).toISOString().slice(0, 10);
  const rows = stations
    .map((s) => {
      const r = s.reading,
        stamp = r ? Date.parse(r.ts) : NaN;
      const measured =
        !!r &&
        hasTelemetryMeasurement(r.pv_kw, r.load_kw, r.grid_kw, r.soc, r.battery_v, r.day_pv_kwh);
      const fresh = measured && now >= stamp && now - stamp < NOC_FRESH_MS;
      const alerts = s.alerts.filter(
        (a) => !isCriticalAlert(a.kind) || !isLoadSupplied(r?.load_kw, r?.ts, now),
      );
      return {
        ...s,
        alerts,
        fresh,
        state: stationState(
          r,
          s.seen,
          alerts.some((a) => isCriticalAlert(a.kind)),
          now,
        ),
        critical: s.vital && fresh && alerts.some((a) => isCriticalAlert(a.kind)),
        pv: fresh && r?.pv_kw != null && Number.isFinite(r.pv_kw) ? Math.max(0, r.pv_kw) : null,
        load:
          fresh && r?.load_kw != null && Number.isFinite(r.load_kw) ? Math.max(0, r.load_kw) : null,
        daily:
          measured &&
          stamp <= now &&
          new Date(stamp + 3 * 3600_000).toISOString().slice(0, 10) === day &&
          r?.day_pv_kwh != null &&
          Number.isFinite(r.day_pv_kwh)
            ? Math.max(0, r.day_pv_kwh)
            : null,
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name, "ar", { numeric: true }));
  const sum = (values: (number | null)[]) =>
    values.some((v) => v != null) ? values.reduce<number>((total, v) => total + (v ?? 0), 0) : null;
  return {
    rows,
    pv: sum(rows.map((r) => r.pv)),
    load: sum(rows.map((r) => r.load)),
    daily: sum(rows.map((r) => r.daily)),
    fresh: rows.filter((r) => r.fresh).length,
    working: rows.filter((r) => r.state === "ok").length,
    critical: rows.filter((r) => r.critical),
  };
}

/** Stations the showcase rotates through: fresh readings classified as working. */
export function nocWorkingPages<T extends { fresh: boolean; state: string }>(rows: T[], size = 5) {
  const working = rows.filter((s) => s.fresh && s.state === "ok");
  const pages: T[][] = [];
  for (let i = 0; i < working.length; i += size) pages.push(working.slice(i, i + size));
  return pages;
}

/** Informational messages the station screen scrolls through in its ticker. */
export type NocTickerItem = {
  topic: string;
  text: string;
  icon: "wrench" | "package" | "sparkles" | "activity" | "lifebuoy";
};

export const NOC_AWARENESS: NocTickerItem[] = [
  {
    topic: "الحفاظ على المنظومات",
    icon: "wrench",
    text: "نظّف ألواح الطاقة كل أسبوعين بماء نقي بدون مواد كيميائية؛ الغبار وحده يخفض الإنتاج حتى 25%.",
  },
  {
    topic: "الحفاظ على المنظومات",
    icon: "wrench",
    text: "افحص أطراف البطاريات وتوصيلات الأسلاك شهرياً؛ الطرف المرتخي يرفع الحرارة ويقصّر عمر المنظومة.",
  },
  {
    topic: "الحفاظ على المنظومات",
    icon: "wrench",
    text: "أبقِ التهوية حول الإنفرتر والبطاريات مفتوحة، وأبعد عنها أي مادة قابلة للاشتعال.",
  },
  {
    topic: "الحفاظ على المنظومات",
    icon: "wrench",
    text: "قارن إنتاجك الشهري؛ انخفاض مفاجئ في يوم مشمس يعني عطلاً يحتاج فحصاً من فريق أكتس.",
  },
  {
    topic: "منتجات أكتس",
    icon: "package",
    text: "أنظمة أكتس الشمسية: ألواح عالية الكفاءة مع إنفرتر هجين يعمل بالشبكة والبطارية والمولد.",
  },
  {
    topic: "منتجات أكتس",
    icon: "package",
    text: "بطاريات أكتس الليثيوم تخزّن طاقة النهار وتغذي منشأتك لساعات بعد الغروب دون ضجيج.",
  },
  {
    topic: "منتجات أكتس",
    icon: "package",
    text: "حلول أكتس للمصانع والمستشفيات والمدارس والمنازل: تصميم على حملك الفعلي وتركيب متكامل.",
  },
  {
    topic: "مميزات أكتس",
    icon: "sparkles",
    text: "منظومات أكتس تنتقل تلقائياً إلى البطارية عند انقطاع الشبكة، فلا تنطفئ إضاءة ولا تتوقف معدة.",
  },
  {
    topic: "مميزات أكتس",
    icon: "sparkles",
    text: "توفير يصل إلى 70% من فاتورة الكهرباء، وعمر تشغيلي للألواح يتجاوز 25 عاماً.",
  },
  {
    topic: "مميزات أكتس",
    icon: "sparkles",
    text: "متابعة لحظية من هاتفك: إنتاج اليوم، حالة البطارية، وتنبيه فوري عند أي عطل.",
  },
  {
    topic: "متابعة المنظومات",
    icon: "activity",
    text: "شاشة المحطات تعرض حالة كل منشأة الآن؛ المحطة الصامتة تُعتبر متوقفة حتى يثبت اتصالها.",
  },
  {
    topic: "متابعة المنظومات",
    icon: "activity",
    text: "لا نعدّ المحطة عاملة إلا إذا وصلت قراءة حديثة فيها حمل أو إنتاج أو رقم بطارية.",
  },
  {
    topic: "متابعة المنظومات",
    icon: "activity",
    text: "أي منشأة حيوية تتوقف يظهر تنبيهها صوتياً ومرئياً في هذا الشريط فوراً.",
  },
  {
    topic: "خدمة ما بعد البيع",
    icon: "lifebuoy",
    text: "خدمة ما بعد البيع من أكتس: فريق صيانة يستجيب بسرعة، وقطع غيار أصلية مضمونة.",
  },
  {
    topic: "خدمة ما بعد البيع",
    icon: "lifebuoy",
    text: "كل منظومة أكتس عليها ضمان مكتوب وزيارة فحص دوري مجدولة.",
  },
  {
    topic: "خدمة ما بعد البيع",
    icon: "lifebuoy",
    text: "تحتاج تدخلاً؟ أرسل طلبك عبر واتساب أو الهاتف ويُسجَّل في قائمة الدعم حتى يُغلق.",
  },
];
