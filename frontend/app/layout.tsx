import type { Metadata } from "next";
import "./style.css";

export const metadata: Metadata = {
  title: "HealthTrust AI | Synthetic demonstration",
  description: "A local synthetic credential verification demonstration.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
