import type { Metadata } from 'next';
import './globals.css';
import { BASE_PATH } from '@/lib/base-path';

export const metadata: Metadata = {
  title: 'Promising Report — Studio',
  description: 'Two-game report generator',
};

// Gilroy @font-face, with the font URLs prefixed by the (env-gated) base path.
// BASE_PATH is '' standalone, so this emits url('/fonts/...') exactly as before.
const FONT_WEIGHTS: [string, number][] = [
  ['Regular', 400],
  ['Medium', 500],
  ['SemiBold', 600],
  ['Bold', 700],
  ['ExtraBold', 800],
  ['Black', 900],
];
const fontFaceCss = FONT_WEIGHTS.map(
  ([name, weight]) =>
    `@font-face{font-family:'Gilroy';src:url('${BASE_PATH}/fonts/Gilroy-${name}.ttf') format('truetype');font-weight:${weight};font-style:normal;font-display:swap;}`
).join('');

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className="h-full antialiased">
      <head>
        <style dangerouslySetInnerHTML={{ __html: fontFaceCss }} />
      </head>
      <body className="h-full overflow-hidden flex flex-col bg-neutral-950 text-neutral-100">{children}</body>
    </html>
  );
}
