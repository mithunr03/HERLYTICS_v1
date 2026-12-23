import React, { useState } from 'react';
import { AppScreen } from '../types';
import { BrandLogo } from './BrandLogo';
import { Illustration } from './Illustration';
import { ApiError, authApi } from '../lib/api';
import { signInWithGooglePopup } from '../utils/googleAuth';
import {
  Eye,
  EyeOff,
  Lock,
  Mail,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
} from 'lucide-react';

interface LoginPageProps {
  setScreen: (screen: AppScreen) => void;
  onLoginSuccess: (email: string) => void | Promise<void>;
}

export const LoginPage: React.FC<LoginPageProps> = ({
  setScreen,
  onLoginSuccess,
}) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const [isResetMode, setIsResetMode] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetSent, setResetSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    if (!email || !email.includes('@')) {
      setErrorMessage(
        'Please enter a valid email address to locate your account.',
      );
      return;
    }
    if (!password || password.length < 4) {
      setErrorMessage('Please enter your password.');
      return;
    }

    setIsLoading(true);
    try {
      await authApi.login({ email, password });
      await onLoginSuccess(email);
    } catch (err) {
      setErrorMessage(
        err instanceof ApiError
          ? err.message
          : 'Unable to sign in right now. Please check your connection and try again.',
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleResetSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetEmail || !resetEmail.includes('@')) {
      setErrorMessage('Please enter a valid email address.');
      return;
    }
    setIsLoading(true);
    setErrorMessage('');
    try {
      await authApi.forgotPassword(resetEmail);
      setResetSent(true);
    } catch (err) {
      setErrorMessage(
        err instanceof ApiError
          ? err.message
          : 'Unable to send reset email right now.',
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-96px)] flex items-center justify-center p-4 sm:p-6 bg-[#FAF8F5]">
      <div className="w-full max-w-5xl rounded-[12px] bg-white border border-[#E4DCEB] overflow-hidden grid grid-cols-1 lg:grid-cols-12 min-h-[580px]">
        {/* LEFT COLUMN: BRANDING PANEL (Logo top, illustration middle, quote/copy bottom) */}
        <div className="lg:col-span-6 bg-[#FAF8F5] p-8 sm:p-10 flex flex-col justify-between gap-6 border-b lg:border-b-0 lg:border-r border-[#E4DCEB]">
          {/* Top: BrandLogo */}
          <div>
            <BrandLogo variant="horizontal" size="md" />
          </div>

          {/* Middle: Illustration (spaced cleanly with no overlap) */}
          <div className="py-2 flex items-center justify-center">
            <Illustration type="login" className="w-full max-w-[240px] mx-auto" />
          </div>

          {/* Bottom: Quote / Headline & Supporting Paragraph */}
          <div className="space-y-3 pt-4 border-t border-[#E4DCEB]">
            <blockquote className="text-xl font-semibold text-[#30243D] leading-snug">
              “Your wellness journey deserves clarity, care, and understanding.”
            </blockquote>
            <p className="text-xs sm:text-sm text-[#675A72] leading-relaxed">
              Personalized cycle intelligence, nutritional balance, and
              proactive hormonal health designed around your natural rhythms.
            </p>
            <div className="pt-1 flex items-center gap-2 text-[11px] text-[#675A72]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#C8B8D8] shrink-0" />
              <span>
                Private, encrypted, and non-diagnostic preventive guidance.
              </span>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: AUTHENTICATION FORM */}
        <div className="lg:col-span-6 p-8 sm:p-10 lg:p-12 flex flex-col justify-center bg-white">
          <div className="w-full max-w-md mx-auto space-y-6">
            {!isResetMode ? (
              <>
                <div className="space-y-1.5">
                  <h1 className="text-2xl font-semibold tracking-tight text-[#30243D]">
                    Welcome back
                  </h1>
                  <p className="text-sm text-[#675A72]">
                    Enter your credentials to continue your wellness journey.
                  </p>
                </div>

                {errorMessage && (
                  <div className="p-3.5 rounded-lg bg-[#EDE4FA] border border-[#E4DCEB] text-xs font-medium text-[#65449F]">
                    {errorMessage}
                  </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-[#30243D] block">
                      Email Address
                    </label>
                    <div className="relative">
                      <Mail className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#675A72]" />
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="name@example.com"
                        required
                        autoComplete="email"
                        className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-[#E4DCEB] bg-[#FAF8F5] text-sm text-[#30243D] placeholder:text-[#675A72]/60 focus:outline-none focus:border-[#7654B5] focus:bg-white transition-colors"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-semibold text-[#30243D]">
                        Password
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          setIsResetMode(true);
                          setResetSent(false);
                          setErrorMessage('');
                          setResetEmail(email);
                        }}
                        className="text-xs font-semibold text-[#7654B5] hover:text-[#65449F] hover:underline cursor-pointer"
                      >
                        Forgot Password?
                      </button>
                    </div>
                    <div className="relative">
                      <Lock className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#675A72]" />
                      <input
                        type={showPassword ? 'text' : 'password'}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••"
                        required
                        autoComplete="current-password"
                        className="w-full pl-10 pr-10 py-2.5 rounded-lg border border-[#E4DCEB] bg-[#FAF8F5] text-sm text-[#30243D] placeholder:text-[#675A72]/60 focus:outline-none focus:border-[#7654B5] focus:bg-white transition-colors"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        aria-label={
                          showPassword ? 'Hide password' : 'Show password'
                        }
                        className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#675A72] hover:text-[#30243D] cursor-pointer"
                      >
                        {showPassword ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={isLoading}
                    className="w-full py-3 rounded-lg bg-[#7654B5] text-white font-semibold text-sm hover:bg-[#65449F] transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                  >
                    {isLoading ? (
                      <span>Signing in...</span>
                    ) : (
                      <>
                        <span>Sign In</span>
                        <ArrowRight className="w-4 h-4" />
                      </>
                    )}
                  </button>
                </form>

                {/* Social Login Divider — single line centered between equal lines */}
                <div className="flex items-center gap-3">
                  <div className="flex-1 h-px bg-[#E4DCEB]" />
                  <span className="text-[11px] font-semibold text-[#675A72] uppercase tracking-wider whitespace-nowrap shrink-0">
                    OR CONTINUE WITH
                  </span>
                  <div className="flex-1 h-px bg-[#E4DCEB]" />
                </div>

                {/* Google Sign In Button — full width aligned with inputs */}
                <button
                  type="button"
                  disabled={isLoading}
                  onClick={async () => {
                    setErrorMessage('');
                    setIsLoading(true);
                    try {
                      const result = await signInWithGooglePopup();
                      await onLoginSuccess(result.user.email);
                    } catch (err) {
                      setErrorMessage(
                        err instanceof ApiError || err instanceof Error
                          ? err.message
                          : 'Unable to sign in with Google right now.',
                      );
                    } finally {
                      setIsLoading(false);
                    }
                  }}
                  className="w-full py-2.5 rounded-lg border border-[#E4DCEB] bg-white text-xs font-semibold text-[#30243D] hover:bg-[#FAF8F5] hover:border-[#C8B8D8] transition-colors flex items-center justify-center gap-2.5 cursor-pointer disabled:opacity-60"
                >
                  <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
                    <path
                      fill="#4285F4"
                      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                    />
                  </svg>
                  <span>Continue with Google</span>
                </button>

                <p className="text-center text-xs text-[#675A72]">
                  New to HerLytics?{' '}
                  <button
                    onClick={() => setScreen('signup')}
                    className="font-semibold text-[#7654B5] hover:text-[#65449F] hover:underline cursor-pointer"
                  >
                    Create Account
                  </button>
                </p>
              </>
            ) : (
              <div className="space-y-5">
                <button
                  onClick={() => {
                    setIsResetMode(false);
                    setErrorMessage('');
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#675A72] hover:text-[#7654B5] transition-colors cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Back to Sign In</span>
                </button>

                <div className="space-y-1.5">
                  <h2 className="text-2xl font-semibold text-[#30243D]">
                    Reset your password
                  </h2>
                  <p className="text-sm text-[#675A72]">
                    Enter your registered email and we&apos;ll send you reset
                    instructions.
                  </p>
                </div>

                {errorMessage && (
                  <div className="p-3.5 rounded-lg bg-[#EDE4FA] border border-[#E4DCEB] text-xs font-medium text-[#65449F]">
                    {errorMessage}
                  </div>
                )}

                {resetSent ? (
                  <div className="p-5 rounded-xl bg-[#EDE4FA] border border-[#E4DCEB] space-y-3 text-center">
                    <CheckCircle2 className="w-8 h-8 text-[#7654B5] mx-auto" />
                    <div className="space-y-1">
                      <h3 className="font-semibold text-sm text-[#30243D]">
                        Reset Link Dispatched
                      </h3>
                      <p className="text-xs text-[#675A72]">
                        If an account exists for <strong>{resetEmail}</strong>,
                        reset instructions have been sent.
                      </p>
                    </div>
                    <button
                      onClick={() => setIsResetMode(false)}
                      className="w-full py-2.5 rounded-lg bg-[#7654B5] text-white text-xs font-semibold hover:bg-[#65449F] transition-colors cursor-pointer"
                    >
                      Return to Sign In
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleResetSubmit} className="space-y-4">
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-[#30243D] block">
                        Email Address
                      </label>
                      <div className="relative">
                        <Mail className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#675A72]" />
                        <input
                          type="email"
                          value={resetEmail}
                          onChange={(e) => setResetEmail(e.target.value)}
                          placeholder="name@example.com"
                          required
                          className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-[#E4DCEB] bg-[#FAF8F5] text-sm text-[#30243D] focus:outline-none focus:border-[#7654B5] focus:bg-white"
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={isLoading}
                      className="w-full py-3 rounded-lg bg-[#7654B5] text-white font-semibold text-sm hover:bg-[#65449F] transition-colors cursor-pointer disabled:opacity-60"
                    >
                      {isLoading ? 'Sending link...' : 'Send Reset Link'}
                    </button>
                  </form>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
