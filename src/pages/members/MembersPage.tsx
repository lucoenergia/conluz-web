import { useMemo, useRef, useState, type FC } from "react";
import { useNavigate } from "react-router";
import { useTheme } from "@mui/material/styles";
import {
  Box,
  Typography,
  Paper,
  Button,
  Avatar,
  MenuItem,
  Select,
  FormControl,
  InputLabel,
  FormHelperText,
  ListItemIcon,
  ListItemText,
  Divider,
  Checkbox,
  FormControlLabel,
  Snackbar,
} from "@mui/material";
import PeopleIcon from "@mui/icons-material/People";
import PersonAddIcon from "@mui/icons-material/PersonAdd";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import CloudUploadIcon from "@mui/icons-material/CloudUpload";
import SearchOffIcon from "@mui/icons-material/SearchOff";
import ElectricBoltIcon from "@mui/icons-material/ElectricBolt";
import ManageAccountsIcon from "@mui/icons-material/ManageAccounts";
import EditIcon from "@mui/icons-material/Edit";
import BlockIcon from "@mui/icons-material/Block";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import MailOutlineIcon from "@mui/icons-material/MailOutline";
import SendIcon from "@mui/icons-material/Send";
import LinkOffIcon from "@mui/icons-material/LinkOff";
import SavingsRoundedIcon from "@mui/icons-material/SavingsRounded";
import { fontSizes } from "../../theme/tokens";
import { sxStyles } from "../../theme/sx";
import { RecordList, type RecordListItem } from "../../components/RecordList";
import { ListTable, RowActionsMenu } from "../../components/ListTable";
import { EmptyState } from "../../components/EmptyState";
import { ResponsiveRecordList } from "../../components/ResponsiveRecordList";
import { useListLayout } from "../../components/ResponsiveRecordList/useListLayout";
import { BreadCrumb } from "../../components/Breadcrumb";
import { DetailHeader } from "../../components/DetailHeader";
import { useActiveCommunity } from "../../context/community.context";
import { useGetMemberships } from "../../api/memberships/memberships";
import { type MembershipResponse, MembershipResponseRole, UpdateMembershipRoleBodyRole } from "../../api/models";
import { useActiveCommunityResource } from "../../hooks/useActiveCommunityResource";
import { useMembershipActions } from "../../hooks/actions";
import { Can, outcomeFromResource } from "../../hooks/permissions";
import { useErrorDispatch } from "../../context/error.context";
import { CommunityScopeHeader } from "../../components/CommunityScopeHeader";
import { communityLabel, useActiveCommunityName } from "../../hooks/useActiveCommunityName";
import {
  invitationRefusalMessage,
  removalRefusalMessage,
  roleChangeRefusalMessage,
} from "../../errors/membershipErrors";
import { LAST_ACTIVE_ADMIN_EXPLANATION, OWNS_SUPPLIES_EXPLANATION } from "../../errors/membershipErrorMessages";
import { MemberRecordDialog } from "./MemberRecordDialog";
import { MembershipInvestmentEditor } from "./MembershipInvestmentEditor";
import { ActionStatus } from "../../components/ActionStatus";
import { ImportMembersDialog } from "./ImportMembersDialog";
import { RegisterMemberDialog } from "./RegisterMemberDialog";
import { SendInvitationsDialog, type InvitationRecipient } from "./SendInvitationsDialog";
import { InvitationActionDialog, type InvitationWriteKind } from "./InvitationActionDialog";
import {
  invitationActionsFor,
  invitationSelectionEmptyReason,
  isSelectableForInvitation,
  lacksContactEmailToInvite,
  isAccessClosed,
  membershipStatusOf,
  sendsAsResend,
  statusToggleFor,
  suspensionInvitationOf,
  type InvitationActions,
  type SuspensionInvitation,
} from "./membershipStatus";
import { MembershipStatusChip } from "./MembershipStatusChip";
import {
  filterMemberships,
  membersCount,
  NO_MEMBER_FILTERS,
  type MemberFilters,
} from "./memberFilters";
import { MembersFilters } from "./MembersFilters";
import { ListPagination } from "../../components/ListPagination";
import { useListPage } from "../../components/ListPagination/useListPage";
import { Notice } from "../../components/Notice";
import { AppModal } from "../../components/Modals/AppModal";
import { ConfirmationModal } from "../../components/Modals/ConfirmationModal";
import { ConfirmationActions } from "../../components/Modals/ConfirmationActions";
import { useRowSelection } from "../../hooks/useRowSelection";
import { pluralize } from "../../utils/pluralize";
import { compareBy, sortedCopy } from "../../utils/recordOrder";

const ROLE_LABELS: Record<string, string> = {
  [MembershipResponseRole.COMMUNITY_MEMBER]: "Miembro",
  [MembershipResponseRole.COMMUNITY_ADMIN]: "Administrador",
};

/**
 * Whether the backend would refuse demoting or removing this membership as the
 * community's last active admin (lucoenergia/conluz#449). That is the row's
 * state, apart from the capabilities, which only say the caller may ask. An
 * older backend leaves the field out, which counts as false.
 */
