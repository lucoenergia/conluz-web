import type { Meta, StoryObj } from "@storybook/react-vite";
import { Box } from "@mui/material";
import {
  AUTUMN_EXTENSION_AGREEMENT,
  OUTGOING_COEFFICIENTS,
  PUBLISHED_2025_AGREEMENT,
} from "../../design-system/fixtures/sharingAgreements";
import type { InForceAgreementPower } from "../../pages/production/sharingAgreementComparison";
import { SharingAgreementOutgoingSupplies } from "./SharingAgreementOutgoingSupplies";

const powers = (entries: [string, InForceAgreementPower][]): ReadonlyMap<string, InForceAgreementPower> => new Map(entries);

const meta = {
  title: "Sharing agreements/SharingAgreementOutgoingSupplies",
  component: SharingAgreementOutgoingSupplies,
  decorators: [
    (Story) => (
      <Box sx={{ maxWidth: 880 }}>
        <Story />
      </Box>
    ),
  ],
  args: { outgoing: OUTGOING_COEFFICIENTS, isError: false, onRetry: () => {}, powerByAgreementId: powers([]) },
} satisfies Meta<typeof SharingAgreementOutgoingSupplies>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  tags: ["design-sync"],
  args: {
    powerByAgreementId: powers([
      [PUBLISHED_2025_AGREEMENT.id, { status: "success", nominalPowerKW: 40 }],
      [AUTUMN_EXTENSION_AGREEMENT.id, { status: "success", nominalPowerKW: 45.6 }],
    ]),
  },
};

/** The second agreement's power has not arrived yet. */
export const PowerLoading: Story = {
  tags: ["design-sync"],
  args: { powerByAgreementId: powers([[PUBLISHED_2025_AGREEMENT.id, { status: "success", nominalPowerKW: 40 }]]) },
};

export const PowerUnavailable: Story = {
  tags: ["design-sync"],
  args: { outgoing: OUTGOING_COEFFICIENTS.slice(0, 1), powerByAgreementId: powers([[PUBLISHED_2025_AGREEMENT.id, { status: "error" }]]) },
};

export const LoadError: Story = { tags: ["design-sync"], args: { outgoing: [], isError: true } };
