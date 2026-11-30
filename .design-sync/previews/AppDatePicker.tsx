import { useState } from "react";
import { AppDatePicker, Mui } from "conluz-web";

const Column = ({ children }: { children: React.ReactNode }) => (
  <Mui.Box sx={{ width: "100%", maxWidth: 360, display: "flex", flexDirection: "column", gap: 2 }}>{children}</Mui.Box>
);

/** A coefficient's application date: no day after today in Madrid. */
export const NoFutureDate = () => {
  const [value, setValue] = useState<string | null>("2026-03-01");
  return (
    <Column>
      <AppDatePicker
        label="Fecha de aplicación"
        value={value}
        onChange={setValue}
        disableFuture
        size="small"
        helperText="No se permiten fechas futuras"
      />
    </Column>
  );
};

/** Empty, as a dialog opens it. */
export const Empty = () => {
  const [value, setValue] = useState<string | null>(null);
  return (
    <Column>
      <AppDatePicker label="Fecha de cierre" value={value} onChange={setValue} disableFuture size="small" />
    </Column>
  );
};

/** A day the form refuses, with the reason under it. */
export const WithError = () => {
  const [value, setValue] = useState<string | null>("2026-03-01");
  return (
    <Column>
      <AppDatePicker
        label="Fecha del cambio en la distribuidora"
        value={value}
        onChange={setValue}
        disableFuture
        required
        error
        helperText="La fecha del cambio no puede ser posterior a hoy."
      />
    </Column>
  );
};

/** While a save is in flight, the field cannot be changed. */
export const ReadOnly = () => (
  <Column>
    <AppDatePicker label="Fecha de conexión" value="2025-03-14" onChange={() => {}} readOnly size="small" />
  </Column>
);
