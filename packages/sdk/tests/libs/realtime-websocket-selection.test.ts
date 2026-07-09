/**
 * @vitest-environment node
 */

import { afterEach, describe, expect, it } from "vitest";

import { resolveWebSocket, setWebSocketImpl } from "src/realtime";

import type { WebSocketConstructor } from "src/realtime";

describe("resolveWebSocket", () => {
  const originalWebSocket = globalThis.WebSocket;

  afterEach(() => {
    setWebSocketImpl(undefined);
    globalThis.WebSocket = originalWebSocket;
  });

  it("prefers an explicitly injected implementation", async () => {
    class InjectedWebSocket {}
    setWebSocketImpl(InjectedWebSocket as unknown as WebSocketConstructor);

    await expect(resolveWebSocket()).resolves.toBe(InjectedWebSocket);
  });

  it("uses globalThis.WebSocket when no implementation is injected", async () => {
    class GlobalWebSocket {}
    globalThis.WebSocket = GlobalWebSocket as unknown as typeof WebSocket;

    await expect(resolveWebSocket()).resolves.toBe(GlobalWebSocket);
  });

  it("lets an injected implementation win over globalThis.WebSocket", async () => {
    class GlobalWebSocket {}
    class InjectedWebSocket {}
    globalThis.WebSocket = GlobalWebSocket as unknown as typeof WebSocket;
    setWebSocketImpl(InjectedWebSocket as unknown as WebSocketConstructor);

    await expect(resolveWebSocket()).resolves.toBe(InjectedWebSocket);
  });

  it("falls back to the ws package when no global WebSocket exists", async () => {
    // Simulate an older Node runtime that predates the global WebSocket.
    delete (globalThis as { WebSocket?: unknown }).WebSocket;

    const ctor = await resolveWebSocket();
    const wsModule = await import("ws");

    expect(typeof ctor).toBe("function");
    expect(ctor).toBe(wsModule.default);
  });
});
