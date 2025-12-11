/**
 * Home Page
 * 
 * Redirects to the dashboard.
 * In a real app, this would be a landing page or auth gate.
 */

import { redirect } from "next/navigation"

export default function Home() {
  redirect("/dashboard")
}
