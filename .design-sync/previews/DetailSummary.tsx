import { DetailSummary, Icons, SummaryRow } from "conluz-web";

/** The plant's "En esta planta": rows with a status, and rows that only lead to their section. */
export const PlantSummary = () => (
  <DetailSummary label="En esta planta">
    <SummaryRow label="Acuerdos de reparto" icon={Icons.HandshakeOutlined} status={{ text: "1 vigente · 1 borrador", tone: "positive" }} target="plant-agreements" />
    <SummaryRow label="Integración Huawei" icon={Icons.PowerRounded} status={{ text: "Sin configurar", tone: "neutral" }} target="plant-integrations" />
    <SummaryRow
      label="Reclamación de excedentes"
      description="Revisa el mes y descarga el fichero para la comercializadora"
      icon={Icons.DescriptionOutlined}
      target="plant-surplus-claim"
    />
  </DetailSummary>
);

/** Rows without a status: each names its section and leads to it. */
export const WithoutStatus = () => (
  <DetailSummary label="En este punto">
    <SummaryRow label="Histórico de coeficientes" icon={Icons.PieChartOutlineRounded} target="supply-coefficient-history" />
    <SummaryRow label="Último mes publicado" icon={Icons.CalendarMonthRounded} target="supply-latest-month" />
    <SummaryRow
      label="Curva horaria"
      description="Descarga en CSV los datos horarios de Datadis de un mes"
      icon={Icons.ShowChartRounded}
      target="supply-hourly-curve"
    />
  </DetailSummary>
);
