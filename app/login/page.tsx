/**
 * Login Page
 * 
 * Modern authentication page with glass morphism design.
 * Features animated gradient background and refined UI.
 * 
 * @page /login
 */

'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Package, Mail, Lock, Eye, EyeOff, Loader2, AlertCircle, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { loginAction } from '@/actions/auth-actions';
import { useAuth } from '@/context/AuthContext';
import { cn } from '@/lib/utils';

export default function LoginPage() {
  const router = useRouter();
  const { isAuthenticated, isLoading: authLoading, login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Zaten giriş yapmış kullanıcıyı dashboard'a yönlendir
  // NOT: authLoading false olana kadar bekle, aksi halde false positive olur
  useEffect(() => {
    if (!authLoading && isAuthenticated) {
      router.replace('/dashboard'); // replace kullan ki back button ile geri gelemesin
    }
  }, [isAuthenticated, authLoading, router]);

  // Authentication kontrolü yapılırken loading göster
  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 via-blue-50 to-purple-50 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950">
        <div className="flex flex-col items-center gap-4">
          <div className="relative">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary to-purple-600 animate-pulse" />
            <Loader2 className="w-6 h-6 absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-white animate-spin" />
          </div>
          <p className="text-sm text-muted-foreground font-medium">Loading...</p>
        </div>
      </div>
    );
  }

  // Zaten authenticated ise hiçbir şey render etme (redirect beklenirken)
  if (isAuthenticated) {
    return null;
  }

  /**
   * Login form submit handler
   * 
   * Login başarılı olduğunda AuthContext'teki useEffect otomatik olarak
   * isAuthenticated'ı true yapacak ve üstteki useEffect dashboard'a yönlendirecek
   */
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    try {
      const success = await login({ email, password });
      
      if (!success) {
        // Login başarısız - hata mesajı AuthContext'ten gelir
        setError('Invalid email or password');
      }
      // Başarılı ise useEffect otomatik olarak yönlendirecek
    } catch (err) {
      setError('An error occurred, please try again');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden" suppressHydrationWarning>
      {/* Animated Background */}
      <div className="absolute inset-0 bg-gradient-to-br from-slate-50 via-blue-50 to-purple-50 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950" />
      
      {/* Gradient Orbs */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-gradient-to-br from-primary/20 to-purple-500/20 rounded-full blur-3xl animate-pulse" />
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-gradient-to-br from-blue-500/20 to-cyan-500/20 rounded-full blur-3xl animate-pulse delay-1000" />
      
      {/* Grid Pattern */}
      <div 
        className="absolute inset-0 opacity-[0.015] dark:opacity-[0.03]"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23000' fill-opacity='1'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
        }}
      />

      {/* Card */}
      <Card className="w-full max-w-md relative shadow-2xl border-0 bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl">
        <CardHeader className="space-y-4 text-center pb-2">
          {/* Logo */}
          <div className="flex justify-center">
            <div className="relative group">
              <div className="absolute inset-0 bg-gradient-to-br from-primary to-purple-600 rounded-2xl blur-lg opacity-50 group-hover:opacity-75 transition-opacity" />
              <div className="relative flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-primary to-purple-600 text-white shadow-lg transform group-hover:scale-105 transition-transform">
                <Package className="w-8 h-8" />
              </div>
            </div>
          </div>
          
          {/* Title */}
          <div className="space-y-1">
            <CardTitle className="text-2xl font-bold tracking-tight">
              Welcome to DeskAI
            </CardTitle>
            <CardDescription className="text-base">
              AI-Powered Support Management
            </CardDescription>
          </div>
        </CardHeader>

        <CardContent className="pt-4">
          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Error Alert */}
            {error && (
              <div className="flex items-center gap-3 p-3 text-sm bg-red-500/10 text-red-700 dark:text-red-400 rounded-xl border border-red-500/20">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span className="font-medium">{error}</span>
              </div>
            )}

            {/* Email Field */}
            <div className="space-y-2" suppressHydrationWarning>
              <Label htmlFor="email" className="text-sm font-medium">Email Address</Label>
              <div className="relative group">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground group-focus-within:text-primary transition-colors" />
                <Input
                  id="email"
                  type="email"
                  placeholder="user@novalogistics.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="pl-10 h-11 bg-muted/50 border-0 focus:bg-background focus:ring-2 focus:ring-primary/20"
                  required
                  disabled={isLoading}
                  autoComplete="email"
                  autoFocus
                  suppressHydrationWarning
                />
              </div>
            </div>

            {/* Password Field */}
            <div className="space-y-2" suppressHydrationWarning>
              <Label htmlFor="password" className="text-sm font-medium">Password</Label>
              <div className="relative group">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground group-focus-within:text-primary transition-colors" />
                <Input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="pl-10 pr-10 h-11 bg-muted/50 border-0 focus:bg-background focus:ring-2 focus:ring-primary/20"
                  required
                  disabled={isLoading}
                  autoComplete="current-password"
                  suppressHydrationWarning
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-muted-foreground hover:text-foreground transition-colors rounded-md hover:bg-accent"
                  tabIndex={-1}
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            {/* Submit Button */}
            <Button
              type="submit"
              className="w-full h-11 bg-gradient-to-r from-primary to-purple-600 hover:from-primary/90 hover:to-purple-600/90 text-white shadow-lg shadow-primary/25 hover:shadow-xl hover:shadow-primary/30 transition-all duration-300"
              size="lg"
              disabled={isLoading}
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Signing in...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 mr-2" />
                  Sign In
                </>
              )}
            </Button>
          </form>

          {/* Test Credentials */}
          <div className="mt-6 pt-4 border-t border-border/50">
            <p className="text-xs font-semibold text-muted-foreground mb-3 text-center">
              Test Credentials
            </p>
            <div className="space-y-2 text-xs">
              <div className="p-3 rounded-lg bg-white dark:bg-slate-800 border border-border">
                <p className="font-semibold mb-2 text-white">Agent Account</p>
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-muted-foreground w-16 font-medium">Email:</span>
                    <code className="flex-1 bg-muted px-2 py-1 rounded text-xs font-mono break-all">batuhankelami@gmail.com</code>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-muted-foreground w-16 font-medium">Password:</span>
                    <code className="flex-1 bg-muted px-2 py-1 rounded text-xs font-mono">Agent123</code>
                  </div>
                </div>
              </div>
              <div className="p-3 rounded-lg bg-white dark:bg-slate-800 border border-border">
                <p className="font-semibold mb-2 text-white">Admin Account</p>
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-muted-foreground w-16 font-medium">Email:</span>
                    <code className="flex-1 bg-muted px-2 py-1 rounded text-xs font-mono break-all">admin@novalojistik.com</code>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-muted-foreground w-16 font-medium">Password:</span>
                    <code className="flex-1 bg-muted px-2 py-1 rounded text-xs font-mono">Admin123</code>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="mt-6 pt-4 border-t border-border/50 text-center">
            <p className="text-sm font-medium text-foreground/80">
              Nova Logistics Support System
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              Contact IT department for assistance
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
