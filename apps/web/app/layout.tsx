import type { Metadata } from "next";
import { Inter, JetBrains_Mono, Lexend, Onest } from "next/font/google";
import { headers } from "next/headers";
import "./globals.css";
import Providers from "@/components/layout/Providers";
import { cn } from "@/lib/utils";

const onest = Onest({
  variable: "--font-onest",
  subsets: ["latin", "cyrillic"],
});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin", "cyrillic"],
  preload: false,
});

const lexend = Lexend({
  variable: "--font-lexend",
  subsets: ["latin"],
  preload: false,
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin", "cyrillic"],
});

export const metadata: Metadata = {
  title: "LinguaStream",
  description: "Language learning through immersion",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const nonce = (await headers()).get("x-nonce") ?? undefined;

  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={cn(
        "h-full",
        "antialiased",
        onest.variable,
        inter.variable,
        lexend.variable,
        jetbrainsMono.variable,
      )}
    >
      <body>
        <Providers nonce={nonce}>{children}</Providers>
      </body>
    </html>
  );
}
