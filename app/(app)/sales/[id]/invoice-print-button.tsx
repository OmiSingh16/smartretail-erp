"use client";

import { Printer } from "lucide-react";

export function InvoicePrintButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      style={{
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        height: "36px",
        padding: "0 16px",
        borderRadius: "8px",
        border: "none",
        background: "#0B1220",
        color: "#F5EFE0",
        fontSize: "13px",
        fontWeight: 500,
        cursor: "pointer",
        transition: "background 0.2s ease",
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.background = "#1a2333";
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.background = "#0B1220";
      }}
    >
      <Printer
        style={{ width: "14px", height: "14px", marginRight: "6px" }}
      />
      Print Invoice
    </button>
  );
}