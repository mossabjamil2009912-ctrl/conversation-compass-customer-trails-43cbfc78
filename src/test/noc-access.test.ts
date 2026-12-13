import { beforeEach, expect, it, vi } from "vitest";
const state = vi.hoisted(() => ({ calls: 0 }));
vi.mock("@tanstack/react-start", () => ({
  createServerFn: () => ({ inputValidator: () => ({ handler: (fn: unknown) => fn }) }),
}));
vi.mock("@/lib/customer-link.server", () => ({
  validCustomerSettingsPassword: (pw: string) => pw === "verified-staff",
}));
vi.mock("@/lib/db.server", () => ({
  supabaseAdmin: {
    from: () => {
      state.calls++;
      throw new Error("DB reached");
    },
  },
}));
import { getNoc, saveNocMetadata } from "@/lib/noc.functions";
const invoke = (fn: unknown, data: object) =>
  (fn as (args: { data: object }) => Promise<unknown>)({ data });
beforeEach(() => {
  state.calls = 0;
});
it.each([getNoc, saveNocMetadata])(
  "rejects an unauthenticated caller before accessing any private station data",
  async (fn) => {
    await expect(invoke(fn, { pw: "invalid" })).rejects.toThrow("غير مصرح");
    expect(state.calls).toBe(0);
  },
);
it.each([getNoc, saveNocMetadata])("allows verified staff to reach the data layer", async (fn) => {
  await expect(invoke(fn, { pw: "verified-staff" })).rejects.toThrow("DB reached");
  expect(state.calls).toBe(1);
});
