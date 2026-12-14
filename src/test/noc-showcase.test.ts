import { describe, expect, it } from "vitest";
import { NOC_AWARENESS, nocWorkingPages } from "@/lib/noc";

describe("nocWorkingPages", () => {
  it("rotates only fresh working stations, five per page", () => {
    const rows = [
      ...Array.from({ length: 6 }, (_, i) => ({ id: `w${i}`, fresh: true, state: "ok" })),
      { id: "stopped", fresh: true, state: "offline" },
      { id: "stale", fresh: false, state: "ok" },
    ];
    const pages = nocWorkingPages(rows);
    expect(pages.map((p) => p.length)).toEqual([5, 1]);
    expect(pages.flat().map((s) => s.id)).not.toContain("stopped");
    expect(pages.flat().map((s) => s.id)).not.toContain("stale");
  });
});

describe("NOC_AWARENESS", () => {
  it("covers every topic the owner asked the ticker to explain", () => {
    const topics = new Set(NOC_AWARENESS.map((item) => item.topic));
    expect(topics).toEqual(
      new Set([
        "الحفاظ على المنظومات",
        "منتجات أكتس",
        "مميزات أكتس",
        "متابعة المنظومات",
        "خدمة ما بعد البيع",
      ]),
    );
  });

  it("gives every message a topic, an icon and readable text", () => {
    for (const item of NOC_AWARENESS) {
      expect(item.topic.length).toBeGreaterThan(0);
      expect(item.text.length).toBeGreaterThan(20);
      expect(item.icon).toBeTruthy();
    }
  });
});
