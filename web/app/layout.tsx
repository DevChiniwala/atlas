import { publicationOrigin, socialMetadata } from '../publication.mjs';
import type { Metadata } from 'next';
import './style.css';
import './v3.css';
const origin = publicationOrigin();
export const metadata: Metadata = {
  metadataBase: new URL(origin || 'http://127.0.0.1:7431'),
  title: 'atlas — Agents pass alone. Atlas proves they pass together.',
  description:
    'Detect incompatible coding-agent changes. Verify the combined tree before staging integration.',
  icons: {
    icon: [
      { url: '/icon.svg', type: 'image/svg+xml' },
      { url: '/favicon-16.png', sizes: '16x16', type: 'image/png' },
      { url: '/favicon-32.png', sizes: '32x32', type: 'image/png' },
    ],
    apple: '/apple-touch-icon.png',
  },
  robots: { index: !!origin, follow: !!origin },
  openGraph: socialMetadata,
  twitter: {
    card: 'summary_large_image',
    title: socialMetadata.title,
    description: socialMetadata.description,
    images: socialMetadata.images,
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
