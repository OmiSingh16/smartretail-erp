import { connection } from "next/server";
import { notFound } from "next/navigation";
import { getPurchaseByIdAction } from "../actions";
import { PurchaseDetail } from "./purchase-detail";

interface PurchaseDataProps {
  id: string;
}

export async function PurchaseData({ id }: PurchaseDataProps) {
  await connection();

  const result = await getPurchaseByIdAction(id);

  if (!result.success) {
    notFound();
  }

  return <PurchaseDetail purchase={result.data} />;
}