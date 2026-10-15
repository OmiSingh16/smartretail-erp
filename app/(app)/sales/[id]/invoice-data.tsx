import { connection } from "next/server";
import { notFound } from "next/navigation";
import { getSaleByIdAction, getShopDetailsAction } from "../../pos/actions";
import { InvoiceDetail } from "./invoice-detail";

interface InvoiceDataProps {
  id: string;
}

export async function InvoiceData({ id }: InvoiceDataProps) {
  await connection();

  const [saleResult, shopResult] = await Promise.all([
    getSaleByIdAction(id),
    getShopDetailsAction(),
  ]);

  if (!saleResult.success) {
    notFound();
  }

  const shop = shopResult.success
    ? shopResult.data
    : {
        name: "SmartRetail",
        address: null,
        phone: null,
        email: null,
        gstin: null,
      };

  return <InvoiceDetail sale={saleResult.data} shop={shop} />;
}