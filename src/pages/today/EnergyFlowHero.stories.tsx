import type { Meta, StoryObj } from "@storybook/react-vite";
import { Box } from "@mui/material";
import { EnergyFlowHero } from "./EnergyFlowHero";

/**
 * The "Datos de hoy" hero, for checking its motion by eye (#433): no local backend answers with
 * a flowing AVAILABLE state. Change `powerKW` to see the easing, set it to 0 to see the drain, and
 * set `staleAt` or turn on the OS reduced-motion setting to freeze it.
 *
 * Not synced to Claude Design: no story here is tagged `design-sync`, so the sync generates no
 * adapter for this module. The hero is a page part, not a design-system component.
 */
const meta = {
  title: "Pages/Today/EnergyFlowHero",
  component: EnergyFlowHero,
  args: {
    mode: "flowing",
    powerKW: 2,
    plantPowerKW: 12.5,
    supplyLabel: "Casa",
    staleAt: undefined,
    animated: true,
  },
  argTypes: {
    mode: { control: "select", options: ["flowing", "idle", "waiting", "unavailable"] },
    powerKW: { control: { type: "range", min: 0, max: 20, step: 0.05 } },
    plantPowerKW: { control: { type: "number", min: 0, step: 0.1 } },
    staleAt: { control: "select", options: ["", "13:05"], mapping: { "": undefined } },
    animated: { control: "boolean" },
    supplyLabel: { control: "text" },
  },
  decorators: [
    (Story) => (
      <Box sx={{ maxWidth: 360 }}>
        <Story />
      </Box>
    ),
  ],
} satisfies Meta<typeof EnergyFlowHero>;

export default meta;
type Story = StoryObj<typeof meta>;

export const FlowingLow: Story = {
  name: "Flowing low",
  args: { powerKW: 0.3 },
};

export const FlowingHigh: Story = {
  name: "Flowing high",
  args: { powerKW: 8 },
};

/** Starts flowing at 2 kW: set `powerKW` to 0 to watch the dots fade and the conduit turn dashed. */
export const Drain: Story = {
  name: "Drain",
  args: { powerKW: 2 },
};

export const Stale: Story = {
  name: "Stale",
  args: { powerKW: 2, staleAt: "13:05" },
};

export const NotAnimated: Story = {
  name: "Not animated",
  args: { powerKW: 2, animated: false },
};
