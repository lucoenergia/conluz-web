import type { Meta, StoryObj } from "@storybook/react-vite";
import {
  APPLIED_MURTA_COEFFICIENT,
  APPLIED_UNNAMED_COEFFICIENT,
  LATER_APPLIED_PLAZA_COEFFICIENT,
} from "../../design-system/fixtures/coefficients";
import { CorrectCoefficientDateConfirmationModal } from "./CorrectCoefficientDateConfirmationModal";

const meta = {
  title: "Dialogs/CorrectCoefficientDateConfirmationModal",
  component: CorrectCoefficientDateConfirmationModal,
  args: {
    isOpen: true,
    coefficients: [APPLIED_MURTA_COEFFICIENT],
    isPending: false,
    errorMessages: null,
    onCancel: () => {},
    onConfirm: () => {},
  },
} satisfies Meta<typeof CorrectCoefficientDateConfirmationModal>;

export default meta;
type Story = StoryObj<typeof meta>;

export const SingleCoefficient: Story = { tags: ["design-sync"] };

export const BatchWithDistinctDates: Story = {
  tags: ["design-sync"],
  args: { coefficients: [APPLIED_MURTA_COEFFICIENT, LATER_APPLIED_PLAZA_COEFFICIENT, APPLIED_UNNAMED_COEFFICIENT] },
};
