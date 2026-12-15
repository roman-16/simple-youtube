import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Switch } from "@/entrypoints/popup/components";

const checkbox = () => screen.getByRole<HTMLInputElement>("checkbox");

describe("Switch", () => {
  it("reflects the checked state", () => {
    render(<Switch label="Remove posts" checked onCheckedChange={vi.fn()} />);

    expect(checkbox().checked).toBe(true);
  });

  it("reports the next state when clicked", () => {
    const onCheckedChange = vi.fn();
    render(
      <Switch
        label="Remove posts"
        checked={false}
        onCheckedChange={onCheckedChange}
      />,
    );

    fireEvent.click(checkbox());

    expect(onCheckedChange).toHaveBeenCalledWith(true);
  });

  it("shows its label and takes its name from it", () => {
    render(<Switch label="Remove posts" checked onCheckedChange={vi.fn()} />);

    expect(screen.getByText("Remove posts")).toBeDefined();
    expect(screen.getByLabelText("Remove posts")).toBe(checkbox());
  });

  it("takes a name without showing one", () => {
    render(<Switch aria-label="Enabled" checked onCheckedChange={vi.fn()} />);

    expect(screen.getByLabelText("Enabled")).toBe(checkbox());
    expect(screen.queryByText("Enabled")).toBeNull();
  });

  it("shows a caption that describes it without naming it", () => {
    render(
      <Switch
        label="Remove posts"
        caption={{ text: "2 hidden on this page" }}
        checked
        onCheckedChange={vi.fn()}
      />,
    );

    expect(screen.getByLabelText("Remove posts")).toBe(checkbox());
    expect(
      document.getElementById(checkbox().getAttribute("aria-describedby") ?? "")
        ?.textContent,
    ).toBe("2 hidden on this page");
  });

  it("shows a caption in its tone, with its link", () => {
    const onCheckedChange = vi.fn();
    render(
      <Switch
        label="Remove posts"
        caption={{
          link: { href: "https://github.com/", label: "Report on GitHub" },
          text: "YouTube changed this part, so it stays visible.",
          tone: "warning",
        }}
        checked
        onCheckedChange={onCheckedChange}
      />,
    );
    const link = screen.getByRole("link", { name: "Report on GitHub" });

    expect(link.closest("small")?.className).toBe("tone-warning");
    expect(link.closest("small")?.textContent).toBe(
      "YouTube changed this part, so it stays visible. Report on GitHub",
    );
    expect(link.getAttribute("href")).toBe("https://github.com/");

    fireEvent.click(link);

    expect(onCheckedChange).not.toHaveBeenCalled();
    expect(checkbox().checked).toBe(true);
  });

  it("cannot be operated while disabled", () => {
    render(
      <Switch
        label="Remove posts"
        checked
        disabled
        onCheckedChange={vi.fn()}
      />,
    );

    expect(checkbox().disabled).toBe(true);
  });
});
