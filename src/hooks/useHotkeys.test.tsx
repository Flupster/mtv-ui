import { renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import useHotkeys, { isTypingTarget, shouldIgnoreHotkey } from "./useHotkeys";

const press = (key: string, init: KeyboardEventInit = {}, target: EventTarget = window) =>
  target.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, ...init }));

const input = (type: string) => Object.assign(document.createElement("input"), { type });

describe("isTypingTarget", () => {
  it.each(["text", "search", "email", "password", "number"])("is true for <input type=%s>", (type) => {
    expect(isTypingTarget(input(type))).toBe(true);
  });

  it.each(["range", "checkbox", "button", "file"])("is false for <input type=%s>", (type) => {
    expect(isTypingTarget(input(type))).toBe(false);
  });

  it("is true for textareas, selects and editable elements", () => {
    expect(isTypingTarget(document.createElement("textarea"))).toBe(true);
    expect(isTypingTarget(document.createElement("select"))).toBe(true);
    const div = document.createElement("div");
    div.contentEditable = "true";
    expect(isTypingTarget(div)).toBe(true);
  });

  it("is false for other elements and for no target", () => {
    expect(isTypingTarget(document.createElement("button"))).toBe(false);
    expect(isTypingTarget(null)).toBe(false);
    expect(isTypingTarget(window)).toBe(false);
  });
});

describe("shouldIgnoreHotkey", () => {
  it("ignores Ctrl and Cmd shortcuts but not Alt (zoom uses it)", () => {
    expect(shouldIgnoreHotkey(new KeyboardEvent("keydown", { key: "a", ctrlKey: true }))).toBe(true);
    expect(shouldIgnoreHotkey(new KeyboardEvent("keydown", { key: "a", metaKey: true }))).toBe(true);
    expect(shouldIgnoreHotkey(new KeyboardEvent("keydown", { key: "1", altKey: true }))).toBe(false);
  });
});

describe("useHotkeys", () => {
  it("calls the handler for its key, matching letters case-insensitively", () => {
    const onA = vi.fn();
    renderHook(() => useHotkeys({ a: onA }));
    press("a");
    press("A", { shiftKey: true });
    expect(onA).toHaveBeenCalledTimes(2);
  });

  it("matches named keys exactly", () => {
    const onEscape = vi.fn();
    renderHook(() => useHotkeys({ Escape: onEscape }));
    press("Escape");
    press("e");
    expect(onEscape).toHaveBeenCalledTimes(1);
  });

  it("stays out of the way while typing in a field", () => {
    const onA = vi.fn();
    renderHook(() => useHotkeys({ a: onA }));
    const field = document.body.appendChild(input("text"));
    press("a", {}, field);
    field.remove();
    expect(onA).not.toHaveBeenCalled();
  });

  it("does nothing while disabled, and works once enabled", () => {
    const onA = vi.fn();
    const { rerender } = renderHook(({ enabled }) => useHotkeys({ a: onA }, enabled), {
      initialProps: { enabled: false },
    });
    press("a");
    expect(onA).not.toHaveBeenCalled();
    rerender({ enabled: true });
    press("a");
    expect(onA).toHaveBeenCalledTimes(1);
  });

  it("stops listening when unmounted", () => {
    const onA = vi.fn();
    const { unmount } = renderHook(() => useHotkeys({ a: onA }));
    unmount();
    press("a");
    expect(onA).not.toHaveBeenCalled();
  });

  it("uses the latest handlers without re-subscribing", () => {
    const first = vi.fn();
    const second = vi.fn();
    const { rerender } = renderHook(({ fn }) => useHotkeys({ a: fn }), { initialProps: { fn: first } });
    rerender({ fn: second });
    press("a");
    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledTimes(1);
  });
});
