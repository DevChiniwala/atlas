import { publicationOrigin, socialMetadata } from "../publication.mjs";
import type { Metadata } from "next";
import "./style.css";
const origin = publicationOrigin();
export const metadata: Metadata = {
  metadataBase: new URL(origin || "http://127.0.0.1:7431"),
  title: "atlas — Parallel agents. One verified result.",
  description:
    "Detect incompatible coding-agent changes. Verify the combined tree before staging integration.",
  icons: { icon: "/icon.svg" },
  robots: { index: !!origin, follow: !!origin },
  openGraph: socialMetadata,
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
