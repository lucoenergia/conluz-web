import type { Meta, StoryObj } from "@storybook/react-vite";
import { BAR_LA_PLAZA_SUPPLY, PENDING_COEFFICIENTS } from "../../design-system/fixtures/coefficients";
import { ApplyCoefficientDateConfirmationModal } from "./ApplyCoefficientDateConfirmationModal";

const meta = {
  title: "Dialogs/ApplyCoefficientDateConfirmationModal",
  component: ApplyCoefficientDateConfirmationModal,
  args: {
    isOpen: true,
    coefficients: [PENDING_COEFFICIENTS[0]],
    isPending: false,
    errorMessages: null,
    onCancel: () => {},
    onConfirm: () => {},
  },
} satisfies Meta<typeof ApplyCoefficientDateConfirmationModal>;

export default meta;
type Story = StoryObj<typeof meta>;

export const SingleCoefficient: Story = { tags: ["design-sync"] };

export const Batch: Story = {
  tags: ["design-sync"],
  args: { coefficients: [PENDING_COEFFICIENTS[0], PENDING_COEFFICIENTS[1], PENDING_COEFFICIENTS[2]], hiddenCount: 1 },
};

export const FirstActivationClosesLeavingSupplies: Story = {
  tags: ["design-sync"],
  args: {
    leavingSupplies: {
      status: "ready",
      closures: [
        {
          supplyId: BAR_LA_PLAZA_SUPPLY.id,
          label: BAR_LA_PLAZA_SUPPLY.name ?? BAR_LA_PLAZA_SUPPLY.code,
          code: BAR_LA_PLAZA_SUPPLY.code,
          previousAgreementName: "Reparto inicial 2023",
          closedOn: "01/02/2024",
        },
      ],
    },
  },
};
