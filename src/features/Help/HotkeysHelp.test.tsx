import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import useAuthStore from "@/features/Auth/authStore";
import usePlayerStore from "@/features/Player/playerStore";
import { useHelpStore } from "./helpStore";
import HotkeysHelp from "./HotkeysHelp";
import { formatVersion } from "@/config/version";

const dialog = () => screen.queryByText("MTV");

beforeEach(() => {
  useHelpStore.setState({ open: false });
  useAuthStore.setState({ admin: false });
  usePlayerStore.setState({ showHelpButton: true });
});

describe("HotkeysHelp", () => {
  it("opens with ? and closes with Escape", async () => {
    render(<HotkeysHelp />);
    expect(dialog()).toBeNull();
    await userEvent.keyboard("?");
    expect(dialog()).toBeInTheDocument();
    await userEvent.keyboard("{Escape}");
    expect(dialog()).toBeNull();
  });

  it("shows the running version in its title", () => {
    useHelpStore.setState({ open: true });
    render(<HotkeysHelp />);
    expect(screen.getByText(formatVersion())).toBeInTheDocument();
  });

  it("closes with its close button", async () => {
    useHelpStore.setState({ open: true });
    render(<HotkeysHelp />);
    await userEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(dialog()).toBeNull();
  });

  it("lists the admin shortcuts only for admins", () => {
    useHelpStore.setState({ open: true });
    const { rerender } = render(<HotkeysHelp />);
    expect(screen.queryByText("Upload subtitles")).toBeNull();

    useAuthStore.setState({ admin: true });
    rerender(<HotkeysHelp />);
    expect(screen.getByText("Upload subtitles")).toBeInTheDocument();
  });

  it("switches the control bar's ? button off and on", async () => {
    useHelpStore.setState({ open: true });
    render(<HotkeysHelp />);
    const toggle = screen.getByRole("switch");
    expect(toggle).toHaveAttribute("aria-checked", "true");

    await userEvent.click(toggle);
    expect(usePlayerStore.getState().showHelpButton).toBe(false);
    expect(toggle).toHaveAttribute("aria-checked", "false");
  });
});
