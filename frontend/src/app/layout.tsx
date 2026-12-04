import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ClipForge AI — Multimodal Viral Short Extractor & Video AI Studio",
  description:
    "Extract high-retention viral shorts, smart 9:16 active speaker reframing, animated word captions, jump-cut polish, B-roll overlays, and global AI voice dubbing.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="antialiased selection:bg-indigo-500/30 selection:text-indigo-200">
        {children}
      </body>
    </html>
  );
}
