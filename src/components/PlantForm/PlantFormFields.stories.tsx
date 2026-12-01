import type { Meta, StoryObj } from "@storybook/react-vite";
import { Box } from "@mui/material";
import { MUNICIPAL_SPORTS_PLANT } from "../../design-system/fixtures/plants";
import { MUNICIPAL_SCHOOL_SUPPLY, SPORTS_CENTRE_ROOF_SUPPLY } from "../../design-system/fixtures/supplies";
import { Stateful } from "../../design-system/storyHelpers";
import { EMPTY_PLANT_FIELD_VALUES, plantFieldValuesOf, selectedSupplyOf } from "./plantFields";
import { PlantFormFields } from "./PlantFormFields";

const SUPPLIES = [SPORTS_CENTRE_ROOF_SUPPLY, MUNICIPAL_SCHOOL_SUPPLY];

const meta = {
  title: "Forms/PlantFormFields",
  component: PlantFormFields,
  // The fields sit in a form overlay, stacked with its gap.
  decorators: [
    (Story) => (
      <Box component="form" sx={{ width: "100%", maxWidth: 560, display: "flex", flexDirection: "column", gap: 2 }}>
        <Story />
      </Box>
    ),
  ],
  args: { values: EMPTY_PLANT_FIELD_VALUES, onChange: () => {}, supplies: SUPPLIES, selectedSupply: null },
  // The values live in state, so every field takes input.
  render: (args) => (
    <Stateful initial={args.values}>
      {(values, setValues) => (
        <PlantFormFields
          {...args}
          values={values}
          onChange={(field, value) => setValues({ ...values, [field]: value })}
          selectedSupply={args.disableSupplySelector ? args.selectedSupply : selectedSupplyOf(args.supplies, values.supplyCode)}
        />
      )}
    </Stateful>
  ),
} satisfies Meta<typeof PlantFormFields>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Create: Story = { tags: ["design-sync"] };

/** Editing keeps the plant's supply: the selector is disabled. */
export const Edit: Story = {
  tags: ["design-sync"],
  args: { values: plantFieldValuesOf(MUNICIPAL_SPORTS_PLANT), selectedSupply: SPORTS_CENTRE_ROOF_SUPPLY, disableSupplySelector: true },
};

export const Refused: Story = {
  tags: ["design-sync"],
  args: {
    // One character short of a CIL.
    values: { ...plantFieldValuesOf(MUNICIPAL_SPORTS_PLANT), cil: SPORTS_CENTRE_ROOF_SUPPLY.code.slice(0, 21) },
    selectedSupply: SPORTS_CENTRE_ROOF_SUPPLY,
    disableSupplySelector: true,
    fieldErrors: { cil: "El CIL debe tener 25 letras o números." },
  },
};
