import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Tickets Claro — SATEC / CINDACTA II',
  description: 'Monitoramento e rastreabilidade de bilhetes Claro em tempo real.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="pt-BR">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
