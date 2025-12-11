/**
 * Dashboard Layout
 * 
 * Root layout for all dashboard pages.
 * Wraps pages with the DashboardLayout component.
 */

import { DashboardLayout } from "@/components/layout"

export default function Layout({
  children,
}: {
  children: React.ReactNode
}) {
  return <DashboardLayout>{children}</DashboardLayout>
}
