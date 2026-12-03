import "@testing-library/jest-dom";
import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useLocation } from "react-router";
import { describe, expect, it, vi } from "vitest";
import { renderWithProviders } from "../../test/renderWithProviders";
import { RecordList, type RecordListItem } from "./RecordList";

const ITEMS: RecordListItem[] = [
  {
    id: "u1",
    title: "Ana García",
    status: <span>Activo</span>,
    fields: [
      { label: "Email", value: "ana@example.com" },
      { label: "Teléfono", value: "600000001" },
    ],
  },
  {
    id: "u2",
    title: "Bruno Leal",
    fields: [{ label: "Email", value: "bruno@example.com" }],
  },
];

describe("RecordList", () => {
  it("renders every record with its fields as label/value pairs", () => {
    render(<RecordList items={ITEMS} label="Usuarios" />);

    expect(screen.getByText("Ana García")).toBeInTheDocument();
    expect(screen.getByText("ana@example.com")).toBeInTheDocument();
    expect(screen.getByText("600000001")).toBeInTheDocument();
    expect(screen.getByText("Bruno Leal")).toBeInTheDocument();
  });

  it("exposes the records as a named list", () => {
    render(<RecordList items={ITEMS} label="Usuarios" />);

    const list = screen.getByRole("list", { name: "Usuarios" });
    expect(within(list).getAllByRole("listitem")).toHaveLength(2);
  });

  it("keeps row actions reachable — the whole point of the stacked layout", () => {
    const onClick = vi.fn();
    render(
      <RecordList
        items={ITEMS}
        label="Usuarios"
       
        rowActions={{ label: (item) => `Más acciones para ${item.title}`, onClick, has: (item) => item.id === "u1" }}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Más acciones para Ana García" }));
    expect(onClick).toHaveBeenCalledWith(expect.anything(), ITEMS[0]);
    expect(screen.queryByRole("button", { name: "Más acciones para Bruno Leal" })).not.toBeInTheDocument();
  });

  it("shows a busy list of skeleton rows while loading", () => {
    render(<RecordList items={[]} isLoading loadingRows={3} label="Usuarios" />);

    const list = screen.getByRole("list", { name: "Usuarios", hidden: true });
    expect(list).toHaveAttribute("aria-busy", "true");
    expect(within(list).getAllByRole("listitem", { hidden: true })).toHaveLength(3);
  });

  it("wraps a long line instead of cutting it", () => {
    const long = "amparo.dominguez.llorens.cooperativa.energetica@telefonica.net";
    render(<RecordList items={[{ id: "a", title: "Amparo", lines: [long] }]} label="Usuarios" />);

    expect(screen.getByText(long)).toHaveStyle({ overflowWrap: "anywhere" });
    expect(screen.getByText(long)).not.toHaveStyle({ textOverflow: "ellipsis" });
  });

  it("omits the field list for a record that has no fields", () => {
    render(
      <RecordList
        items={[{ id: "x", title: "Sin datos", fields: [] }]}
        label="Usuarios"
       
      />,
    );

    expect(screen.getByText("Sin datos")).toBeInTheDocument();
  });

  it("renders each of a record's lines on its own row, after the badge", () => {
    render(
      <RecordList
        items={[
          {
            id: "u3",
            title: "Carla Mas",
            badge: <span>Sin invitar</span>,
            lines: ["Miembro · 12345678Z", "carla@example.com"],
            fields: [],
          },
        ]}
        label="Usuarios"
       
      />,
    );

    const item = screen.getByRole("listitem");
    expect(item).toHaveTextContent(/Sin invitar\s*Miembro · 12345678Z\s*carla@example\.com/);
    expect(screen.getByText("carla@example.com")).toBeInTheDocument();
  });

  it("renders a record's selection before its title, and none for a list without selection", () => {
    const { rerender } = render(
      <RecordList
        items={[
          { id: "a", title: "Ana García", selection: <input type="checkbox" aria-label="Seleccionar Ana García" />, fields: [] },
          { id: "b", title: "Bruno Leal", fields: [] },
        ]}
        label="Usuarios"
       
      />,
    );

    const [first, second] = screen.getAllByRole("listitem");
    expect(within(first).getByRole("checkbox", { name: "Seleccionar Ana García" })).toBeInTheDocument();
    expect(within(second).queryByRole("checkbox")).not.toBeInTheDocument();

    rerender(<RecordList items={ITEMS} label="Usuarios" />);
    expect(screen.queryByRole("checkbox")).not.toBeInTheDocument();
  });
});

/** Where the router is, so a test can tell whether a click navigated. */
const LocationProbe = () => <output aria-label="Ubicación">{useLocation().pathname}</output>;
const location = () => screen.getByRole("status", { name: "Ubicación" });

/** The text a user gets by selecting all of `element`. */
const selectedText = (element: HTMLElement) => {
  const selection = window.getSelection()!;
  selection.selectAllChildren(element);
  return selection.toString();
};

describe("UI-LST-002 only the title links to a record's detail", () => {
  const SUPPLIES: RecordListItem[] = [
    {
      id: "s1",
      title: "Casa de Ana",
      href: "/supplies/s1",
      lines: ["ES0021000000000001AB"],
      fields: [{ label: "Titular", value: "Ana García" }],
    },
    {
      id: "s2",
      title: "Local de Bruno",
      href: "/supplies/s2",
      lines: ["ES0021000000000002CD"],
      fields: [{ label: "Titular", value: "Bruno Leal" }],
    },
  ];
  const renderList = (items = SUPPLIES) =>
    renderWithProviders(
      <>
        <RecordList items={items} label="Suministros" chevron />
        <LocationProbe />
      </>,
      { route: "/supplies" },
    );

  it("UI-LST-002 navigates from the title link to the record's detail", async () => {
    const user = userEvent.setup();
    renderList();

    await user.click(screen.getByRole("link", { name: "Local de Bruno" }));

    expect(location()).toHaveTextContent("/supplies/s2");
  });

  it("UI-LST-002 does not navigate from a line or a field, whose text can be selected", async () => {
    const user = userEvent.setup();
    renderList();

    await user.click(screen.getByText("ES0021000000000001AB"));
    await user.click(screen.getByText("Ana García"));

    expect(location()).toHaveTextContent(/^\/supplies$/);
    expect(selectedText(screen.getByText("ES0021000000000001AB"))).toBe("ES0021000000000001AB");
    expect(selectedText(screen.getByText("Ana García"))).toBe("Ana García");
    expect(screen.getAllByRole("link")).toHaveLength(2);
  });

  it("UI-LST-002 links the title to the same record's row on the same page, without leaving it", async () => {
    const user = userEvent.setup();
    const HashProbe = () => <output aria-label="Ancla">{useLocation().hash}</output>;
    renderWithProviders(
      <>
        <RecordList
          items={SUPPLIES.map((item) => ({ ...item, href: `#supply-row-${item.id}`, anchorId: `supply-row-${item.id}` }))}
          label="Suministros"
        />
        <LocationProbe />
        <HashProbe />
      </>,
      { route: "/supplies" },
    );

    const link = screen.getByRole("link", { name: "Local de Bruno" });
    expect(link).toHaveAttribute("href", "/supplies#supply-row-s2");
    expect(link.closest("li")).toHaveAttribute("id", "supply-row-s2");

    await user.click(link);

    expect(location()).toHaveTextContent(/^\/supplies$/);
    expect(screen.getByRole("status", { name: "Ancla" })).toHaveTextContent("#supply-row-s2");
  });

  it("UI-LST-002 renders the title as plain text where no detail route exists", () => {
    renderList(SUPPLIES.map((item) => ({ ...item, href: undefined })));

    expect(screen.getByText("Casa de Ana")).toBeInTheDocument();
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });
});

describe("a record a link targets", () => {
  it("carries its anchorId, and takes focus from code only", () => {
    render(<RecordList items={[{ ...ITEMS[0], anchorId: "record-u1" }, ITEMS[1]]} label="Usuarios" />);

    const [ana, bruno] = within(screen.getByRole("list", { name: "Usuarios" })).getAllByRole("listitem");
    expect(ana).toHaveAttribute("id", "record-u1");
    expect(ana).toHaveAttribute("tabindex", "-1");
    expect(bruno).not.toHaveAttribute("id");
    expect(bruno).not.toHaveAttribute("tabindex");
  });
});
