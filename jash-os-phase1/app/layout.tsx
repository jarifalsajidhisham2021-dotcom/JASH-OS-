import type { Metadata, Viewport } from "next";
import "./globals.css";
import { ThemeProvider } from "./theme-provider";

export const metadata: Metadata = {
  title: "JASH OS — Personal Life & MBBS Management",
  description: "Your personal academic and life-management workspace.",
  manifest: "/manifest.json",
};

export const viewport: Viewport = {
  themeColor: "#202329",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
