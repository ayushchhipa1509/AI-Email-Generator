import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "AI Email Generator",
  description: "Generate professional emails from a prompt using any LLM provider.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        suppressHydrationWarning
        className="h-full text-slate-100 antialiased"
      >
        {children}
      </body>
    </html>
  );
}
