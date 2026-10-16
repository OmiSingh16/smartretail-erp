"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { calculateSaleLineTotal } from "@/lib/validations/sale";
import {
  createSaleAction,
  type ProductForPOS,
  type CustomerOption,
  type CategoryFilter,
} from "./actions";
import { ProductPanel } from "./product-panel";
import { CartPanel } from "./cart-panel";
import type { CartLineDraft } from "./cart-item-row";

interface PosClientProps {
  products: ProductForPOS[];
  customers: CustomerOption[];
  categories: CategoryFilter[];
}

function todayISO(): string {
  // Get date in IST so it matches shop's local time
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  return formatter.format(new Date());
}
function newUid(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return Math.random().toString(36).slice(2);
}

export function PosClient({ products, customers, categories }: PosClientProps) {
  const router = useRouter();

  const [lines, setLines] = useState<CartLineDraft[]>([]);
  const [customerId, setCustomerId] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("CASH");
  const [paidAmount, setPaidAmount] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // ── Computed ──
  const cartQuantities = useMemo(() => {
    const map: Record<string, number> = {};
    for (const l of lines) {
      map[l.productId] = (map[l.productId] ?? 0) + l.quantity;
    }
    return map;
  }, [lines]);

  const totals = useMemo(() => {
    let subtotal = 0;
    let discount = 0;
    let gst = 0;
    let grandTotal = 0;
    const lineTotals: Record<string, number> = {};

    for (const l of lines) {
      const t = calculateSaleLineTotal({
        quantity: l.quantity,
        unitPrice: l.unitPrice,
        gstPercentage: l.gstPercentage,
        discount: l.discount,
      });
      lineTotals[l.uid] = t.lineTotal;
      subtotal += t.lineSubtotal;
      discount += l.discount;
      gst += t.lineGst;
      grandTotal += t.lineTotal;
    }

    return { subtotal, discount, gst, grandTotal, lineTotals };
  }, [lines]);

  // Auto-fill paid amount when cart changes (if not manually overridden)
  // Handled on submit; here we just refresh if empty
  const effectivePaid =
    paidAmount === "" && totals.grandTotal > 0
      ? String(totals.grandTotal)
      : paidAmount;

  // ── Handlers ──
  const handleAddProduct = (product: ProductForPOS) => {
    const already = cartQuantities[product.id] ?? 0;

    if (already >= product.current_stock) {
      toast.error(
        `Only ${product.current_stock} in stock for "${product.name}"`
      );
      return;
    }

    setLines((prev) => {
      const existing = prev.find((l) => l.productId === product.id);
      if (existing) {
        return prev.map((l) =>
          l.productId === product.id ? { ...l, quantity: l.quantity + 1 } : l
        );
      }
      return [
        ...prev,
        {
          uid: newUid(),
          productId: product.id,
          productName: product.name,
          productSku: product.sku,
          quantity: 1,
          unitPrice: product.selling_price,
          gstPercentage: product.gst_percentage,
          discount: 0,
          currentStock: product.current_stock,
        },
      ];
    });
  };

  const handleUpdateQty = (uid: string, qty: number) => {
    if (qty <= 0) return;
    setLines((prev) =>
      prev.map((l) => {
        if (l.uid !== uid) return l;
        if (qty > l.currentStock) {
          toast.error(`Only ${l.currentStock} in stock`);
          return l;
        }
        return { ...l, quantity: qty };
      })
    );
  };

  const handleUpdateDiscount = (uid: string, discount: number) => {
    setLines((prev) =>
      prev.map((l) => (l.uid === uid ? { ...l, discount: Math.max(0, discount) } : l))
    );
  };

  const handleRemoveLine = (uid: string) => {
    setLines((prev) => prev.filter((l) => l.uid !== uid));
  };

  const handleClear = () => {
    setLines([]);
    setPaidAmount("");
    setCustomerId("");
    setPaymentMethod("CASH");
  };

  const handleSubmit = async () => {
    if (lines.length === 0) {
      toast.error("Cart is empty");
      return;
    }

    const paid = parseFloat(effectivePaid) || 0;

    if (paid > totals.grandTotal) {
      toast.error("Paid amount cannot exceed grand total");
      return;
    }

    if (!customerId && paid < totals.grandTotal) {
      toast.error("Credit sales require a registered customer");
      return;
    }

    setSubmitting(true);

    try {
      const payload = {
        customerId: customerId || null,
        saleDate: todayISO(),
        items: lines.map((l) => ({
          productId: l.productId,
          quantity: l.quantity,
          unitPrice: l.unitPrice,
          gstPercentage: l.gstPercentage,
          discount: l.discount,
        })),
        paidAmount: paid,
        paymentMethod: paymentMethod as any,
        notes: "",
      };

      const result = await createSaleAction(payload as any);

      if (!result.success) {
        toast.error(result.error);
        setSubmitting(false);
        return;
      }

      toast.success(`Invoice ${result.data.invoiceNumber} generated`);
      router.push(`/sales/${result.data.id}`);
    } catch {
      toast.error("Something went wrong. Please try again.");
      setSubmitting(false);
    }
  };

    return (
    <div className="grid grid-cols-1 lg:grid-cols-[1fr_420px] gap-4">
      {/* Left — products (scrolls independently) */}
      <div className="min-h-[calc(100vh-160px)]">
        <ProductPanel
          products={products}
          categories={categories}
          cartQuantities={cartQuantities}
          onAdd={handleAddProduct}
        />
      </div>

      {/* Right — cart (sticky, fixed on screen) */}
      <div className="lg:sticky lg:top-4 lg:self-start lg:max-h-[calc(100vh-2rem)]">
        <CartPanel
          lines={lines}
          lineTotals={totals.lineTotals}
          customers={customers}
          customerId={customerId}
          subtotal={totals.subtotal}
          discount={totals.discount}
          gst={totals.gst}
          grandTotal={totals.grandTotal}
          paidAmount={effectivePaid}
          paymentMethod={paymentMethod}
          submitting={submitting}
          onCustomerChange={setCustomerId}
          onUpdateQty={handleUpdateQty}
          onUpdateDiscount={handleUpdateDiscount}
          onRemoveLine={handleRemoveLine}
          onClear={handleClear}
          onPaidChange={setPaidAmount}
          onMethodChange={setPaymentMethod}
          onSubmit={handleSubmit}
        />
      </div>
    </div>
  );
}