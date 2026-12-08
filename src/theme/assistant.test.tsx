import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { ConfigProvider } from "antd";
import { AssistantProvider } from "~/components/assistant/assistant-context";
import { AssistantPanel } from "~/components/assistant/assistant-panel";
import { AskAboutRecordButton, AskEntry } from "~/components/assistant/ask-entry";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock("~/lib/feature-flags", () => ({
  isRelease1DemoEnabled: () => false,
  isEmailIntelligenceEnabled: () => false,
}));

type FetchCall = { url: string; body: Record<string, unknown> | null };

function stubFetch(
  respond: (url: string) => { status: number; body: unknown },
): FetchCall[] {
  const calls: FetchCall[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init?: RequestInit) => {
      calls.push({
        url,
        body: typeof init?.body === "string" ? (JSON.parse(init.body) as Record<string, unknown>) : null,
      });
      const { status, body } = respond(url);
      return { ok: status >= 200 && status < 300, status, json: async () => body };
    }),
  );
  return calls;
}

const ANSWER = {
  success: true,
  data: {
    answer: "Fees were discussed in the March review.",
    citations: [
      {
        meetingId: "m1",
        clientName: "Client A",
        meetingType: "Annual review",
        meetingDate: "2026-03-04T00:00:00.000Z",
        snippet: "we went through the fee schedule",
        contentSha256: "abc123",
      },
    ],
    retrieval: { candidatesScanned: 12, candidatesUsed: 1, mode: "hybrid" },
    model: "test",
    latencyMs: 1400,
  },
};

const MEETING_CONTEXT = {
  kind: "meeting" as const,
  meetingId: "cmeeting0001",
  label: "Client A · Annual review · Mar 4, 2026",
};

function renderShell(scopeKey = "user-1:firm-1"): ReturnType<typeof render> {
  return render(
    <ConfigProvider theme={{ token: { motion: false } }}>
      <AssistantProvider scopeKey={scopeKey}>
        <AskEntry />
        <AskAboutRecordButton context={MEETING_CONTEXT} />
        <AssistantPanel />
      </AssistantProvider>
    </ConfigProvider>,
  );
}

function composer(): HTMLTextAreaElement {
  return screen.getByLabelText("Question") as HTMLTextAreaElement; // CAST: label targets the composer textarea
}

function askCalls(calls: FetchCall[]): FetchCall[] {
  return calls.filter((c) => c.url === "/api/ask");
}

