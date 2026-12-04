import { useMemo, useRef, useState, type FC } from "react";
import { useParams } from "react-router";
import {
  Avatar,
  Box,
  Button,
  Divider,
  ListItemIcon,
  ListItemText,
  MenuItem,
  Paper,
  Typography,
} from "@mui/material";
import AdminPanelSettingsIcon from "@mui/icons-material/AdminPanelSettings";
import PersonAddIcon from "@mui/icons-material/PersonAdd";
import BlockIcon from "@mui/icons-material/Block";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import SendIcon from "@mui/icons-material/Send";
import LinkOffIcon from "@mui/icons-material/LinkOff";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import { fontSizes } from "../../theme/tokens";
import { sxStyles } from "../../theme/sx";
import { RecordList, type RecordListItem } from "../../components/RecordList";
import { ListTable, RowActionsMenu } from "../../components/ListTable";
import { ResultStatus } from "../../components/ResultStatus";
import { BreadCrumb } from "../../components/Breadcrumb";
import { DetailHeader } from "../../components/DetailHeader";
import { CommunityScopeHeader } from "../../components/CommunityScopeHeader";
import { ResponsiveRecordList } from "../../components/ResponsiveRecordList";
import { ListPagination } from "../../components/ListPagination";
import { useListPage } from "../../components/ListPagination/useListPage";
import { EmptyState } from "../../components/EmptyState";
import { useGetCommunityById } from "../../api/communities/communities";
import { useGetCommunityAdmins } from "../../api/memberships/memberships";
import type { CommunityAdminResponse } from "../../api/models";
import { useCommunityActions } from "../../hooks/actions";
import { outcomeFromResource } from "../../hooks/permissions";
import { communityLabel } from "../../hooks/useActiveCommunityName";
import { useErrorDispatch } from "../../context/error.context";
import { adminRemovalRefusalMessage, invitationRefusalMessage } from "../../errors/membershipErrors";
import { ADMIN_OWNS_SUPPLIES_EXPLANATION } from "../../errors/membershipErrorMessages";
import { InvitationActionDialog } from "../members/InvitationActionDialog";
import { invitationActionsFor, membershipStatusOf, statusToggleFor } from "../members/membershipStatus";
import { MembershipStatusChip } from "../members/MembershipStatusChip";
import { InviteAdminDialog } from "./InviteAdminDialog";
import { compareBy, sortedCopy } from "../../utils/recordOrder";

/** By full name, then DNI/NIE/NIF (UI-LST-006). */
const byAdminOrder = compareBy<CommunityAdminResponse>((a) => [a.fullName, a.personalId], (a) => a.user.id);
import { Notice } from "../../components/Notice";
import { ConfirmationModal } from "../../components/Modals/ConfirmationModal";

type AdminInvitationWrite = "resend" | "revoke";

const INVITATION_ITEMS: { kind: AdminInvitationWrite; label: string }[] = [
  { kind: "resend", label: "Reenviar" },
  { kind: "revoke", label: "Revocar enlace" },
];

const initialOf = (admin: CommunityAdminResponse) => admin.fullName.charAt(0).toUpperCase() || "?";

/**
 * A community's admins, for the platform admin (#276): who they are, where
 * their membership and invitation stand, and the writes that move them. Read
 * from the community's admin endpoints only -- never the roster, which is the
 * community's own business -- and gated, entry, list and every action alike, on
 * the community's canManageAdmins.
 */
