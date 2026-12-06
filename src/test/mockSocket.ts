import { vi } from "vitest";

type Listener = (...args: never[]) => void;

/**
 * A stand-in for the socket.io client in `@/lib/socket`, which would otherwise connect to minusten.tv
 * as soon as it's imported. Use it with:
 *
 *   vi.mock("@/lib/socket", async () => (await import("@/test/mockSocket")).socketModule());
 *
 * `serverEmit(event, ...args)` delivers an event as if the server had sent it.
 */
export const createMockSocket = () => {
  const listeners = new Map<string, Set<Listener>>();
  return {
    connected: true,
    on: vi.fn((event: string, fn: Listener) => {
      if (!listeners.has(event)) listeners.set(event, new Set());
      listeners.get(event)!.add(fn);
    }),
    off: vi.fn((event: string, fn: Listener) => {
      listeners.get(event)?.delete(fn);
    }),
    emit: vi.fn(),
    io: { on: vi.fn() },
    serverEmit(event: string, ...args: unknown[]) {
      listeners.get(event)?.forEach((fn) => (fn as (...a: unknown[]) => void)(...args));
    },
    listenerCount: (event: string) => listeners.get(event)?.size ?? 0,
  };
};

export type MockSocket = ReturnType<typeof createMockSocket>;

export const socketModule = () => ({ socket: createMockSocket() });
