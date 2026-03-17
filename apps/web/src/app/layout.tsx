import type { Metadata } from 'next';
import './globals.css';
import { Providers } from '@/providers';

export const metadata: Metadata = {
  title: 'Xenith Vector',
  description: 'CRM RFID SaaS Platform',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" suppressHydrationWarning>
      <head>
        {/* Inline script to set theme before React hydrates — prevents flash */}
        <script
          dangerouslySetInnerHTML={{
            __html: `
              try {
                var t = localStorage.getItem('xenith-theme');
                var valid = ['cyber-blue','obsidian','arctic','cloud'];
                document.documentElement.setAttribute('data-theme', valid.includes(t) ? t : 'cyber-blue');
              } catch(e) {}
            `,
          }}
        />
      </head>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
