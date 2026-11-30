import { downloadFile, type FileDownloadResult } from "../../http/downloadFile";

/**
 * Downloads one calendar month (YYYY-MM) of a supply's hourly Datadis curve
 * as CSV, under the name the server gives it, `{CUPS}-{YYYY-MM}.csv`, and
 * that same name when the response gives none. Bypasses the generated
 * `getSupplyDatadisConsumptionHourlyCsv`, whose `customInstance` wrapper
 * discards Content-Disposition.
 */
export function downloadSupplyHourlyCurveFile(supplyId: string, cups: string, month: string): Promise<FileDownloadResult> {
  return downloadFile(`/api/v1/supplies/${supplyId}/consumption/datadis/hourly/csv`, {
    params: { month },
    defaultFilename: `${cups}-${month}.csv`,
  });
}