const isLastActiveAdmin = (membership: MembershipResponse | null | undefined) =>
  membership?.lastActiveAdmin === true;

/**
 * Why the backend would refuse removing this membership, or null when it would
 * not: the last-active-admin reason first (UI-MBR-026), then the supply owner's
 * (UI-MBR-048). Both are the row's state, reported apart from canDelete
 * (lucoenergia/conluz#663); a field an older backend leaves out counts as false.
 */
const removalBlockReason = (membership: MembershipResponse | null | undefined): string | null => {
  if (isLastActiveAdmin(membership)) return LAST_ACTIVE_ADMIN_EXPLANATION;
  if (membership?.ownsSupplies === true) return OWNS_SUPPLIES_EXPLANATION;
  return null;
};

/** What removing a member does, that it cannot be undone and the alternative (UI-MBR-047). */
const removalConsequences = (community: string): string[] => [
  `Se borrará su ficha de miembro en ${community}: datos de contacto, número de miembro e inversión registrada.`,
  "Si no pertenece a ninguna otra comunidad, también se eliminará su cuenta de Conluz.",
  "No se puede deshacer. Para volver a darle de alta tendrás que registrarle e invitarle de nuevo.",
  "Si solo quieres quitarle el acceso, suspéndele: se conservan todos sus datos y puedes reactivarle cuando quieras.",
];

/** Suspending revokes an active link (MEM-043): a pending member's, or one inviting a member back (#483). */
const LINK_REVOKED: Record<SuspensionInvitation["kind"], string> = {
  pending: "Se anulará su enlace de invitación. Si le reactivas, tendrás que reenviársela.",
  accessClosed: "Se anulará su enlace para volver a entrar. Si le reactivas, tendrás que invitarle a volver.",
};

/** Reactivating issues no link (MEM-043), so the member still has to be sent one. */
const INVITE_AFTER_REACTIVATION: Record<SuspensionInvitation["kind"], string> = {
  pending: "Después, reenvíale la invitación.",
  accessClosed: "Después, invítale a volver para que pueda entrar en Conluz.",
};

/**
 * What suspending or reactivating a member does (UI-MBR-049): what stops, what
 * continues and that it is reversible, plus the sentences only the row's own
 * state makes true -- its supplies, and the invitation of a pending member or
 * of one without access to the platform.
 */
const statusConsequences = (
  membership: MembershipResponse | null | undefined,
  isSuspending: boolean,
  community: string,
): string[] => {
  const invitation = membership ? suspensionInvitationOf(membership) : null;
  if (!isSuspending) {
    return [
      `Volverá a tener acceso a ${community} con todos sus datos.`,
      ...(invitation ? [INVITE_AFTER_REACTIVATION[invitation.kind]] : []),
    ];
  }
  return [
    `Dejará de poder entrar en ${community}: no verá sus puntos, sus consumos ni los datos de la comunidad.`,
    "Sus puntos de suministro siguen en la comunidad y en los repartos, y sus datos se siguen recogiendo.",
    "No se borra nada y puedes reactivarle cuando quieras. Sus otras comunidades no se ven afectadas.",
    ...(membership?.ownsSupplies === true
      ? ["Si deja la comunidad, da de baja también sus puntos con la fecha de salida o cámbialos de titular."]
      : []),
    ...(invitation?.activeLink ? [LINK_REVOKED[invitation.kind]] : []),
  ];
};

/** The most people one send or resend may select: the backend's limit (lucoenergia/conluz#527). */
const MAX_INVITATION_SELECTION = 50;

/** By full name, then DNI/NIE/NIF (UI-LST-006). */
const byMemberOrder = compareBy<MembershipResponse>((m) => [m.fullName, m.personalId], (m) => m.id);

const INVITATION_ITEMS: { kind: InvitationWriteKind; key: keyof InvitationActions; label: string }[] = [
  { kind: "invite", key: "invite", label: "Invitar" },
  { kind: "resend", key: "resend", label: "Reenviar" },
  { kind: "revoke", key: "revoke", label: "Revocar enlace" },
];

/** A member who closed their own access is invited back, not invited to join (#483, MEM-009). */
const invitationItemLabel = (membership: MembershipResponse | null, kind: InvitationWriteKind, label: string) =>
  kind === "invite" && membership && isAccessClosed(membership) ? "Invitar a volver" : label;

/**
 * Where an access-closed row's invitation stands (UI-MBR-051): its status says
 * it cannot log in, so only a link that can still be used is worth telling.
 * Its earlier invitation was accepted, so without a link there is nothing to say.
 */
const showsInvitationSent = (membership: MembershipResponse) =>
  isAccessClosed(membership) && membership.invitationExpiresAt !== null;

const INVITATION_SENT_TEXT = "Invitación enviada";

