import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "JASH OS — Personal Life & MBBS Management",
  description: "Your personal academic and life-management workspace.",
  manifest: "/manifest.json",
  themeColor: "#0b1020"
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
