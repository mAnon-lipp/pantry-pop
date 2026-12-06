import type { Metadata, Viewport } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'PantryPop',
  description: 'Suivi anti-gaspi de tes produits ouverts et dates courtes',
};

export const viewport: Viewport = {
  themeColor: '#146E67',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="fr">
      <body className="antialiased bg-stone-50 text-stone-900">
        {children}
      </body>
    </html>
  );
}