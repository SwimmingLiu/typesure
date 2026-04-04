import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";

import App from "../App";

vi.mock("../lib/bootstrap", () => ({
  initializeDesktopBootstrap: vi.fn().mockResolvedValue(undefined)
}));

describe("desktop app shell", () => {
  beforeEach(() => {
    window.history.replaceState({}, "", "/");
  });

  it("defaults to the bootstrap surface when no window query is present", async () => {
    render(<App />);

    expect(await screen.findByText("TypeSure Desktop")).toBeTruthy();
  });
});