beforeEach(() => {
  vi.stubGlobal("navigator", { ...navigator, platform: "MacIntel" });
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("Ask ComplyVault panel", () => {
  it("opens a titled panel and submits a question without a trailing '?' via the send button", async () => {
    const calls = stubFetch(() => ({ status: 200, body: ANSWER }));
    renderShell();

    fireEvent.click(screen.getByRole("button", { name: /Ask ComplyVault/ }));
    expect(await screen.findByRole("dialog", { name: "Ask ComplyVault" })).toBeTruthy();

    const send = screen.getByRole("button", { name: "Send question" });
    expect(send.hasAttribute("disabled")).toBe(true);

    fireEvent.change(composer(), { target: { value: "Summarise the fee discussions" } });
    expect(send.hasAttribute("disabled")).toBe(false);
    fireEvent.click(send);

    await waitFor(() => expect(askCalls(calls)).toHaveLength(1));
    expect(askCalls(calls)[0]?.body).toEqual({ question: "Summarise the fee discussions" });
    expect(await screen.findByText("Fees were discussed in the March review.")).toBeTruthy();
    expect(screen.getByText(/AI-generated answer/)).toBeTruthy();
    expect(screen.getByText(/of 12 scanned/)).toBeTruthy();
    expect(composer().value).toBe("");
  });

  it("submits on Enter but not on Shift+Enter", async () => {
    const calls = stubFetch(() => ({ status: 200, body: ANSWER }));
    renderShell();
    fireEvent.click(screen.getByRole("button", { name: /Ask ComplyVault/ }));
    await screen.findByRole("dialog", { name: "Ask ComplyVault" });

    fireEvent.change(composer(), { target: { value: "Who mentioned annuities" } });
    fireEvent.keyDown(composer(), { key: "Enter", shiftKey: true });
    expect(askCalls(calls)).toHaveLength(0);

    fireEvent.keyDown(composer(), { key: "Enter" });
    await waitFor(() => expect(askCalls(calls)).toHaveLength(1));
    expect(askCalls(calls)[0]?.body).toEqual({ question: "Who mentioned annuities" });
  });

  it("sends the record id as context, and drops it once the context is cleared", async () => {
    const calls = stubFetch(() => ({ status: 200, body: ANSWER }));
    renderShell();

    fireEvent.click(screen.getByRole("button", { name: "Ask about this meeting" }));
    await screen.findByRole("dialog", { name: "Ask ComplyVault" });
    expect(screen.getByText(MEETING_CONTEXT.label)).toBeTruthy();

    fireEvent.change(composer(), { target: { value: "Were fees discussed" } });
    fireEvent.keyDown(composer(), { key: "Enter" });
    await waitFor(() => expect(askCalls(calls)).toHaveLength(1));
    expect(askCalls(calls)[0]?.body).toEqual({
      question: "Were fees discussed",
      meetingId: MEETING_CONTEXT.meetingId,
    });
    await screen.findByText("Fees were discussed in the March review.");

    fireEvent.click(
      screen.getByRole("button", { name: "Remove record context and ask across the workspace" }),
    );
    expect(screen.getByText("Scope: all records in this workspace")).toBeTruthy();

    fireEvent.change(composer(), { target: { value: "Were fees discussed anywhere" } });
    fireEvent.keyDown(composer(), { key: "Enter" });
    await waitFor(() => expect(askCalls(calls)).toHaveLength(2));
    expect(askCalls(calls)[1]?.body).toEqual({ question: "Were fees discussed anywhere" });
  });

  it("keeps the conversation when closed and reopened, and the global entry clears record context", async () => {
    stubFetch(() => ({ status: 200, body: ANSWER }));
    renderShell();

    fireEvent.click(screen.getByRole("button", { name: "Ask about this meeting" }));
    await screen.findByRole("dialog", { name: "Ask ComplyVault" });
    fireEvent.change(composer(), { target: { value: "Were fees discussed" } });
    fireEvent.keyDown(composer(), { key: "Enter" });
    await screen.findByText("Fees were discussed in the March review.");

    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "Ask ComplyVault" })).toBeNull());

    fireEvent.click(screen.getByRole("button", { name: /Ask ComplyVault/ }));
    await screen.findByRole("dialog", { name: "Ask ComplyVault" });
    expect(screen.getByText("Fees were discussed in the March review.")).toBeTruthy();
    expect(screen.getByText("Scope: all records in this workspace")).toBeTruthy();
  });

  it("resets the conversation when the firm/session scope changes", async () => {
    stubFetch(() => ({ status: 200, body: ANSWER }));
    const view = renderShell("user-1:firm-1");
    fireEvent.click(screen.getByRole("button", { name: /Ask ComplyVault/ }));
    await screen.findByRole("dialog", { name: "Ask ComplyVault" });
    fireEvent.change(composer(), { target: { value: "Were fees discussed" } });
    fireEvent.keyDown(composer(), { key: "Enter" });
    await screen.findByText("Fees were discussed in the March review.");

    view.rerender(
      <ConfigProvider theme={{ token: { motion: false } }}>
        <AssistantProvider scopeKey="user-1:firm-2">
          <AskEntry />
          <AskAboutRecordButton context={MEETING_CONTEXT} />
          <AssistantPanel />
        </AssistantProvider>
      </ConfigProvider>,
    );
    await waitFor(() =>
      expect(screen.queryByText("Fees were discussed in the March review.")).toBeNull(),
    );
    expect(screen.getByText("Ask across your workspace")).toBeTruthy();
  });

  it("restores the question after a failure and answers on retry", async () => {
    let fail = true;
    const calls = stubFetch((url) => {
      if (url !== "/api/ask") return { status: 200, body: { results: [] } };
      return fail
        ? { status: 500, body: { success: false, message: "Provider unavailable" } }
        : { status: 200, body: ANSWER };
    });
    renderShell();
    fireEvent.click(screen.getByRole("button", { name: /Ask ComplyVault/ }));
    await screen.findByRole("dialog", { name: "Ask ComplyVault" });

    fireEvent.change(composer(), { target: { value: "Were fees discussed" } });
    fireEvent.keyDown(composer(), { key: "Enter" });
    const retry = await screen.findByRole("button", { name: "Retry" });
    expect(composer().value).toBe("Were fees discussed");
    expect(screen.queryByText(/AI-generated answer/)).toBeNull();

    fail = false;
    await act(async () => {
      fireEvent.click(retry);
    });
    expect(await screen.findByText("Fees were discussed in the March review.")).toBeTruthy();
    expect(askCalls(calls)).toHaveLength(2);
    expect(composer().value).toBe("");
  });

  it("toggles with the keyboard shortcut", async () => {
    stubFetch(() => ({ status: 200, body: ANSWER }));
    renderShell();
    fireEvent.keyDown(document, { key: "k", metaKey: true });
    expect(await screen.findByRole("dialog", { name: "Ask ComplyVault" })).toBeTruthy();
    expect(screen.getByText("⌘K")).toBeTruthy();
  });
});
