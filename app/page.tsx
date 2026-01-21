/**
 * Root Page - Redirect to Login
 * 
 * Ana sayfa, kullanıcıları otomatik olarak login sayfasına yönlendirir.
 * Authentication kontrolü middleware'de yapılır.
 */

import { redirect } from 'next/navigation'

export default function HomePage() {
  // Direkt login sayfasına yönlendir
  redirect('/login')
}
