import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "RFW Task Space",
  description: "A calm home base for the RFW team's tasks.",
};

/* No global stylesheet here on purpose. The v3 design carries its own complete
   reset and font stack, and layering Tailwind's preflight underneath it shifts
   spacing away from the mockup the team approved. Each route imports the sheet
   it needs instead. */
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
