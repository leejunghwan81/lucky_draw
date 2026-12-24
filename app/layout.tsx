import type { Metadata } from 'next';
import { Nanum_Gothic, Playfair_Display } from 'next/font/google';
import './globals.css';

const nanumGothic = Nanum_Gothic({
  subsets: ['latin'],
  weight: ['400', '700', '800'],
  variable: '--font-nanum-gothic',
  display: 'swap',
  preload: false,
});

const playfairDisplay = Playfair_Display({
  subsets: ['latin'],
  weight: ['600', '700'],
  style: ['italic'],
  variable: '--font-merry-script',
  display: 'swap',
  preload: false,
});

export const metadata: Metadata = {
  title: '크리스마스 행운 추첨',
  description:
    '학교 및 단체 행사에서 대형 스크린에 띄워 사용할 수 있는 슬롯머신 방식의 크리스마스 랜덤 추첨 웹사이트입니다.',
  openGraph: {
    title: '크리스마스 행운 추첨',
    description:
      '학교 및 단체 행사에서 대형 스크린에 띄워 사용할 수 있는 슬롯머신 방식의 크리스마스 랜덤 추첨 웹사이트입니다.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: '크리스마스 행운 추첨',
    description:
      '학교 및 단체 행사에서 대형 스크린에 띄워 사용할 수 있는 슬롯머신 방식의 크리스마스 랜덤 추첨 웹사이트입니다.',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="ko"
      className={`${nanumGothic.variable} ${playfairDisplay.variable}`}
    >
      <body
        className="font-sans antialiased bg-[#0B2B1C] text-[#FAF5E8] selection:bg-[#E7B955]/30 selection:text-[#FFF8E6]"
        suppressHydrationWarning
      >
        {children}
      </body>
    </html>
  );
}
