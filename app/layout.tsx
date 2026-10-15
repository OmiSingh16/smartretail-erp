import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Toaster } from "sonner";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "SmartRetail ERP",
  description: "Retail POS, Billing & Inventory Management",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable}`}
    >
      <body className="min-h-screen antialiased">
        {children}
        <Toaster
  theme="light"
  position="top-right"
  toastOptions={{
    unstyled: true,
    classNames: {
      toast:
        "clay-strong flex items-start gap-3 w-full p-4 rounded-2xl border border-white/10 text-ivory",
      title: "text-sm font-semibold text-ivory",
      description: "text-xs text-ivory/70 mt-0.5",
      actionButton:
        "ml-auto text-xs font-medium px-3 py-1.5 rounded-lg bg-primary text-primary-foreground hover:bg-primary/90",
      cancelButton:
        "ml-auto text-xs font-medium px-3 py-1.5 rounded-lg bg-white/5 text-ivory hover:bg-white/10",
      closeButton:
        "bg-white/5 border-white/10 text-ivory hover:bg-white/10",
      icon: "shrink-0 mt-0.5",
      success: "text-ivory",
      error: "text-ivory",
      warning: "text-ivory",
      info: "text-ivory",
    },
  }}
/>
      </body>
    </html>
  );
}