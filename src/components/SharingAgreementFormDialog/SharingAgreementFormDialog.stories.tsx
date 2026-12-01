import type { Meta, StoryObj } from "@storybook/react-vite";
import { MUNICIPAL_SPORTS_PLANT } from "../../design-system/fixtures/plants";
import { SharingAgreementFormDialog } from "./SharingAgreementFormDialog";

const meta = {
  title: "Dialogs/SharingAgreementFormDialog",
  component: SharingAgreementFormDialog,
  args: { isOpen: true, mode: "create", onCancel: () => {}, onSubmit: () => {} },
} satisfies Meta<typeof SharingAgreementFormDialog>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Create: Story = {
  tags: ["design-sync"],
  args: { plantName: MUNICIPAL_SPORTS_PLANT.name, initialValues: { nominalPowerKW: MUNICIPAL_SPORTS_PLANT.nominalPowerKW } },
};

/** Editing an agreement that already has coefficients: changing the power warns what it changes. */
export const EditWithCoefficients: Story = {
  tags: ["design-sync"],
  args: {
    mode: "edit",
    initialValues: {
      name: "Reparto 2026",
      notes: "Acordado en la asamblea del 12 de diciembre de 2025.",
      nominalPowerKW: MUNICIPAL_SPORTS_PLANT.nominalPowerKW,
      distributorFileSentOn: "2026-01-08",
    },
    hasCoefficients: true,
  },
};
