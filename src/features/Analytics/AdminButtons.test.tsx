import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { socket as realSocket } from "@/lib/socket";
import type { MockSocket } from "@/test/mockSocket";
import useAuthStore from "@/features/Auth/authStore";
import AdminButtons from "./AdminButtons";

vi.mock("@/lib/socket", async () => (await import("@/test/mockSocket")).socketModule());

const socket = realSocket as unknown as MockSocket;
const user = { name: "Floppy", email: "", picture: "", sub: "1", iat: 0, exp: 0, jti: "" };
const button = (name: RegExp) => screen.getByRole("button", { name });

beforeEach(() => {
  socket.emit.mockClear();
  useAuthStore.setState({ user, admin: true });
});

describe("AdminButtons", () => {
  it("shows nothing when not signed in", () => {
    useAuthStore.setState({ user: null });
    const { container } = render(<AdminButtons />);
    expect(container).toBeEmptyDOMElement();
  });

  it("syncs clients on a single click", () => {
    render(<AdminButtons />);
    fireEvent.click(button(/sync clients/i));
    expect(socket.emit).toHaveBeenCalledWith("sync-clients");
  });

  it.each([
    [/stop stream/i, "stop-stream"],
    [/reload clients/i, "reload"],
  ])("asks for a second click before %s", (name, event) => {
    render(<AdminButtons />);
    fireEvent.click(button(name));
    expect(socket.emit).not.toHaveBeenCalled();
    expect(button(/click again to confirm/i)).toBeInTheDocument();

    fireEvent.click(button(/click again to confirm/i));
    expect(socket.emit).toHaveBeenCalledWith(event);
    expect(screen.queryByRole("button", { name: /click again/i })).toBeNull();
  });

  it("restarts the stream from now", () => {
    vi.useFakeTimers({ now: 1_000_000 });
    render(<AdminButtons />);
    fireEvent.click(button(/restart from 0s/i));
    fireEvent.click(button(/click again to confirm/i));
    expect(socket.emit).toHaveBeenCalledWith("update-start-time", 1_000_000);
  });

  it("disarms if the second click doesn't come within 3 s", () => {
    vi.useFakeTimers();
    render(<AdminButtons />);
    fireEvent.click(button(/stop stream/i));
    act(() => vi.advanceTimersByTime(3000));
    expect(button(/stop stream/i)).toBeInTheDocument();

    fireEvent.click(button(/stop stream/i));
    expect(socket.emit).not.toHaveBeenCalled();
  });
});
