import type { Meta, StoryObj } from "@storybook/react-vite";
import { Box } from "@mui/material";
import { DRAFT_ROWS, PUBLISHED_APPLYING_ROWS, SUPERSEDED_ROWS } from "../../design-system/fixtures/sharingAgreements";
import { SharingAgreementCoefficientCard } from "./SharingAgreementCoefficientCard";

const NOMINAL_KW = 45.6;
const noop = () => {};

const meta = {
  title: "Sharing agreements/SharingAgreementCoefficientCard",
  component: SharingAgreementCoefficientCard,
  // The card is the phone layout of the coefficient set; the app swaps to it below `sm`.
  decorators: [
    (Story) => (
      <Box sx={{ maxWidth: 390 }}>
        <Story />
      </Box>
    ),
  ],
  args: { coefficient: PUBLISHED_APPLYING_ROWS[0], nominalPowerKW: NOMINAL_KW },
} satisfies Meta<typeof SharingAgreementCoefficientCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const PublishedApplying: Story = {
  tags: ["design-sync"],
  render: (args) => (
    <>
      {PUBLISHED_APPLYING_ROWS.map((row, i) => (
        <SharingAgreementCoefficientCard
          {...args}
          key={row.coefficientId}
          coefficient={row}
          showSelectionColumn
          selected={i === 2}
          onToggleSelected={noop}
          showActionsColumn
          showHistoryAction
          onOpenActionsMenu={noop}
        />
      ))}
    </>
  ),
};

export const DraftComparedWithInForce: Story = {
  tags: ["design-sync"],
  render: (args) => (
    <>
      {DRAFT_ROWS.map(({ row, comparison }) => (
        <SharingAgreementCoefficientCard
          {...args}
          key={row.coefficientId}
          coefficient={row}
          isDraft
          showStateColumns={false}
          comparison={comparison}
          showActionsColumn
          showHistoryAction
          onOpenActionsMenu={noop}
        />
      ))}
    </>
  ),
};

const EDIT_INPUTS = ["25,0000", "20", "17,5", ""];
const EDIT_VALUES = [0.25, 0.2, 0.175, undefined];

export const DraftEditing: Story = {
  tags: ["design-sync"],
  render: (args) => (
    <>
      {DRAFT_ROWS.map(({ row, comparison }, i) => (
        <SharingAgreementCoefficientCard
          {...args}
          key={row.coefficientId}
          coefficient={row}
          isDraft
          isEditing
          inputUnit="percentage"
          coefficientInput={EDIT_INPUTS[i]}
          editedValue={EDIT_VALUES[i]}
          onCoefficientChange={noop}
          onRemove={noop}
          onRevert={i === 2 ? noop : undefined}
          showStateColumns={false}
          comparison={comparison}
        />
      ))}
    </>
  ),
};

export const SupersededClosed: Story = {
  tags: ["design-sync"],
  args: { nominalPowerKW: 40 },
  render: (args) => (
    <>
      {SUPERSEDED_ROWS.map((row) => (
        <SharingAgreementCoefficientCard {...args} key={row.coefficientId} coefficient={row} showActionsColumn showHistoryAction onOpenActionsMenu={noop} />
      ))}
    </>
  ),
};
