import type { Meta, StoryObj } from "@storybook/react-vite";
import { Box, Stack, Typography } from "@mui/material";
import type { CommunityResponse } from "../../api/models";
import {
  ALZIRA_COMMUNITY,
  SOL_DE_BENIMACLET_COMMUNITY,
  TORRENT_COMMUNITY,
  XATIVA_COMMUNITY,
} from "../../design-system/fixtures/communities";
import { CommunityStatusChip, type CommunityStatus } from "./CommunityStatusChip";

const meta = {
  title: "Data display/CommunityStatusChip",
  component: CommunityStatusChip,
} satisfies Meta<typeof CommunityStatusChip>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Activa: Story = { tags: ["design-sync"], args: { status: "Activa" } };

export const SinAdmin: Story = { tags: ["design-sync"], args: { status: "Sin admin" } };

export const SinUsuarios: Story = { tags: ["design-sync"], args: { status: "Sin usuarios" } };

export const Deshabilitada: Story = { tags: ["design-sync"], args: { status: "Deshabilitada" } };

const COMMUNITIES: readonly (readonly [CommunityResponse, CommunityStatus])[] = [
  [TORRENT_COMMUNITY, "Activa"],
  [SOL_DE_BENIMACLET_COMMUNITY, "Sin admin"],
  [ALZIRA_COMMUNITY, "Sin usuarios"],
  [XATIVA_COMMUNITY, "Deshabilitada"],
];

export const AllStatuses: Story = {
  tags: ["design-sync"],
  args: { status: "Activa" },
  render: () => (
    <Stack spacing={1.5}>
      {COMMUNITIES.map(([{ id, name }, status]) => (
        <Box key={id} sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 3, minWidth: 340 }}>
          <Typography variant="body2" sx={{ fontWeight: 600 }}>
            {name}
          </Typography>
          <CommunityStatusChip status={status} />
        </Box>
      ))}
    </Stack>
  ),
};
