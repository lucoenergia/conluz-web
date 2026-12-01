import type { Decorator, Meta, StoryObj } from "@storybook/react-vite";
import { Box } from "@mui/material";
import { colors, radii } from "../../theme/tokens";
import { SharingAgreementActionButton } from "./SharingAgreementActionButton";

const noop = () => {};

const onLight: Decorator = (Story) => (
  <Box sx={{ display: "flex", gap: 1.5, flexWrap: "wrap", alignItems: "flex-start" }}>
    <Story />
  </Box>
);

/** The brand-filled next-step banner the buttons also sit on. */
const onBrand: Decorator = (Story) => (
  <Box sx={{ bgcolor: colors.brand.main, borderRadius: radii.large, p: 3, display: "flex", gap: 1.5, flexWrap: "wrap", alignItems: "flex-start" }}>
    <Story />
  </Box>
);

const meta = {
  title: "Sharing agreements/SharingAgreementActionButton",
  component: SharingAgreementActionButton,
  args: { emphasis: "primary", action: { label: "Poner en vigor", onClick: noop } },
} satisfies Meta<typeof SharingAgreementActionButton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const OnLight: Story = {
  tags: ["design-sync"],
  decorators: [onLight],
  render: (args) => (
    <>
      <SharingAgreementActionButton {...args} />
      <SharingAgreementActionButton {...args} emphasis="secondary" action={{ label: "Descargar fichero", onClick: noop }} />
      <SharingAgreementActionButton {...args} emphasis="quiet" action={{ label: "Volver a borrador", onClick: noop }} />
    </>
  ),
};

export const BlockedOnLight: Story = {
  tags: ["design-sync"],
  decorators: [onLight],
  render: (args) => (
    <>
      <SharingAgreementActionButton
        {...args}
        emphasis="secondary"
        action={{ label: "Descargar fichero", onClick: noop, disabledReason: "La planta no tiene CAU configurado." }}
      />
      <SharingAgreementActionButton {...args} action={{ label: "Subir fichero de la distribuidora", onClick: noop }} />
    </>
  ),
};

export const OnBrand: Story = {
  tags: ["design-sync"],
  decorators: [onBrand],
  args: { surface: "onBrand" },
  render: (args) => (
    <>
      <SharingAgreementActionButton {...args} />
      <SharingAgreementActionButton {...args} emphasis="secondary" action={{ label: "Descargar fichero", onClick: noop }} />
      <SharingAgreementActionButton {...args} emphasis="quiet" action={{ label: "Volver a borrador", onClick: noop }} />
    </>
  ),
};

export const BlockedOnBrand: Story = {
  tags: ["design-sync"],
  decorators: [onBrand],
  args: { surface: "onBrand" },
  render: (args) => (
    <>
      <SharingAgreementActionButton {...args} action={{ label: "Editar a mano", onClick: noop }} />
      <SharingAgreementActionButton
        {...args}
        emphasis="secondary"
        action={{ label: "Generar el fichero", onClick: noop, disabledReason: "Los coeficientes no suman 100,0000 %." }}
      />
    </>
  ),
};
