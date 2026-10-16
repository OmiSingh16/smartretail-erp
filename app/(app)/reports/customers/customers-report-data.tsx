import { connection } from "next/server";
import { AlertCircle } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { getCustomerReportAction } from "../actions";
import { CustomersReportClient } from "./customers-report-client";

interface Props {
  fromDate: string;
  toDate: string;
}

function getDefaultDates() {
  const today = new Date();
  const from = new Date(today);
  from.setDate(from.getDate() - 29);
  const toISO = (d: Date) => {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  };
  return { from: toISO(from), to: toISO(today) };
}

export async function CustomersReportData({ fromDate, toDate }: Props) {
  await connection();

  const defaults = getDefaultDates();
  const from = fromDate || defaults.from;
  const to = toDate || defaults.to;

  const result = await getCustomerReportAction(from, to);

  if (!result.success) {
    return (
      <div className="clay rounded-2xl">
        <EmptyState
          icon={AlertCircle}
          title="Could not load customer report"
          description={result.error}
        />
      </div>
    );
  }

  return <CustomersReportClient initialData={result.data} />;
}