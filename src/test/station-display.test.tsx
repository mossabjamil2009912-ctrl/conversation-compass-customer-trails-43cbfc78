import { afterEach, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { StationDisplay } from "@/components/monitoring/station/StationDisplay";

afterEach(cleanup);
it("allows slider zoom and restores the original size", () => {
  render(
    <StationDisplay>
      <p>قراءات المحطة</p>
    </StationDisplay>,
  );
  fireEvent.change(screen.getByRole("slider"), { target: { value: "125" } });
  expect(screen.getByRole("button", { name: "إعادة الحجم الافتراضي" })).toHaveTextContent("125%");
  expect(screen.getByRole("button", { name: "تكبير العرض" })).toBeDisabled();
  fireEvent.click(screen.getByRole("button", { name: "إعادة الحجم الافتراضي" }));
  expect(screen.getByRole("button", { name: "إعادة الحجم الافتراضي" })).toHaveTextContent("100%");
});
it("keeps zoom buttons within the supported range", () => {
  render(
    <StationDisplay>
      <p>قراءات المحطة</p>
    </StationDisplay>,
  );
  for (let i = 0; i < 12; i++) fireEvent.click(screen.getByRole("button", { name: "تصغير العرض" }));
  expect(screen.getByRole("button", { name: "إعادة الحجم الافتراضي" })).toHaveTextContent("75%");
  expect(screen.getByRole("button", { name: "تصغير العرض" })).toBeDisabled();
});
