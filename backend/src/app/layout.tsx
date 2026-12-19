import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'RepoKu API',
  description: 'Backend aplikasi pengajuan karya ilmiah ke EPrints',
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="id">
      <body style={{ fontFamily: 'system-ui, sans-serif', margin: '3rem auto', maxWidth: 640, padding: '0 1rem' }}>
        {children}
      </body>
    </html>
  );
}
