import { DetailSummary, Icons, SummaryRow } from "conluz-web";

/** A row renders inside a DetailSummary, whose list it belongs to. */
export const WithStatus = () => (
  <DetailSummary label="En esta planta">
    <SummaryRow label="Integración Huawei" icon={Icons.PowerRounded} status={{ text: "Activa", tone: "positive" }} target="plant-integrations" />
  </DetailSummary>
);

export const NeutralStatus = () => (
  <DetailSummary label="En esta planta">
    <SummaryRow label="Acuerdos de reparto" icon={Icons.HandshakeOutlined} status={{ text: "Sin acuerdos vigentes", tone: "neutral" }} target="plant-agreements" />
  </DetailSummary>
);

export const WithDescription = () => (
  <DetailSummary label="En este punto">
    <SummaryRow
      label="Curva horaria"
      description="Descarga en CSV los datos horarios de Datadis de un mes"
      icon={Icons.ShowChartRounded}
      target="supply-hourly-curve"
    />
  </DetailSummary>
);
