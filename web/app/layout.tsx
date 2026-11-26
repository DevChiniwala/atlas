import type { Metadata } from "next";
import "./style.css";
export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.ATLAS_PUBLIC_ORIGIN || "http://127.0.0.1:7431",
  ),
  title: "atlas — Parallel agents. One verified result.",
  description:
    "Detect incompatible coding-agent changes. Verify the combined tree before staging integration.",
  icons: { icon: "/icon.svg" },
  robots: { index: true, follow: true },
  openGraph: {
    title: "atlas — One verified result",
    description:
      "An open-source integration control plane for parallel coding agents.",
    images: ["/og.svg"],
  },
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <a className="skip" href="#main">
          Skip to content
        </a>
        {children}
      </body>
    </html>
  );
}
