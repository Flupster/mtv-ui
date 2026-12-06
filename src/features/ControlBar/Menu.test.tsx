import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import Menu, { MenuItem } from "./Menu";
import { useControlBarStore } from "./controlBarStore";

const renderMenu = (onSelect = vi.fn()) => {
  render(
    <>
      <Menu icon={<span>icon</span>} label="Subtitles">
        <MenuItem active onSelect={vi.fn()}>
          off
        </MenuItem>
        <MenuItem onSelect={onSelect}>English</MenuItem>
      </Menu>
      <p>elsewhere</p>
    </>,
  );
  return { button: screen.getByRole("button", { name: "Subtitles" }), onSelect };
};

const isOpen = () => screen.getByRole("button", { name: "Subtitles" }).getAttribute("aria-expanded") === "true";

beforeEach(() => useControlBarStore.setState({ holds: 0 }));

describe("Menu", () => {
  it("starts closed, with its items unreachable", () => {
    renderMenu();
    expect(isOpen()).toBe(false);
    expect(screen.getByRole("menu", { hidden: true })).toHaveAttribute("inert");
  });

  it("opens and closes on click", async () => {
    const { button } = renderMenu();
    await userEvent.click(button);
    expect(isOpen()).toBe(true);
    expect(screen.getByRole("menu")).not.toHaveAttribute("inert");
    await userEvent.click(button);
    expect(isOpen()).toBe(false);
  });

  it("closes on Escape", async () => {
    const { button } = renderMenu();
    await userEvent.click(button);
    await userEvent.keyboard("{Escape}");
    expect(isOpen()).toBe(false);
  });

  it("closes when clicking anywhere else", async () => {
    const { button } = renderMenu();
    await userEvent.click(button);
    await userEvent.click(screen.getByText("elsewhere"));
    expect(isOpen()).toBe(false);
  });

  it("opens on mouse hover, and closes when the mouse leaves", () => {
    const { button } = renderMenu();
    const menu = button.parentElement!;
    fireEvent.pointerEnter(menu, { pointerType: "mouse" });
    expect(isOpen()).toBe(true);
    fireEvent.pointerLeave(menu, { pointerType: "mouse" });
    expect(isOpen()).toBe(false);
  });

  it("calls onSelect for the chosen item and marks the active one", async () => {
    const { button, onSelect } = renderMenu();
    await userEvent.click(button);
    await userEvent.click(screen.getByRole("menuitemradio", { name: /English/ }));
    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("menuitemradio", { name: /off/ })).toHaveAttribute("aria-checked", "true");
    expect(screen.getByRole("menuitemradio", { name: /English/ })).toHaveAttribute("aria-checked", "false");
  });

  it("keeps the control bar up while open", async () => {
    const { button } = renderMenu();
    await userEvent.click(button);
    expect(useControlBarStore.getState().holds).toBe(1);
    await userEvent.click(button);
    expect(useControlBarStore.getState().holds).toBe(0);
  });
});
