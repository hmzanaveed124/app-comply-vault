import { afterEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { ConfigProvider } from "antd";
import { GlobalSearch } from "~/components/global-search";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock("~/lib/feature-flags", () => ({ isRelease1DemoEnabled: () => false }));

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

it("opens a wider labelled dialog and asks a question without punctuation", async () => {
  const fetchMock = vi.fn(async (url: string) => ({
    ok: true,
    status: 200,
    json: async () => url === "/api/ask"
      ? { success: true, data: { answer: "No evidence found", citations: [] } }
      : { results: [] },
  }));
  vi.stubGlobal("fetch", fetchMock);
  render(<ConfigProvider theme={{ token: { motion: false } }}><GlobalSearch /></ConfigProvider>);
  fireEvent.click(screen.getByRole("button", { name: /Ask ComplyVault/ }));
  const dialog = screen.getByRole("dialog", { name: "Ask ComplyVault" });
  const expectedStyle = document.createElement("div").style;
  expectedStyle.width = "min(960px, calc(100vw - 32px))";
  expect(dialog.style.width).toBe(expectedStyle.width);
  const askButton = screen.getByRole("button", { name: "Ask" });
  expect(askButton.hasAttribute("disabled")).toBe(true);
  fireEvent.change(screen.getByRole("combobox"), { target: { value: "Summarise the fee discussions" } });
  fireEvent.click(askButton);
  await waitFor(() => expect(fetchMock).toHaveBeenCalledWith("/api/ask", expect.objectContaining({
    method: "POST",
    body: JSON.stringify({ question: "Summarise the fee discussions" }),
  })));
  await screen.findByText("No evidence found");
  fireEvent.click(screen.getByRole("button", { name: "Close" }));
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
});
