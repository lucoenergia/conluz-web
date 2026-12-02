import type { FC } from "react";
import { Link } from "react-router";
import { Divider, ListItemIcon, ListItemText, MenuItem } from "@mui/material";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import SwapHorizOutlinedIcon from "@mui/icons-material/SwapHorizOutlined";
import BlockOutlinedIcon from "@mui/icons-material/BlockOutlined";
import CheckCircleOutlineIcon from "@mui/icons-material/CheckCircleOutline";
import EditCalendarOutlinedIcon from "@mui/icons-material/EditCalendarOutlined";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import { RowActionsMenu } from "../../components/ListTable";
import type { SupplyResponse } from "../../api/models";
import type { SupplyRowActions } from "../../hooks/actions/useSupplyActions";
import { supplyStatusActionLabel, type SupplyStatusAction } from "../../utils/supplyStatus";
import { supplyHref } from "./supplyRows";

export interface SupplyRowMenuProps {
  anchorEl: HTMLElement | null;
  onClose: () => void;
  /** The supply whose kebab opened the menu, resolved from the current read. */
  supply: SupplyResponse | undefined;
  /** That supply's actions, from `forSupply`. An action it was not given is undefined, and its item is not offered. */
  actions: SupplyRowActions["actions"];
  /** Opens the status overlay for that action over the list (#472). */
  onStatusChange: (action: SupplyStatusAction) => void;
  /** Opens the supply form over the list (UI-SUP-019). */
  onEdit: () => void;
  /** Opens the ownership transfer over the list (UI-SUP-024). */
  onTransfer: () => void;
  onDelete: () => void;
}

/**
 * The supply list's row menu (UI-SUP-001). Each item is the supply's own
 * answer, and a status action is given only where it applies: "Dar de baja"
 * or "Reactivar", and the correction of the last change's date.
 * Deleting is destructive, so it goes last, below a divider, in the error colour.
 */
export const SupplyRowMenu: FC<SupplyRowMenuProps> = ({
  anchorEl,
  onClose,
  supply,
  actions,
  onStatusChange,
  onEdit,
  onTransfer,
  onDelete,
}) => {
  const { disable, enable, correctStatusDate } = actions;
  const select = (choose: () => void) => () => {
    onClose();
    choose();
  };

  return (
    <RowActionsMenu anchorEl={supply ? anchorEl : null} onClose={onClose}>
      {supply && (
        <MenuItem component={Link} to={supplyHref(supply)} onClick={onClose}>
          <ListItemIcon>
            <VisibilityOutlinedIcon fontSize="small" sx={{ color: "primary.main" }} />
          </ListItemIcon>
          <ListItemText>Ver</ListItemText>
        </MenuItem>
      )}
      {supply && actions.edit && (
        <MenuItem onClick={select(onEdit)}>
          <ListItemIcon>
            <EditOutlinedIcon fontSize="small" sx={{ color: "primary.main" }} />
          </ListItemIcon>
          <ListItemText>Editar</ListItemText>
        </MenuItem>
      )}
      {supply && actions.transferOwnership && (
        <MenuItem onClick={select(onTransfer)}>
          <ListItemIcon>
            <SwapHorizOutlinedIcon fontSize="small" sx={{ color: "primary.main" }} />
          </ListItemIcon>
          <ListItemText>Cambiar titular</ListItemText>
        </MenuItem>
      )}
      {(disable || enable || correctStatusDate || actions.remove) && <Divider />}
      {supply && disable && (
        <MenuItem onClick={select(() => onStatusChange("disable"))}>
          <ListItemIcon>
            <BlockOutlinedIcon fontSize="small" sx={{ color: "primary.main" }} />
          </ListItemIcon>
          <ListItemText>{supplyStatusActionLabel("disable", supply.enabled)}</ListItemText>
        </MenuItem>
      )}
      {supply && enable && (
        <MenuItem onClick={select(() => onStatusChange("enable"))}>
          <ListItemIcon>
            <CheckCircleOutlineIcon fontSize="small" sx={{ color: "primary.main" }} />
          </ListItemIcon>
          <ListItemText>{supplyStatusActionLabel("enable", supply.enabled)}</ListItemText>
        </MenuItem>
      )}
      {supply && correctStatusDate && (
        <MenuItem onClick={select(() => onStatusChange("correct"))}>
          <ListItemIcon>
            <EditCalendarOutlinedIcon fontSize="small" sx={{ color: "primary.main" }} />
          </ListItemIcon>
          <ListItemText>{supplyStatusActionLabel("correct", supply.enabled)}</ListItemText>
        </MenuItem>
      )}
      {actions.remove && (
        <MenuItem onClick={select(onDelete)}>
          <ListItemIcon>
            <DeleteOutlineIcon fontSize="small" sx={{ color: "error.main" }} />
          </ListItemIcon>
          <ListItemText sx={{ color: "error.main" }}>Eliminar punto de suministro</ListItemText>
        </MenuItem>
      )}
    </RowActionsMenu>
  );
};
