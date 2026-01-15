/**
 * Root Layout
 * 
 * The root layout component that wraps all pages.
 * Includes global styles, fonts, auth provider, query provider, and toast notifications.
 * 
 * Providers Order (dıştan içe):
 * 1. QueryProvider - React Query için global state
 * 2. AuthProvider - Kullanıcı authentication state
 * 3. Toaster - Toast bildirimleri
 */

import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";
import { AuthProvider } from "@/context/AuthContext";
import { QueryProvider } from "@/lib/providers/query-provider";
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
        <QueryProvider>
          <AuthProvider initialUser={initialUser}>
            {children}
          </AuthProvider>
        </QueryProvider>
        <Toaster />
      </body>
    </html>
  );
}
