import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { RoleProvider } from "@/components/providers/role-provider";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Campus Nexus | Unified Campus Platform",
  description:
    "Role-aware campus portal for medical services, hostel forums, and real-time timetables.",
  keywords: [
    "campus",
    "nextjs",
    "medical leave",
    "timetable",
    "hostel complaints",
    "rbac",
  ],
  authors: [{ name: "Campus Nexus" }],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-surface text-foreground`}
      >
        <RoleProvider>{children}</RoleProvider>
      </body>
    </html>
  );
}
