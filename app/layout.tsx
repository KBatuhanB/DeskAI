/**
 * Root Layout
 * 
 * The root layout component that wraps all pages.
 * Includes global styles, fonts, auth provider, and toast notifications.
 */

import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";
import { AuthProvider } from "@/context/AuthContext";
import { getCurrentUser } from "@/lib/auth/session";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Desk AI - Support Ticket Management",
  description: "AI-powered support ticket management system with sentiment analysis and smart suggestions",
  keywords: ["support", "helpdesk", "AI", "ticket management", "customer service"],
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // Get initial user for SSR
  const initialUser = await getCurrentUser();
  
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <AuthProvider initialUser={initialUser}>
          {children}
        </AuthProvider>
        <Toaster />
      </body>
    </html>
  );
}