export const MembersPage: FC = () => {
  const layout = useListLayout();
  const theme = useTheme();
  const navigate = useNavigate();
  const activeCommunityId = useActiveCommunity();
  const activeCommunity = useActiveCommunityResource();
  const communityName = useActiveCommunityName();
  const community = communityLabel(communityName);
  const errorDispatch = useErrorDispatch();

  const [registerDialogOpen, setRegisterDialogOpen] = useState(false);
  // The selection as it stood when the send was opened, so the confirmation
  // and its result keep naming the same people while the roster refreshes.
  const [invitationRecipients, setInvitationRecipients] = useState<InvitationRecipient[] | null>(null);
  const [importDialogOpen, setImportDialogOpen] = useState(false);
  const [removeConfirmUserId, setRemoveConfirmUserId] = useState<string | null>(null);
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  // The id, not the row. A write invalidates the list, so a stored row would go
  // on answering from before the change -- and it is that row's capabilities
  // that now decide what its menu offers.
  const [selectedMembershipId, setSelectedMembershipId] = useState<string | null>(null);
  const [roleDialogOpen, setRoleDialogOpen] = useState(false);
  const [pendingRole, setPendingRole] = useState<string>("");
  const [recordDialogOpen, setRecordDialogOpen] = useState(false);
  const [investmentEditorOpen, setInvestmentEditorOpen] = useState(false);
  // What the last write announced: read out by the status region, shown in the snackbar.
  const [announcement, setAnnouncement] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const [statusDialogOpen, setStatusDialogOpen] = useState(false);
  const [invitationDialog, setInvitationDialog] = useState<InvitationWriteKind | null>(null);
  // The search, the filters and the page are this view's alone: never stored,
  // never sent, and lost on leaving the page (#331).
  const [filters, setFilters] = useState<MemberFilters>(NO_MEMBER_FILTERS);
  const countRef = useRef<HTMLElement>(null);

  const {
    data: memberships = [],
    isLoading,
    error,
    refetch,
  } = useGetMemberships(activeCommunityId ?? "", {
    query: { enabled: !!activeCommunityId },
  });

  // What this caller may do, as the backend answers it. forMembership is a
  // plain function rather than a hook precisely so it can be asked once per row.
  const { actions: membershipActions, forMembership } = useMembershipActions(activeCommunity);

  // Resolved from the list on every render rather than stored, so the row the
  // menu and its dialogs act on is the one the cache currently holds.
  const selectedMembership = selectedMembershipId
    ? (memberships.find((m) => m.id === selectedMembershipId) ?? null)
    : null;
  const selectedActions = forMembership(selectedMembership ?? undefined).actions;
  const selectedStatusToggle = statusToggleFor(selectedMembership, selectedActions);
  const selectedInvitationActions = invitationActionsFor(selectedMembership, selectedActions);
  const selectedInvitationAction = invitationDialog ? selectedInvitationActions[invitationDialog] : undefined;

  // "Puntos de suministro" opens the member's own supply list. canListSupplies
  // is deliberately narrower than managing the membership: the membership
  // reports it because its user is a reference by id (lucoenergia/conluz#448).
  const rowSupplies = (membership: MembershipResponse | null) =>
    outcomeFromResource(membership?.capabilities, "canListSupplies");

  // No permitted action means no menu at all, rather than a menu with nothing
  // in it or items the backend would refuse.
  const offersRowActions = (membership: MembershipResponse) => {
    const actions = forMembership(membership).actions;
    return (
      !!actions.editRecord ||
      !!actions.setInvestment ||
      !!statusToggleFor(membership, actions) ||
      Object.values(invitationActionsFor(membership, actions)).some(Boolean) ||
      !!actions.changeRole ||
      !!actions.remove ||
      rowSupplies(membership).state === "allowed"
    );
  };

  const handleRemoveMember = async (userId: string) => {
    const target = memberships.find((m) => m.user?.id === userId);
    const remove = forMembership(target).actions.remove;
    if (!remove) return;
    const result = await remove.run();
    if ("ok" in result) {
      setRemoveConfirmUserId(null);
    } else {
      // The removed row's role, not the caller's: it only picks the wording of
      // the supplies refusal, since a peer cannot suspend an admin (lucoenergia/conluz#449, MEM-034).
      const subject = target?.role === MembershipResponseRole.COMMUNITY_ADMIN ? "admin" : "member";
      errorDispatch(removalRefusalMessage(result.error, subject));
    }
  };

  const handleMenuOpen = (event: React.MouseEvent<HTMLElement>, membership: MembershipResponse) => {
    setAnchorEl(event.currentTarget);
    setSelectedMembershipId(membership.id ?? null);
  };

  const handleMenuClose = () => setAnchorEl(null);

  // The narrow list's item back to the membership it was built from.
  const membershipOfItem = (item: RecordListItem) => memberships.find((m) => String(m.id ?? "") === item.id);

  const handleChangeRoleClick = () => {
    handleMenuClose();
    setPendingRole(selectedMembership?.role ?? MembershipResponseRole.COMMUNITY_MEMBER);
    setRoleDialogOpen(true);
  };

  const handleRoleDialogConfirm = async () => {
    if (!selectedActions.changeRole) return;
    const result = await selectedActions.changeRole.run({ role: pendingRole as UpdateMembershipRoleBodyRole });
    if ("ok" in result) {
      setRoleDialogOpen(false);
    } else {
      errorDispatch(roleChangeRefusalMessage(result.error));
    }
  };

  const handleStatusConfirm = async () => {
    if (!selectedStatusToggle) return;
    const { action, isSuspending } = selectedStatusToggle;
    if (await action.run()) {
      setStatusDialogOpen(false);
    } else {
      errorDispatch(
        isSuspending
          ? "No se ha podido suspender al miembro. Inténtalo de nuevo."
          : "No se ha podido reactivar al miembro. Inténtalo de nuevo.",
      );
    }
  };

  // Narrowing the list always starts it again from its first page.
  const changeFilters = (changes: Partial<MemberFilters>) => {
    setFilters((current) => ({ ...current, ...changes }));
    setPage(1);
  };
  const clearFilters = () => changeFilters(NO_MEMBER_FILTERS);

  // Derived from the roster on every render, never copied: a refetch after a
  // write shows through at once, filtered as before.
  const filtered = useMemo(() => filterMemberships(memberships, filters), [memberships, filters]);
  // In the list's order (UI-LST-006), which is the order "Seleccionar todo" takes them in.
  const ordered = useMemo(() => sortedCopy(filtered, byMemberOrder), [filtered]);
  // A write can shrink the result under the page shown, so it is clamped.
  const { page: currentPage, setPage, pageCount, pageRows } = useListPage(ordered);
  const changePage = (next: number) => {
    setPage(next);
    countRef.current?.scrollIntoView?.({ block: "start" });
  };
  // The send or resend to selected members (#328). Only the rows the backend
  // would not refuse for a reason the roster shows can be selected, and only
  // when the community hands over the send; the backend decides each person
  // again. The selection is kept by user id across pages and filters, and
  // "select all" acts on every row the filters let through, not one page.
  const sendInvitations = membershipActions.sendInvitations;
  const canSendInvitations = !!sendInvitations;
  const selectableIds = useMemo(
    () =>
      canSendInvitations
        ? memberships.filter(isSelectableForInvitation).flatMap((m) => (m.user?.id ? [m.user.id] : []))
        : [],
    [memberships, canSendInvitations],
  );
  const filteredUserIds = useMemo(() => ordered.flatMap((m) => (m.user?.id ? [m.user.id] : [])), [ordered]);
  const selection = useRowSelection({ selectableIds, max: MAX_INVITATION_SELECTION });
  const selectionOffered = selectableIds.length > 0;
  const selectedCount = selection.selectedIds.length;
  const invitationEmptyReason =
    sendInvitations && !isLoading ? invitationSelectionEmptyReason(memberships) : null;

  const selectAllCheckbox = (
    <Checkbox
      checked={selection.allSelected(filteredUserIds)}
      indeterminate={selection.someSelected(filteredUserIds)}
      disabled={!filteredUserIds.some((id) => selectableIds.includes(id))}
      onChange={() => selection.toggleAll(filteredUserIds)}
      inputProps={{ "aria-label": "Seleccionar todo" }}
    />
  );

  // The row's checkbox, or nothing for a row that cannot be selected.
  const selectionCheckbox = (membership: MembershipResponse) => {
    const userId = membership.user?.id;
    if (!userId || !selectableIds.includes(userId)) return null;
    const isSelected = selection.isSelected(userId);
    return (
      <Checkbox
        checked={isSelected}
        disabled={!isSelected && selection.isAtLimit}
        onChange={() => selection.toggle(userId)}
        inputProps={{ "aria-label": `Seleccionar ${membership.fullName}` }}
      />
    );
  };

  // A row that would be selectable but has no contact email says so, since
  // no send to it can succeed.
  const showsNoContactEmail = (membership: MembershipResponse) =>
    selectionOffered && lacksContactEmailToInvite(membership);

  // First invitations, then resends, each in roster order: the order the
  // confirmation shows them in, and the order they are sent in.
  const openSendInvitations = () => {
    const selected = memberships.filter((m) => m.user?.id && selection.isSelected(m.user.id));
    const recipient = (m: MembershipResponse): InvitationRecipient => ({
      userId: m.user?.id ?? "",
      fullName: m.fullName,
      resend: sendsAsResend(m),
    });
    setInvitationRecipients([
      ...selected.filter((m) => !sendsAsResend(m)).map(recipient),
      ...selected.filter(sendsAsResend).map(recipient),
    ]);
  };

  const isFiltering = filters.query.trim() !== "" || filters.status !== "all" || filters.role !== "all";
  // Some members, and none matching: an empty table would read as no members at all.
  const noResults = !isLoading && memberships.length > 0 && filtered.length === 0;
  const emptyRoster = !isLoading && memberships.length === 0;

  // The counters describe the community, not the view: computed over the whole roster.
  // Active means accepted and enabled: a pending member has no access yet.
  const activeCount = memberships.filter((m) => membershipStatusOf(m).status === "active").length;
  const adminCount = memberships.filter((m) => m.role === MembershipResponseRole.COMMUNITY_ADMIN).length;

  const removeTarget = removeConfirmUserId
    ? memberships.find((m) => m.user?.id === removeConfirmUserId)
    : null;
  const removeTargetRemove = forMembership(removeTarget ?? undefined).actions.remove;
  // Each confirmation holds its request: nothing closes it while it runs (UI-OVL-002).
  const statusPending = selectedStatusToggle?.action.isPending ?? false;
  const rolePending = selectedActions.changeRole?.isPending ?? false;
  const removePending = removeTargetRemove?.isPending ?? false;

  return (
    <Box sx={sxStyles.pageRoot}>
      <BreadCrumb
        steps={[
          { label: "Inicio", href: "/" },
          { label: "Miembros", href: "/members" },
        ]}
      />

      <DetailHeader
        variant="list"
        icon={<PeopleIcon />}
        title="Gestión de Miembros"
        subtitle="Administra los miembros de la comunidad activa"
        keyFacts={[
          { label: "Total", value: memberships.length },
          { label: "Activos", value: activeCount },
          { label: "Admins", value: adminCount },
        ]}
      />

      <Box sx={[sxStyles.pageContainerFull, { boxSizing: "border-box" }]}>
        <Paper elevation={0} sx={sxStyles.softPanel}>
          {/* Each is mounted only when the backend hands over the action behind
              it -- never disabled, which would advertise something the caller
              cannot do. The action carries its own community, so there is no
              longer a "no community selected" case to disable for either. */}
          {/* Three actions do not fit one row at phone width: stacked there, in
              the order they read, and in a row from sm up. */}
          <Box
            sx={{
              display: "flex",
              flexDirection: { xs: "column", sm: "row" },
              justifyContent: "flex-end",
              alignItems: { xs: "stretch", sm: "center" },
              gap: 2,
            }}
          >
            {membershipActions.importMembers && (
              <Button
                variant="outlined"
                startIcon={<CloudUploadIcon />}
                onClick={() => setImportDialogOpen(true)}
                sx={{ px: 3, py: 1.5 }}
              >
                Importar miembros
              </Button>
            )}
            {membershipActions.register && (
              <Button
                variant="contained"
                startIcon={<PersonAddIcon />}
                onClick={() => setRegisterDialogOpen(true)}
                sx={{ px: 3, py: 1.5 }}
              >
                Registrar miembro
              </Button>
            )}
          </Box>
        </Paper>
      </Box>

      <Box sx={[sxStyles.pageContainerFull, { boxSizing: "border-box" }]}>
        <ResponsiveRecordList
          // A failed read says so and offers the read again, never the empty state (UI-LST-004).
          error={error ? { message: "No se pudieron cargar los miembros.", onRetry: () => void refetch() } : undefined}
          header={
              <Box sx={{ p: 2, display: "flex", flexDirection: "column", gap: 2 }}>
                <MembersFilters
                  filters={filters}
                  onChange={changeFilters}
                  onClear={clearFilters}
                  resultCount={filtered.length}
                  showClear={isFiltering && !noResults}
                />
                {/* One persistent live region: the count changes, the node stays. */}
                <Typography
                  ref={countRef}
                  role="status"
                  aria-live="polite"
                  variant="body2"
                  sx={{ fontWeight: 600, color: "text.secondary", scrollMarginTop: (t) => t.spacing(2) }}
                >
                  {isLoading ? "Cargando…" : membersCount(filtered.length)}
                </Typography>
                {invitationEmptyReason && <Notice severity="info">{invitationEmptyReason}</Notice>}
                {selectionOffered && (
                  <Box
                    sx={{
                      display: "flex",
                      flexDirection: { xs: "column", sm: "row" },
                      alignItems: { xs: "stretch", sm: "center" },
                      gap: { xs: 1, sm: 2 },
                    }}
                  >
                    {/* The table head carries "select all" on wide screens; the
                        stacked list has no head, so it is labelled here. */}
                    {layout === "narrow" && (
                      <FormControlLabel
                        control={selectAllCheckbox}
                        label="Seleccionar todo"
                        sx={{ m: 0 }}
                      />
                    )}
                    <Typography variant="body2" sx={{ color: "text.secondary", flex: 1 }}>
                      {selectedCount === 0
                        ? "Selecciona a quién enviar la invitación."
                        : `${selectedCount} ${pluralize(selectedCount, "seleccionado", "seleccionados")}`}
                    </Typography>
                    {selectedCount > 0 && (
                      <Button variant="contained" startIcon={<SendIcon />} onClick={openSendInvitations}>
                        Enviar invitación ({selectedCount})
                      </Button>
                    )}
                  </Box>
                )}
                {selectionOffered && (selection.truncatedByLimit || selection.isAtLimit) && (
                  <Notice severity="info">
                    {selection.truncatedByLimit
                      ? `Se han seleccionado los ${MAX_INVITATION_SELECTION} primeros: es el máximo por envío.`
                      : `Has llegado al máximo de ${MAX_INVITATION_SELECTION} por envío.`}
                  </Notice>
                )}
              </Box>
          }
          empty={
            noResults ? (
              <EmptyState
                icon={SearchOffIcon}
                title="No hay miembros que coincidan"
                subtitle="Prueba con otra búsqueda o quita algún filtro."
                actionButton={{ label: "Limpiar filtros", onClick: clearFilters }}
              />
            ) : emptyRoster ? (
              <EmptyState icon={PeopleIcon} title="No hay miembros en esta comunidad" />
            ) : undefined
          }
          wide={
            <ListTable
              rows={pageRows}
              getRowKey={(membership) => membership.id}
              isLoading={isLoading}
              rowActions={{
                label: (membership) => `Más acciones para ${membership.fullName}`,
                onClick: handleMenuOpen,
                has: offersRowActions,
              }}
              selection={selectionOffered ? { header: selectAllCheckbox, render: selectionCheckbox } : undefined}
              title={{
                header: "Miembro",
                text: (membership) => membership.fullName,
                leading: (membership) => (
                  <Avatar
                    sx={{
                      width: 36,
                      height: 36,
                      bgcolor: theme.palette.primary.main,
                      fontSize: fontSizes.md,
                    }}
                  >
                    {membership.fullName.charAt(0).toUpperCase()}
                  </Avatar>
                ),
                // The DNI/NIE/NIF as secondary information, after the email when
                // there is one; alone, with no separator, when there is none (UI-MBR-007).
                secondary: (membership) => [
                  <>
                    {membership.contactEmail && (
                      <>
                        <span>{membership.contactEmail}</span>
                        <span aria-hidden> · </span>
                      </>
                    )}
                    {showsNoContactEmail(membership) && (
                      <>
                        <span>Sin email de contacto</span>
                        <span aria-hidden> · </span>
                      </>
                    )}
                    <span>{membership.personalId}</span>
                  </>,
                  ...(showsInvitationSent(membership) ? [<span key="invitation">{INVITATION_SENT_TEXT}</span>] : []),
                ],
              }}
              columns={[
                {
                  key: "role",
                  header: "Rol",
                  render: (membership) => (
                    <Typography variant="body2">
                      {ROLE_LABELS[membership.role ?? MembershipResponseRole.COMMUNITY_MEMBER]}
                    </Typography>
                  ),
                },
                {
                  key: "status",
                  header: "Estado",
                  render: (membership) => <MembershipStatusChip membership={membership} />,
                },
              ]}
            />
          }
          narrow={
            <RecordList
              label="Miembros de la comunidad"
              isLoading={isLoading}
              rowActions={{
                label: (item) => `Más acciones para ${item.title}`,
                onClick: (event, item) => {
                  const membership = membershipOfItem(item);
                  if (membership) handleMenuOpen(event, membership);
                },
                has: (item) => {
                  const membership = membershipOfItem(item);
                  return !!membership && offersRowActions(membership);
                },
              }}
              items={pageRows.map((membership) => {
                const role = ROLE_LABELS[membership.role ?? MembershipResponseRole.COMMUNITY_MEMBER];
                return {
                  id: String(membership.id ?? ""),
                  selection: selectionOffered ? selectionCheckbox(membership) : undefined,
                  avatar: (
                    <Avatar sx={{ width: 36, height: 36, bgcolor: "primary.main", fontSize: fontSizes.md }}>
                      {membership.fullName.charAt(0).toUpperCase()}
                    </Avatar>
                  ),
                  title: membership.fullName,
                  badge: <MembershipStatusChip membership={membership} />,
                  // Role and DNI/NIE/NIF on one line, the email on its own, left out when there is none.
                  lines: [
                    `${role} · ${membership.personalId}`,
                    ...(membership.contactEmail ? [membership.contactEmail] : []),
                    ...(showsNoContactEmail(membership) ? ["Sin email de contacto"] : []),
                    ...(showsInvitationSent(membership) ? [INVITATION_SENT_TEXT] : []),
                  ],
                  fields: [],
                };
              })}
            />
          }
          footer={
            !isLoading && (
              <ListPagination
                page={currentPage}
                pageCount={pageCount}
                total={filtered.length}
                noun={{ one: "miembro", other: "miembros" }}
                onChange={changePage}
              />
            )
          }
        />
      </Box>


      {/* Every item is the selected row's own answer, including when that row is
          the caller's: the backend decides per membership, so there is no
          self-check here. */}
      <RowActionsMenu anchorEl={anchorEl} onClose={handleMenuClose}>
        {selectedActions.editRecord && (
          <MenuItem
            onClick={() => {
              handleMenuClose();
              setRecordDialogOpen(true);
            }}
          >
            <ListItemIcon>
              <EditIcon fontSize="small" sx={{ color: "primary.main" }} />
            </ListItemIcon>
            <ListItemText>Editar ficha</ListItemText>
          </MenuItem>
        )}
        {/* From the capability alone, whatever the row's state: an investment is
            recorded while onboarding, before the member accepts (#358). */}
        {selectedActions.setInvestment && (
          <MenuItem
            onClick={() => {
              handleMenuClose();
              // Cleared, so the same message after this write is announced again.
              setAnnouncement("");
              setInvestmentEditorOpen(true);
            }}
          >
            <ListItemIcon>
              <SavingsRoundedIcon fontSize="small" sx={{ color: "primary.main" }} />
            </ListItemIcon>
            <ListItemText>Inversión</ListItemText>
          </MenuItem>
        )}
        {INVITATION_ITEMS.filter(({ key }) => selectedInvitationActions[key]).map(({ kind, label }) => (
          <MenuItem
            key={kind}
            onClick={() => {
              handleMenuClose();
              setInvitationDialog(kind);
            }}
          >
            <ListItemIcon>
              {kind === "invite" && <MailOutlineIcon fontSize="small" sx={{ color: "primary.main" }} />}
              {kind === "resend" && <SendIcon fontSize="small" sx={{ color: "primary.main" }} />}
              {kind === "revoke" && <LinkOffIcon fontSize="small" sx={{ color: "primary.main" }} />}
            </ListItemIcon>
            <ListItemText>{invitationItemLabel(selectedMembership, kind, label)}</ListItemText>
          </MenuItem>
        ))}
        <Can outcome={rowSupplies(selectedMembership)}>
          <MenuItem
            onClick={() => {
              handleMenuClose();
              navigate(`/supply-points?personId=${selectedMembership?.user?.id}`);
            }}
          >
            <ListItemIcon>
              <ElectricBoltIcon fontSize="small" sx={{ color: "primary.main" }} />
            </ListItemIcon>
            <ListItemText>Puntos de suministro</ListItemText>
          </MenuItem>
        </Can>
        {selectedActions.changeRole && (
          <MenuItem onClick={handleChangeRoleClick}>
            <ListItemIcon>
              <ManageAccountsIcon fontSize="small" sx={{ color: "primary.main" }} />
            </ListItemIcon>
            <ListItemText>Cambiar rol</ListItemText>
          </MenuItem>
        )}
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
            disabled={removalBlockReason(selectedMembership) !== null}
            onClick={() => {
              handleMenuClose();
              setRemoveConfirmUserId(selectedMembership?.user?.id ?? null);
            }}
          >
            <ListItemIcon>
              <DeleteOutlineIcon fontSize="small" sx={{ color: "error.main" }} />
            </ListItemIcon>
            <ListItemText
              primary="Eliminar"
              secondary={removalBlockReason(selectedMembership) ?? undefined}
              slotProps={{ primary: { sx: { color: "error.main" } }, secondary: { sx: { whiteSpace: "normal" } } }}
            />
          </MenuItem>,
        ]}
      </RowActionsMenu>

      {/* Mounted only while the row grants the edit, and seeded from it on open. */}
      {recordDialogOpen && selectedMembership && selectedActions.editRecord && (
        <MemberRecordDialog
          membership={selectedMembership}
          communityName={communityName}
          editRecord={selectedActions.editRecord}
          onClose={() => setRecordDialogOpen(false)}
        />
      )}

      {/* Mounted on open, and only while the row grants both writes, so each
          opening reads the amount afresh. */}
      {investmentEditorOpen &&
        activeCommunityId &&
        selectedMembership &&
        selectedActions.setInvestment &&
        selectedActions.clearInvestment && (
          <MembershipInvestmentEditor
            key={selectedMembership.id}
            membership={selectedMembership}
            communityId={activeCommunityId}
            communityName={communityName}
            setInvestment={selectedActions.setInvestment}
            clearInvestment={selectedActions.clearInvestment}
            onClose={() => setInvestmentEditorOpen(false)}
            onDone={(message) => {
              setInvestmentEditorOpen(false);
              setAnnouncement(message);
              setNotice(message);
            }}
          />
        )}
      <ActionStatus message={announcement} />
      <Snackbar
        open={notice !== null}
        autoHideDuration={6000}
        onClose={(_, reason) => reason !== "clickaway" && setNotice(null)}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
        message={notice}
        // Read out through the status region above; announcing it here as well
        // would say it twice.
        slotProps={{ content: { "aria-hidden": true, role: undefined, sx: { bgcolor: "secondary.dark" } } }}
      />

      {/* Mounted only while the row grants the write in its current state, so a
          refetch that changes the state closes it rather than leaving it open
          for a write that no longer applies. */}
      {invitationDialog && selectedMembership && selectedInvitationAction && (
        <InvitationActionDialog
          kind={invitationDialog}
          memberName={selectedMembership.fullName}
          accessClosed={isAccessClosed(selectedMembership)}
          contactEmail={selectedMembership.contactEmail}
          communityName={communityName}
          action={selectedInvitationAction}
          onClose={() => setInvitationDialog(null)}
          onRefused={(refusal) => errorDispatch(invitationRefusalMessage(refusal, invitationDialog))}
        />
      )}

      {/* Mounted with the button that opens them, and on open, so each opening starts afresh. */}
      {registerDialogOpen && membershipActions.register && (
        <RegisterMemberDialog
          communityName={communityName}
          register={membershipActions.register}
          forMembership={forMembership}
          onClose={() => setRegisterDialogOpen(false)}
        />
      )}
      {/* The import refreshes the roster itself, and sends nothing: its result
          points to selecting the new members, when the community can invite. */}
      {importDialogOpen && membershipActions.importMembers && (
        <ImportMembersDialog
          communityName={communityName}
          importMembers={membershipActions.importMembers}
          invitable={canSendInvitations}
          onClose={() => setImportDialogOpen(false)}
        />
      )}
      {/* Mounted only while the community grants the send. The selection is
          cleared once the backend has answered for each person. */}
      {invitationRecipients && sendInvitations && (
        <SendInvitationsDialog
          communityName={communityName}
          recipients={invitationRecipients}
          sendInvitations={sendInvitations}
          onSent={selection.clear}
          onClose={() => setInvitationRecipients(null)}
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
        inFlight={statusPending}
        title={`${selectedStatusToggle?.isSuspending ? "Suspender miembro en" : "Reactivar miembro en"} ${community}`}
        scopeHeader={<CommunityScopeHeader name={communityName} />}
      >
        <Typography variant="body2">
          {selectedStatusToggle?.isSuspending ? "¿Suspender a " : "¿Reactivar a "}
          <strong>{selectedMembership?.fullName ?? "este miembro"}</strong> en {community}?
        </Typography>
        <Notice severity="info">
          {statusConsequences(selectedMembership, selectedStatusToggle?.isSuspending ?? false, community).map((sentence) => (
            <Typography key={sentence} variant="body2">
              {sentence}
            </Typography>
          ))}
        </Notice>
      </ConfirmationModal>

      {/* Change role dialog */}
      {/* Mounted inside the same gate as the item that opens it: a confirmation
          dialog for an action the caller was never given has no way to be
          reached, and no way to be left open across a switch that revokes it. */}
      <AppModal
        isOpen={roleDialogOpen && !!selectedActions.changeRole}
        onClose={() => setRoleDialogOpen(false)}
        size="compact"
        dismissible={!rolePending}
        dirty={pendingRole !== selectedMembership?.role}
        title={`Cambiar rol en ${community}`}
        scopeHeader={<CommunityScopeHeader name={communityName} />}
        actions={
          <ConfirmationActions
            onConfirm={handleRoleDialogConfirm}
            confirmLabel={rolePending ? "Guardando..." : "Confirmar"}
            confirmColor="primary"
            confirmDisabled={
              pendingRole === selectedMembership?.role ||
              // A refetch can make the row the last active admin while Miembro is picked.
              (pendingRole === MembershipResponseRole.COMMUNITY_MEMBER && isLastActiveAdmin(selectedMembership)) ||
              rolePending
            }
            inFlight={rolePending}
          />
        }
      >
        <Typography variant="body2">
          Cambiando el rol de <strong>{selectedMembership?.fullName}</strong>.
        </Typography>
        <FormControl fullWidth size="small">
          <InputLabel>Nuevo rol</InputLabel>
          <Select
            value={pendingRole}
            label="Nuevo rol"
            readOnly={rolePending}
            onChange={(e) => setPendingRole(e.target.value)}
          >
            <MenuItem
              value={MembershipResponseRole.COMMUNITY_MEMBER}
              disabled={isLastActiveAdmin(selectedMembership)}
            >
              {ROLE_LABELS[MembershipResponseRole.COMMUNITY_MEMBER]}
            </MenuItem>
            <MenuItem value={MembershipResponseRole.COMMUNITY_ADMIN}>
              {ROLE_LABELS[MembershipResponseRole.COMMUNITY_ADMIN]}
            </MenuItem>
          </Select>
          {isLastActiveAdmin(selectedMembership) && (
            <FormHelperText>{LAST_ACTIVE_ADMIN_EXPLANATION}</FormHelperText>
          )}
        </FormControl>
        <Notice severity="info">
          {pendingRole === MembershipResponseRole.COMMUNITY_ADMIN
            ? "Un administrador puede gestionar los miembros y la configuración de la comunidad."
            : "Un miembro tiene acceso básico a la comunidad y perderá los permisos de administración."}
        </Notice>
      </AppModal>

      {/* Remove confirmation dialog, gated like the item that opens it. */}
      <ConfirmationModal
        isOpen={!!removeConfirmUserId && !!removeTargetRemove && removalBlockReason(removeTarget) === null}
        onCancel={() => setRemoveConfirmUserId(null)}
        onConfirm={() => removeConfirmUserId && handleRemoveMember(removeConfirmUserId)}
        confirmLabel="Eliminar"
        confirmDisabled={removePending}
        inFlight={removePending}
        title={`Eliminar miembro de ${community}`}
        scopeHeader={<CommunityScopeHeader name={communityName} />}
      >
        <Typography variant="body2">
          ¿Eliminar a <strong>{removeTarget?.fullName ?? "este miembro"}</strong> de {community}?
        </Typography>
        {/* The same whatever the person's other communities: the page cannot
            know them, and must not suggest them (UI-MBR-047). */}
        {removalConsequences(community).map((sentence) => (
          <Typography key={sentence} variant="body2">
            {sentence}
          </Typography>
        ))}
      </ConfirmationModal>
    </Box>
  );
};
