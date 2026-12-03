import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { BlockList } from "@/entrypoints/popup/components";

const mount = ({
  entries = ["MrBeast"],
  onChange = vi.fn(() => Promise.resolve()),
  ...rest
}: {
  caption?: string;
  disabled?: boolean;
  entries?: string[];
  onChange?: (entries: string[]) => Promise<void>;
} = {}) => {
  render(
    <ul>
      <BlockList
        entries={entries}
        label="Channels"
        placeholder="MrBeast"
        onChange={onChange}
        {...rest}
      />
    </ul>,
  );

  return onChange;
};

const field = () => screen.getByLabelText<HTMLInputElement>("Channels");

const add = async (text: string) => {
  fireEvent.change(field(), { target: { value: text } });
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name: "Add" }));
  });
};

describe("BlockList", () => {
  it("lists its entries, each with a way to remove it", () => {
    mount({ entries: ["MrBeast", "Linus Tech Tips"] });

    expect(
      screen.getByRole("button", { name: "Remove Linus Tech Tips" }),
    ).toBeDefined();
    expect(screen.getAllByRole("listitem")).toHaveLength(3);
  });

  it("adds what is typed and clears the field", async () => {
    const onChange = mount();

    await add("  Linus   Tech Tips ");

    expect(onChange).toHaveBeenCalledWith(["MrBeast", "Linus Tech Tips"]);
    expect(field().value).toBe("");
  });

  it("adds on enter", async () => {
    const onChange = mount();
    fireEvent.change(field(), { target: { value: "Veritasium" } });

    await act(async () => {
      fireEvent.submit(field().closest("form") as HTMLFormElement);
    });

    expect(onChange).toHaveBeenCalledWith(["MrBeast", "Veritasium"]);
  });

  it("does nothing with an empty field", async () => {
    const onChange = mount();

    await add("   ");

    expect(onChange).not.toHaveBeenCalled();
  });

  it("adds an entry already there only once and clears the field", async () => {
    const onChange = mount();

    await add("mrbeast");

    expect(onChange).not.toHaveBeenCalled();
    expect(field().value).toBe("");
  });

  it("removes an entry at once", async () => {
    const onChange = mount({ entries: ["MrBeast", "Veritasium"] });

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Remove MrBeast" }));
    });

    expect(onChange).toHaveBeenCalledWith(["Veritasium"]);
  });

  it("says when the lists are full and keeps what was typed", async () => {
    mount({ onChange: vi.fn(() => Promise.reject(new Error("quota"))) });

    await add("Veritasium");

    expect(screen.getByRole("alert").textContent).toBe(
      "The block lists are full",
    );
    expect(field().value).toBe("Veritasium");
    expect(field().getAttribute("aria-describedby")).toBe(
      screen.getByRole("alert").id,
    );
  });

  it("shows what it hid on this page", () => {
    mount({ caption: "2 hidden on this page" });

    expect(screen.getByText("2 hidden on this page")).toBeDefined();
  });

  it("locks while disabled", () => {
    mount({ disabled: true });

    expect(field().disabled).toBe(true);
    expect(
      (screen.getByRole("button", { name: "Add" }) as HTMLButtonElement)
        .disabled,
    ).toBe(true);
  });
});
