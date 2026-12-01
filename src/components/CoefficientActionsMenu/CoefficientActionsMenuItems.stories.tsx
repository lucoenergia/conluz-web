import type { Meta, StoryObj } from "@storybook/react-vite";
import { Box, Button, IconButton } from "@mui/material";
import { TORRENT_HOME_SUPPLY } from "../../design-system/fixtures/supplies";
import { Icons } from "../../design-system/primitives";
import { Stateful } from "../../design-system/storyHelpers";
import { RowActionsMenu } from "../ListTable/RowActionsMenu";
import { CoefficientActionsMenuItems, type CoefficientActionsMenuItemsProps } from "./CoefficientActionsMenu";

/**
 * The items inside the menu they are rendered in, opened at its trigger: the
 * trigger's callback ref sets the anchor as it mounts, so the menu opens with it.
 */
const OpenMenu = ({ items, trigger }: Pick<CoefficientActionsMenuItemsProps, "items"> & { trigger: "kebab" | "batch" }) => (
  <Stateful<HTMLElement | null> initial={null}>
    {(anchor, setAnchor) => (
      // The batch menu is ~270px tall: keep its trigger near the top so it opens below the
      // button inside a 360px frame instead of being shifted up over it.
      <Box sx={{ display: "flex", justifyContent: "flex-end", alignItems: "flex-start", pr: 4, pt: trigger === "batch" ? 1 : 6, minHeight: 300 }}>
        {trigger === "kebab" ? (
          <IconButton ref={setAnchor} aria-label={`Acciones para ${TORRENT_HOME_SUPPLY.name}`} onClick={(event) => setAnchor(event.currentTarget)}>
            <Icons.MoreVert />
          </IconButton>
        ) : (
          <Button ref={setAnchor} variant="contained" onClick={(event) => setAnchor(event.currentTarget)}>
            Acciones
          </Button>
        )}
        <RowActionsMenu anchorEl={anchor} onClose={() => setAnchor(null)}>
          <CoefficientActionsMenuItems items={items} onSelectAction={() => setAnchor(null)} />
        </RowActionsMenu>
      </Box>
    )}
  </Stateful>
);

const meta = {
  title: "Supplies and plants/CoefficientActionsMenuItems",
  component: CoefficientActionsMenuItems,
  args: { items: [], onSelectAction: () => {} },
  render: (args) => <OpenMenu items={args.items} trigger="kebab" />,
} satisfies Meta<typeof CoefficientActionsMenuItems>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Row menu of an applied, in-force coefficient: date group, divider, lifecycle group. */
export const AppliedRow: Story = {
  tags: ["design-sync"],
  args: { items: [{ action: "correct" }, { action: "deactivate" }, { action: "close" }] },
};

/** A pending row offers only "Registrar fecha": a single group, no divider. */
export const PendingRow: Story = { tags: ["design-sync"], args: { items: [{ action: "apply" }] } };

/** A closed coefficient can be reopened. */
export const ClosedRow: Story = { tags: ["design-sync"], args: { items: [{ action: "correct" }, { action: "reopen" }] } };

/** Batch bar menu: items only partly applicable across the selection stay reachable, with their reason. */
export const BatchWithPartialAvailability: Story = {
  tags: ["design-sync"],
  args: {
    items: [
      { action: "apply", disabledReason: "Solo aplicable a 2 de 5 seleccionados" },
      { action: "correct" },
      { action: "deactivate" },
      { action: "close", disabledReason: "Solo aplicable a 3 de 5 seleccionados" },
    ],
  },
  render: (args) => <OpenMenu items={args.items} trigger="batch" />,
};
