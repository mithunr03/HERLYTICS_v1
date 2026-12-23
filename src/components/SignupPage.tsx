import React, { useState } from 'react';
import { AppScreen } from '../types';
import { BrandLogo } from './BrandLogo';
import { Illustration } from './Illustration';
import { ApiError, authApi } from '../lib/api';
import { signInWithGooglePopup } from '../utils/googleAuth';
import { Lock, Mail, User, ArrowRight, CheckCircle2 } from 'lucide-react';

interface SignupPageProps {
  setScreen: (screen: AppScreen) => void;
  onSignupSuccess: (name: string, email: string) => void;
  onGoogleSuccess?: (email: string) => void | Promise<void>;
}

export const SignupPage: React.FC<SignupPageProps> = ({
  setScreen,
  onSignupSuccess,
  onGoogleSuccess,
}) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    if (!name.trim()) {
      setErrorMessage(
        'Please share your preferred name so we can address you warmly.',
      );
      return;
    }
    if (!email || !email.includes('@')) {
      setErrorMessage('Please enter a valid email address.');
      return;
    }
    if (!password || password.length < 8) {
      setErrorMessage('Password should be at least 8 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setErrorMessage('Passwords do not match. Please double check.');
      return;
    }

    setIsLoading(true);
    try {
      await authApi.register({
        name: name.trim(),
        email: email.trim(),
        password,
      });
      await authApi.login({ email: email.trim(), password });
      onSignupSuccess(name.trim(), email.trim());
      setScreen('onboarding');
    } catch (err) {
      setErrorMessage(
        err instanceof ApiError
          ? err.message
          : 'Unable to create your account right now. Please try again.',
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-96px)] flex items-center justify-center p-4 sm:p-6 bg-[#FAF8F5]">
      <div className="w-full max-w-5xl rounded-[12px] bg-white border border-[#E4DCEB] overflow-hidden grid grid-cols-1 lg:grid-cols-12 min-h-[580px]">
        {/* Left Column Branding */}
        <div className="lg:col-span-5 bg-[#FAF8F5] p-8 sm:p-10 flex flex-col justify-between gap-6 border-b lg:border-b-0 lg:border-r border-[#E4DCEB]">
          <div>
            <BrandLogo variant="horizontal" size="md" />
          </div>

          <div className="py-2 flex items-center justify-center">
            <Illustration
              type="peaceful"
              className="w-full max-w-[200px] mx-auto"
            />
          </div>

          <div className="space-y-3 pt-4 border-t border-[#E4DCEB]">
            <h2 className="text-xl font-semibold text-[#30243D]">
              Welcome to HerLytics
            </h2>
            <p className="text-xs sm:text-sm text-[#675A72] leading-relaxed">
              We believe wellness begins by tuning in to your natural rhythm
              and receiving clear, personalized guidance.
            </p>
            <div className="space-y-2 pt-1 text-xs text-[#30243D]">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#7654B5] shrink-0" />
                <span>Personalized health baseline assessment</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#7654B5] shrink-0" />
                <span>Private &amp; encrypted wellness journal</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column Registration Form */}
        <div className="lg:col-span-7 p-8 sm:p-10 lg:p-12 flex flex-col justify-center bg-white">
          <div className="w-full max-w-md mx-auto space-y-6">
            <div className="space-y-1.5">
              <h1 className="text-2xl font-semibold tracking-tight text-[#30243D]">
                Begin your wellness journey
              </h1>
              <p className="text-sm text-[#675A72]">
                A few quick details help us personalize your daily insights.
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
                  Your Preferred Name
                </label>
                <div className="relative">
                  <User className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#675A72]" />
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Anya Patel"
                    required
                    autoComplete="name"
                    className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-[#E4DCEB] bg-[#FAF8F5] text-sm text-[#30243D] placeholder:text-[#675A72]/60 focus:outline-none focus:border-[#7654B5] focus:bg-white transition-colors"
                  />
                </div>
              </div>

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

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-[#30243D] block">
                    Password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#675A72]" />
                    <input
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Min 8 characters"
                      required
                      autoComplete="new-password"
                      className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-[#E4DCEB] bg-[#FAF8F5] text-sm text-[#30243D] placeholder:text-[#675A72]/60 focus:outline-none focus:border-[#7654B5] focus:bg-white transition-colors"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-[#30243D] block">
                    Confirm Password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#675A72]" />
                    <input
                      type="password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Repeat password"
                      required
                      autoComplete="new-password"
                      className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-[#E4DCEB] bg-[#FAF8F5] text-sm text-[#30243D] placeholder:text-[#675A72]/60 focus:outline-none focus:border-[#7654B5] focus:bg-white transition-colors"
                    />
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-3 rounded-lg bg-[#7654B5] text-white font-semibold text-sm hover:bg-[#65449F] transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                {isLoading ? (
                  <span>Creating your account...</span>
                ) : (
                  <>
                    <span>Continue to Onboarding</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>

            {/* Social Login Divider */}
            <div className="flex items-center gap-3">
              <div className="flex-1 h-px bg-[#E4DCEB]" />
              <span className="text-[11px] font-semibold text-[#675A72] uppercase tracking-wider whitespace-nowrap shrink-0">
                OR CONTINUE WITH
              </span>
              <div className="flex-1 h-px bg-[#E4DCEB]" />
            </div>

            {/* Continue with Google Button */}
            <button
              type="button"
              disabled={isLoading}
              onClick={async () => {
                setErrorMessage('');
                setIsLoading(true);
                try {
                  const result = await signInWithGooglePopup();
                  if (onGoogleSuccess) {
                    await onGoogleSuccess(result.user.email);
                  } else {
                    onSignupSuccess(result.user.name, result.user.email);
                    setScreen('onboarding');
                  }
                } catch (err) {
                  setErrorMessage(
                    err instanceof ApiError || err instanceof Error
                      ? err.message
                      : 'Unable to sign up with Google right now.',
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
              Already have an account?{' '}
              <button
                onClick={() => setScreen('login')}
                className="font-semibold text-[#7654B5] hover:text-[#65449F] hover:underline cursor-pointer"
              >
                Sign In
              </button>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
