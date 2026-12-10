import type { Meta, StoryObj } from "@storybook/react-vite";
import { Box, Typography } from "@mui/material";
import { OpenedOnMount } from "../../design-system/storyHelpers";
import { InfoHint } from "./InfoHint";

const meta = {
  title: "Feedback/InfoHint",
  component: InfoHint,
  args: {
    field: "Aporte",
    text: "Lo que el punto suma a la producción no atribuida: Sin datos + Le faltó. El total de esta columna es la producción no atribuida.",
  },
} satisfies Meta<typeof InfoHint>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Closed, next to the label it explains, as in a table header. */
export const NextToALabel: Story = {
  tags: ["design-sync"],
  render: (args) => (
    <Box sx={{ display: "flex", alignItems: "center" }}>
      <Typography variant="body2" sx={{ fontWeight: 600 }}>
        Aporte = Sin datos + Le faltó
      </Typography>
      <InfoHint {...args} />
    </Box>
  ),
};

/** Open: the explanation in place, under its button. */
export const Open: Story = {
  tags: ["design-sync"],
  render: (args) => (
    <OpenedOnMount selector="button" sx={{ display: "flex", alignItems: "flex-start", minHeight: 160 }}>
      <Typography variant="body2" sx={{ fontWeight: 600 }}>
        Aporte = Sin datos + Le faltó
      </Typography>
      <InfoHint {...args} />
    </OpenedOnMount>
  ),
};

/** Next to a section heading. */
export const NextToAHeading: Story = {
  tags: ["design-sync"],
  args: {
    field: "Anomalías sin acuerdo",
    text: "Conluz asigna cada anomalía al acuerdo que Datadis muestra aplicado para ese punto cuando la anomalía empieza.",
  },
  render: (args) => (
    <Box sx={{ display: "flex", alignItems: "center" }}>
      <Typography variant="h6" component="h2" sx={{ fontWeight: 700 }}>
        Anomalías sin acuerdo
      </Typography>
      <InfoHint {...args} />
    </Box>
  ),
};