export const CommunityAdminsPage: FC = () => {
  const { communityId = "" } = useParams();
  const errorDispatch = useErrorDispatch();

  // The same query the route guard asked, so it is already in the cache.
  const { data: communityData } = useGetCommunityById(communityId);
  const communityName = communityData?.name;
  const community = communityLabel(communityName);
  const manageAdmins = outcomeFromResource(communityData?.capabilities, "canManageAdmins");

  const {
    data: admins = [],
    isLoading,
    error,
    refetch,
  } = useGetCommunityAdmins(communityId, { query: { enabled: manageAdmins.state === "allowed" } });
  const ordered = useMemo(() => sortedCopy(admins, byAdminOrder), [admins]);

  // Pages of 25 (UI-LST-005); a page change brings the list's top into view.
  const { page, setPage, pageCount, pageRows } = useListPage(ordered);
  const listRef = useRef<HTMLDivElement>(null);
  const changePage = (next: number) => {
    setPage(next);
    listRef.current?.scrollIntoView?.({ block: "start" });
  };

  const { forCommunity, forCommunityAdmin } = useCommunityActions();
  const { inviteAdmin } = forCommunity(communityData).actions;

  const [inviteDialogOpen, setInviteDialogOpen] = useState(false);
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  // The user id, not the row: a write invalidates the list, and the row's state
  // decides what its menu offers, so it is resolved afresh on every render.
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [statusDialogOpen, setStatusDialogOpen] = useState(false);
  const [invitationDialog, setInvitationDialog] = useState<AdminInvitationWrite | null>(null);
  const [removeDialogOpen, setRemoveDialogOpen] = useState(false);

  const selectedAdmin = selectedUserId ? (admins.find((admin) => admin.user.id === selectedUserId) ?? null) : null;
  const rowActionsOf = (admin: CommunityAdminResponse | null) =>
    forCommunityAdmin(communityData, admin ?? undefined).actions;
  const selectedActions = rowActionsOf(selectedAdmin);
  const selectedStatusToggle = statusToggleFor(selectedAdmin, selectedActions);
  const statusPending = selectedStatusToggle?.action.isPending ?? false;
  const selectedInvitationActions = invitationActionsFor(selectedAdmin, selectedActions);
  const selectedInvitationAction = invitationDialog ? selectedInvitationActions[invitationDialog] : undefined;
  // The backend refuses removing an admin who owns supplies in the community,
  // and says so in advance on the row (lucoenergia/conluz#663).
  const selectedOwnsSupplies = selectedAdmin?.ownsSupplies === true;
  const removePending = selectedActions.remove?.isPending ?? false;

  // No permitted action means no menu at all.
  const offersRowActions = (admin: CommunityAdminResponse) => {
    const actions = rowActionsOf(admin);
    return (
      !!actions.remove ||
      !!statusToggleFor(admin, actions) ||
      Object.values(invitationActionsFor(admin, actions)).some(Boolean)
    );
  };

  const handleMenuOpen = (event: React.MouseEvent<HTMLElement>, admin: CommunityAdminResponse) => {
    setAnchorEl(event.currentTarget);
    setSelectedUserId(admin.user.id);
  };
  const handleMenuClose = () => setAnchorEl(null);

  // The narrow list's item back to the admin it was built from.
  const adminOfItem = (item: RecordListItem) => admins.find((admin) => admin.user.id === item.id);

  const handleStatusConfirm = async () => {
    if (!selectedStatusToggle) return;
    const { action, isSuspending } = selectedStatusToggle;
    if (await action.run()) {
      setStatusDialogOpen(false);
    } else {
      errorDispatch(
        isSuspending
          ? "No se ha podido suspender al administrador. Inténtalo de nuevo."
          : "No se ha podido reactivar al administrador. Inténtalo de nuevo.",
      );
    }
  };

  const handleRemoveConfirm = async () => {
    const remove = selectedActions.remove;
    if (!remove) return;
    const result = await remove.run();
    setRemoveDialogOpen(false);
    if ("error" in result) errorDispatch(adminRemovalRefusalMessage(result.error));
  };

  const activeCount = admins.filter((admin) => membershipStatusOf(admin).status === "active").length;
  const pendingCount = admins.filter((admin) => membershipStatusOf(admin).status === "pending").length;

  return (
    <Box sx={sxStyles.pageRoot}>
      <BreadCrumb
        steps={[
          { label: "Inicio", href: "/" },
          { label: "Comunidades", href: "/communities" },
          { label: "Administradores", href: `/communities/${communityId}/admins` },
        ]}
      />

      <DetailHeader
        variant="list"
        icon={<AdminPanelSettingsIcon />}
        title={`Administradores de ${community}`}
        subtitle="Invita a quienes administran la comunidad y gestiona su acceso"
        keyFacts={[
          { label: "Total", value: admins.length },
          { label: "Activos", value: activeCount },
          { label: "Pendientes", value: pendingCount },
        ]}
      />

      {inviteAdmin && (
        <Box sx={[sxStyles.pageContainerFull, { boxSizing: "border-box" }]}>
          <Paper elevation={0} sx={sxStyles.softPanel}>
            <Box sx={{ display: "flex", justifyContent: "flex-end" }}>
              <Button
                variant="contained"
                startIcon={<PersonAddIcon />}
                onClick={() => setInviteDialogOpen(true)}
                sx={{ px: 3, py: 1.5 }}
              >
                Invitar administrador
              </Button>
            </Box>
          </Paper>
        </Box>
      )}

      <Box sx={[sxStyles.pageContainerFull, { boxSizing: "border-box" }]}>
        <ResponsiveRecordList
          // A failed read says so and offers the read again, never the empty state (UI-LST-004).
          error={error ? { message: "No se pudieron cargar los administradores.", onRetry: () => void refetch() } : undefined}
          ref={listRef}
          header={
            <ResultStatus
              isLoading={isLoading}
              count={admins.length}
              noun={{ one: "administrador", other: "administradores" }}
              emptyMessage="Esta comunidad no tiene administradores"
            />
          }
          empty={
            !isLoading && admins.length === 0 ? (
              <EmptyState icon={AdminPanelSettingsIcon} title="Esta comunidad no tiene administradores" />
            ) : undefined
          }
          wide={
            <ListTable
              rows={pageRows}
              getRowKey={(admin) => admin.user.id}
              isLoading={isLoading}
              rowActions={{
                label: (admin) => `Más acciones para ${admin.fullName}`,
                onClick: handleMenuOpen,
                has: offersRowActions,
              }}
              title={{
                header: "Administrador",
                text: (admin) => admin.fullName,
                leading: (admin) => (
                  <Avatar sx={{ width: 36, height: 36, bgcolor: "primary.main", fontSize: fontSizes.md }}>
                    {initialOf(admin)}
                  </Avatar>
                ),
                secondary: (admin) => (admin.contactEmail ? [admin.contactEmail] : []),
              }}
              columns={[
                {
                  key: "personalId",
                  header: "DNI/NIE",
                  render: (admin) => <Typography variant="body2">{admin.personalId}</Typography>,
                },
                {
                  key: "phone",
                  header: "Teléfono",
                  render: (admin) => <Typography variant="body2">{admin.phoneNumber ?? "—"}</Typography>,
                },
                {
                  key: "status",
                  header: "Estado",
                  render: (admin) => <MembershipStatusChip membership={admin} />,
                },
              ]}
            />
          }
          narrow={
            <RecordList
              label="Administradores de la comunidad"
              isLoading={isLoading}
              rowActions={{
                label: (item) => `Más acciones para ${item.title}`,
                onClick: (event, item) => {
                  const admin = adminOfItem(item);
                  if (admin) handleMenuOpen(event, admin);
                },
                has: (item) => {
                  const admin = adminOfItem(item);
                  return !!admin && offersRowActions(admin);
                },
              }}
              items={pageRows.map((admin) => {
                return {
                  id: admin.user.id,
                  avatar: (
                    <Avatar sx={{ width: 36, height: 36, bgcolor: "primary.main", fontSize: fontSizes.md }}>
                      {initialOf(admin)}
                    </Avatar>
                  ),
                  title: admin.fullName,
                  // Under the name, full width: a long sub-status on the title line
                  // squeezed the name to a letter per line (#331).
                  badge: <MembershipStatusChip membership={admin} />,
                  fields: [
                    { label: "DNI/NIE", value: admin.personalId },
                    ...(admin.contactEmail ? [{ label: "Email", value: admin.contactEmail }] : []),
                    ...(admin.phoneNumber ? [{ label: "Teléfono", value: admin.phoneNumber }] : []),
                  ],
                };
              })}
            />
          }
          footer={
            !isLoading && (
              <ListPagination
                page={page}
                pageCount={pageCount}
                total={admins.length}
                noun={{ one: "administrador", other: "administradores" }}
                onChange={changePage}
              />
            )
          }
        />
      </Box>

      <RowActionsMenu anchorEl={anchorEl} onClose={handleMenuClose}>
        {INVITATION_ITEMS.filter(({ kind }) => selectedInvitationActions[kind]).map(({ kind, label }) => (
          <MenuItem
            key={kind}
            onClick={() => {
              handleMenuClose();
              setInvitationDialog(kind);
            }}
          >
            <ListItemIcon>
              {kind === "resend" && <SendIcon fontSize="small" sx={{ color: "primary.main" }} />}
              {kind === "revoke" && <LinkOffIcon fontSize="small" sx={{ color: "primary.main" }} />}
            </ListItemIcon>
            <ListItemText>{label}</ListItemText>
          </MenuItem>
        ))}
        {selectedStatusToggle && (
          <MenuItem
            onClick={() => {
              handleMenuClose();
              setStatusDialogOpen(true);
            }}
          >
            <ListItemIcon>
              {selectedStatusToggle.isSuspending ? (
                <BlockIcon fontSize="small" sx={{ color: "error.main" }} />
              ) : (
                <CheckCircleIcon fontSize="small" sx={{ color: "success.main" }} />
              )}
            </ListItemIcon>
            <ListItemText sx={{ color: selectedStatusToggle.isSuspending ? "error.main" : "success.main" }}>
              {selectedStatusToggle.isSuspending ? "Suspender" : "Reactivar"}
            </ListItemText>
          </MenuItem>
        )}
        {selectedActions.remove && [
          <Divider key="divider" />,
          <MenuItem
            key="remove"
            disabled={selectedOwnsSupplies}
            onClick={() => {
              handleMenuClose();
              setRemoveDialogOpen(true);
            }}
          >
            <ListItemIcon>
              <DeleteOutlineIcon fontSize="small" sx={{ color: "error.main" }} />
            </ListItemIcon>
            <ListItemText
              primary="Eliminar"
              secondary={selectedOwnsSupplies ? ADMIN_OWNS_SUPPLIES_EXPLANATION : undefined}
              slotProps={{ primary: { sx: { color: "error.main" } }, secondary: { sx: { whiteSpace: "normal" } } }}
            />
          </MenuItem>,
        ]}
      </RowActionsMenu>

      {/* Mounted with the button that opens it, and on open, so each opening starts afresh. */}
      {inviteDialogOpen && inviteAdmin && (
        <InviteAdminDialog
          communityName={communityName}
          inviteAdmin={inviteAdmin}
          onClose={() => setInviteDialogOpen(false)}
        />
      )}

      {/* Mounted only while the row grants the write in its current state, so a
          refetch that changes the state closes it. */}
      {invitationDialog && selectedAdmin && selectedInvitationAction && (
        <InvitationActionDialog
          kind={invitationDialog}
          memberName={selectedAdmin.fullName}
          communityName={communityName}
          action={selectedInvitationAction}
          onClose={() => setInvitationDialog(null)}
          onRefused={(refusal) => errorDispatch(invitationRefusalMessage(refusal, invitationDialog, "admin"))}
        />
      )}

      {/* Suspend / reactivate confirmation, gated like the item that opens it. */}
      <ConfirmationModal
        isOpen={statusDialogOpen && !!selectedStatusToggle}
        onCancel={() => setStatusDialogOpen(false)}
        onConfirm={handleStatusConfirm}
        confirmLabel={selectedStatusToggle?.isSuspending ? "Suspender" : "Reactivar"}
        confirmColor={selectedStatusToggle?.isSuspending ? "error" : "primary"}
        confirmDisabled={statusPending}
        // Nothing closes it while its request runs (UI-OVL-002).
        inFlight={statusPending}
        title={`${selectedStatusToggle?.isSuspending ? "Suspender administrador en" : "Reactivar administrador en"} ${community}`}
        scopeHeader={<CommunityScopeHeader name={communityName} />}
      >
        <Typography variant="body2">
          {selectedStatusToggle?.isSuspending ? "¿Suspender a " : "¿Reactivar a "}
          <strong>{selectedAdmin?.fullName ?? "este administrador"}</strong> como administrador de {community}?
        </Typography>
        <Notice severity="info">
          {selectedStatusToggle?.isSuspending
            ? `Dejará de poder entrar en ${community}, tampoco como miembro. Los demás administradores recibirán un aviso. Puedes reactivarle cuando quieras. Si era el único administrador activo, la comunidad se queda sin administrador hasta que le reactives o invites a otro.`
            : `Volverá a tener acceso a ${community} como administrador.`}
        </Notice>
      </ConfirmationModal>

      {/* Remove confirmation, gated like the item that opens it (UI-ADM-008). */}
      <ConfirmationModal
        isOpen={removeDialogOpen && !!selectedAdmin && !!selectedActions.remove && !selectedOwnsSupplies}
        onCancel={() => setRemoveDialogOpen(false)}
        onConfirm={handleRemoveConfirm}
        confirmLabel="Eliminar"
        confirmDisabled={removePending}
        // Nothing closes it while its request runs (UI-OVL-002).
        inFlight={removePending}
        title={`Eliminar administrador de ${community}`}
        scopeHeader={<CommunityScopeHeader name={communityName} />}
      >
        <Typography variant="body2">
          ¿Eliminar a <strong>{selectedAdmin?.fullName ?? "este administrador"}</strong> como administrador de{" "}
          {community}?
        </Typography>
        <Typography variant="body2">
          {`Se borrará su membresía y su ficha en ${community}. Los demás administradores recibirán un aviso. Si era el único administrador activo, tendrás que invitar a otro.`}
        </Typography>
        <Typography variant="body2">No se puede deshacer. Para solo quitarle el acceso, suspéndele.</Typography>
      </ConfirmationModal>
    </Box>
  );
};
