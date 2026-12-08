import React, { useState } from 'react';
import { AppScreen } from '../types';
import { BrandLogo } from './BrandLogo';
import { Illustration } from './Illustration';
import { ApiError, authApi } from '../lib/api';
import { Lock, Mail, User, ArrowRight, CheckCircle2 } from 'lucide-react';

interface SignupPageProps {
  setScreen: (screen: AppScreen) => void;
  onSignupSuccess: (name: string, email: string) => void;
}

export const SignupPage: React.FC<SignupPageProps> = ({
  setScreen,
  onSignupSuccess,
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
    <div className="min-h-[calc(100vh-96px)] flex items-center justify-center p-4 sm:p-6 lg:p-10 bg-[#FAF8F6]">
      <div className="w-full max-w-5xl rounded-xl bg-white border border-[#E9E1E3] shadow-xs overflow-hidden grid grid-cols-1 lg:grid-cols-12 min-h-[580px]">
        {/* Left Column Branding */}
        <div className="lg:col-span-5 bg-[#FAF8F6] p-8 sm:p-10 flex flex-col justify-between gap-6 border-b lg:border-b-0 lg:border-r border-[#E9E1E3]">
          <div>
            <BrandLogo variant="horizontal" size="md" />
          </div>

          <div className="py-2 flex items-center justify-center">
            <Illustration
              type="peaceful"
              className="w-full max-w-[200px] mx-auto"
            />
          </div>

          <div className="space-y-3 pt-4 border-t border-[#E9E1E3]">
            <h2 className="text-xl font-semibold text-[#292329]">
              Welcome to HerLytics
            </h2>
            <p className="text-xs sm:text-sm text-[#6E6269] leading-relaxed">
              We believe wellness begins by tuning in to your natural rhythm
              and receiving clear, personalized guidance.
            </p>
            <div className="space-y-2 pt-1 text-xs text-[#292329]">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#8B3A56] shrink-0" />
                <span>Personalized health baseline assessment</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#8B3A56] shrink-0" />
                <span>Private &amp; encrypted wellness journal</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column Registration Form */}
        <div className="lg:col-span-7 p-8 sm:p-10 lg:p-12 flex flex-col justify-center bg-white">
          <div className="w-full max-w-md mx-auto space-y-6">
            <div className="space-y-1.5">
              <h1 className="text-2xl font-semibold tracking-tight text-[#292329]">
                Begin your wellness journey
              </h1>
              <p className="text-sm text-[#6E6269]">
                A few quick details help us personalize your daily insights.
              </p>
            </div>

            {errorMessage && (
              <div className="p-3.5 rounded-lg bg-[#F7E9EE] border border-[#E9E1E3] text-xs font-medium text-[#6F2D45]">
                {errorMessage}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#292329] block">
                  Your Preferred Name
                </label>
                <div className="relative">
                  <User className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#6E6269]" />
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Anya Patel"
                    required
                    autoComplete="name"
                    className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-[#E9E1E3] bg-[#FAF8F6] text-sm text-[#292329] placeholder:text-[#6E6269]/60 focus:outline-none focus:border-[#8B3A56] focus:bg-white transition-colors"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#292329] block">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#6E6269]" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@example.com"
                    required
                    autoComplete="email"
                    className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-[#E9E1E3] bg-[#FAF8F6] text-sm text-[#292329] placeholder:text-[#6E6269]/60 focus:outline-none focus:border-[#8B3A56] focus:bg-white transition-colors"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-[#292329] block">
                    Password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#6E6269]" />
                    <input
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Min 8 characters"
                      required
                      autoComplete="new-password"
                      className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-[#E9E1E3] bg-[#FAF8F6] text-sm text-[#292329] placeholder:text-[#6E6269]/60 focus:outline-none focus:border-[#8B3A56] focus:bg-white transition-colors"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-[#292329] block">
                    Confirm Password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#6E6269]" />
                    <input
                      type="password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Repeat password"
                      required
                      autoComplete="new-password"
                      className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-[#E9E1E3] bg-[#FAF8F6] text-sm text-[#292329] placeholder:text-[#6E6269]/60 focus:outline-none focus:border-[#8B3A56] focus:bg-white transition-colors"
                    />
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-3 rounded-lg bg-[#8B3A56] text-white font-semibold text-sm hover:bg-[#6F2D45] transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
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

            <p className="text-center text-xs text-[#6E6269]">
              Already have an account?{' '}
              <button
                onClick={() => setScreen('login')}
                className="font-semibold text-[#8B3A56] hover:text-[#6F2D45] hover:underline cursor-pointer"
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
