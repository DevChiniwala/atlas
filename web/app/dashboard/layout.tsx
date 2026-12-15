import type { Metadata } from 'next';
import '../atlas-experience.css';
import './workspace.css';
import './console.css';
export const metadata: Metadata = {
  title: 'Local dashboard | atlas',
  robots: { index: false, follow: false },
};
export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return children;
}
