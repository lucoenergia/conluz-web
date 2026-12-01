import type { Meta, StoryObj } from "@storybook/react-vite";
import { Box } from "@mui/material";
import { Stateful } from "../../design-system/storyHelpers";
import { AddressField } from "./AddressField";

const LONG_ADDRESS =
  "Partida de la Rambleta, Polígono 12, Parcela 345, Camino del Molino Viejo s/n, junto a la depuradora municipal, 46470 Catarroja, Valencia";

const meta = {
  title: "Forms/AddressField",
  component: AddressField,
  decorators: [
    (Story) => (
      <Box component="form" onSubmit={(event) => event.preventDefault()} sx={{ width: "100%", maxWidth: 480 }}>
        <Story />
      </Box>
    ),
  ],
  args: { label: "Dirección", value: "", onValueChange: () => {}, required: true },
  // The value lives in state, so the field takes typing.
  render: (args) => <Stateful initial={args.value}>{(value, setValue) => <AddressField {...args} value={value} onValueChange={setValue} />}</Stateful>,
} satisfies Meta<typeof AddressField>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Empty: Story = { tags: ["design-sync"] };

export const LongAddress: Story = { tags: ["design-sync"], args: { value: LONG_ADDRESS } };

export const WithError: Story = {
  tags: ["design-sync"],
  args: {
    value: LONG_ADDRESS,
    required: undefined,
    error: true,
    helperText: "La dirección puede tener como máximo 250 caracteres. Ahora tiene 251.",
  },
};

export const ReadOnly: Story = {
  tags: ["design-sync"],
  args: { value: "Calle de la Paz 12, 46003 València", required: undefined, readOnly: true },
  render: (args) => <AddressField {...args} />,
};
