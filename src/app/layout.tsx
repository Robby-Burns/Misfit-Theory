import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Misfit Theory',
  description: 'Longitudinal K–12 Family Learning Platform',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="icon" href="/favicon.ico" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </head>
      <body>{children}</body>
    </html>
  );
}
