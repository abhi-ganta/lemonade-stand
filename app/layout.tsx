import type { Metadata } from "next";
import { Bricolage_Grotesque, Karla, IBM_Plex_Mono } from "next/font/google";
import "./globals.css";

const fontDisplay = Bricolage_Grotesque({
  variable: "--font-display",
  subsets: ["latin"],
});

const fontBody = Karla({
  variable: "--font-body",
  subsets: ["latin"],
});

const fontNumeral = IBM_Plex_Mono({
  variable: "--font-numeral",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

export const metadata: Metadata = {
  title: "Lemonade Stand",
  description: "Run a lemonade stand: buy supplies, set your price, and sell cups to earn stars.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${fontDisplay.variable} ${fontBody.variable} ${fontNumeral.variable}`}>
      <body>{children}</body>
    </html>
  );
}
