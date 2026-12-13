import type { Metadata } from 'next';
import { Noto_Sans_JP, Noto_Serif_JP } from 'next/font/google';
import './globals.css';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';

const notoSans = Noto_Sans_JP({
  variable: '--font-sans-jp',
  subsets: ['latin'],
  weight: ['400', '500', '700'],
});

const notoSerif = Noto_Serif_JP({
  variable: '--font-serif-jp',
  subsets: ['latin'],
  weight: ['400', '600', '700'],
});

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000',
  ),
  title: {
    default: '歳時と記憶 — 日本の風習アーカイブ',
    template: '%s | 歳時と記憶',
  },
  description:
    '日本にはこれだけの風習があり、あなたの街にも忘れられた記憶が眠っている。47都道府県の郷土伝承から現代定着行事まで、古書・論文・実測データで編む日本の風習図録。',
  openGraph: {
    title: '歳時と記憶 — 日本の風習アーカイブ',
    description:
      '何が残り、何が忘れ去られようとしているのか。47都道府県の風習・古書出典・現代の活力を可視化する文化誌アーカイブ。',
    type: 'website',
    locale: 'ja_JP',
  },
  twitter: {
    card: 'summary_large_image',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ja" className={`${notoSans.variable} ${notoSerif.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <Header />
        <main className="flex-1">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
