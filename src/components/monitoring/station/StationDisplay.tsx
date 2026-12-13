import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { Maximize, Minimize, Minus, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";

/** Presentation-only zoom; controls remain outside the scaled content. */
export function StationDisplay({ children }: { children: ReactNode }) {
  const [zoom, setZoom] = useState(100);
  const [full, setFull] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    const sync = () => setFull(document.fullscreenElement !== null);
    document.addEventListener("fullscreenchange", sync);
    return () => document.removeEventListener("fullscreenchange", sync);
  }, []);
  const change = (value: number) => setZoom(Math.min(125, Math.max(75, value)));
  const toggleFull = async () => {
    setError("");
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      setError("تعذر ملء الشاشة في هذا المتصفح؛ يمكنك استخدام F11.");
    }
  };
  return (
    <div className="station-display">
      <div
        className="station-display-content"
        data-testid="station-display-content"
        style={{ "--station-zoom": zoom / 100 } as CSSProperties}
      >
        {children}
      </div>
      <div
        role="group"
        aria-label="حجم عرض المحطة"
        dir="ltr"
        className="station-display-controls fixed bottom-4 left-4 z-[60] hidden items-center gap-2 rounded-xl border border-border bg-card p-2 text-foreground shadow-lg lg:flex"
      >
        <Button
          variant="ghost"
          size="icon"
          aria-label="تصغير العرض"
          disabled={zoom === 75}
          onClick={() => change(zoom - 5)}
        >
          <Minus className="h-4 w-4" />
        </Button>
        <input
          type="range"
          aria-label="تكبير وتصغير عرض المحطة"
          min={75}
          max={125}
          step={5}
          value={zoom}
          onChange={(e) => change(Number(e.target.value))}
          className="w-28 accent-primary"
        />
        <Button
          variant="ghost"
          size="icon"
          aria-label="تكبير العرض"
          disabled={zoom === 125}
          onClick={() => change(zoom + 5)}
        >
          <Plus className="h-4 w-4" />
        </Button>
        <Button
          variant="ghost"
          size="sm"
          aria-label="إعادة الحجم الافتراضي"
          onClick={() => change(100)}
          className="w-16 tabular-nums"
        >
          {zoom}%
        </Button>
        <Button
          variant="outline"
          size="icon"
          aria-label={full ? "الخروج من ملء الشاشة" : "ملء الشاشة"}
          onClick={() => void toggleFull()}
        >
          {full ? <Minimize className="h-4 w-4" /> : <Maximize className="h-4 w-4" />}
        </Button>
        {error && (
          <p role="status" dir="rtl" className="max-w-52 text-xs">
            {error}
          </p>
        )}
      </div>
    </div>
  );
}
