import type { Metadata } from "next";
import "./style.css";

export const metadata: Metadata = {
  title: "HealthTrust AI | Credential workspace",
  description: "Synthetic workforce credentials, wallet consent and Concordium Testnet evidence.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
