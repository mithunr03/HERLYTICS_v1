import React from 'react';
import symbolImg from '../assets/herlytics-symbol.png';

interface IllustrationProps {
  type: 'hero' | 'login' | 'assessment' | 'peaceful' | 'cycle';
  className?: string;
}

export const Illustration: React.FC<IllustrationProps> = ({ type, className = '' }) => {
  if (type === 'login' || type === 'assessment') {
    return (
      <div className={`relative flex items-center justify-center py-2 ${className}`}>
        {/* Soft Ambient Radiance */}
        <div
          className="absolute w-56 h-56 rounded-full blur-2xl opacity-65 pointer-events-none"
          style={{ background: 'linear-gradient(135deg, #ffcbf2 0%, #deaaff 45%, #d0d1ff 75%, #c0fdff 100%)' }}
        />

        {/* Refined Wellness Showcase Plate */}
        <div className="relative z-10 w-full max-w-[280px] bg-white/90 backdrop-blur-md rounded-3xl border border-[#E4DCEB] p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-[#E4DCEB] pb-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-[#EDE4FA] border border-[#E4DCEB] p-1 flex items-center justify-center shrink-0">
                <img src={symbolImg} alt="HerLytics Mark" className="w-full h-full object-contain" />
              </div>
              <div>
                <p className="text-xs font-semibold text-[#30243D]">Daily Harmony</p>
                <p className="text-[10px] text-[#675A72]">Predictive Rhythm</p>
              </div>
            </div>
            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium bg-[#EDE4FA] text-[#65449F]">
              Balanced
            </span>
          </div>

          {/* Gentle Vitality Curves */}
          <div className="space-y-2.5">
            <div className="space-y-1">
              <div className="flex justify-between text-[11px] text-[#675A72]">
                <span>Hormonal Rhythm</span>
                <span className="font-semibold text-[#7654B5]">Follicular Phase</span>
              </div>
              <div className="w-full h-1.5 rounded-full bg-[#FAF8F5] overflow-hidden">
                <div
                  className="h-full w-3/4 rounded-full"
                  style={{ background: 'linear-gradient(135deg, #ffcbf2 0%, #deaaff 55%, #7654B5 100%)' }}
                />
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex justify-between text-[11px] text-[#675A72]">
                <span>Energy & Vitality</span>
                <span className="font-semibold text-[#7654B5]">Optimal</span>
              </div>
              <div className="w-full h-1.5 rounded-full bg-[#FAF8F5] overflow-hidden">
                <div className="h-full bg-[#C8B8D8] w-4/5 rounded-full" />
              </div>
            </div>
          </div>

          <div className="pt-1 flex items-center justify-between text-[10px] text-[#675A72]">
            <span>Empowered self-care</span>
            <span className="text-[#7654B5] font-medium">Updated daily</span>
          </div>
        </div>
      </div>
    );
  }

  if (type === 'hero' || type === 'peaceful') {
    return (
      <div className={`relative flex items-center justify-center ${className}`}>
        {/* Soft Organic Ambient Background Circles */}
        <div
          className="absolute w-72 h-72 rounded-full blur-2xl opacity-65 pointer-events-none"
          style={{ background: 'linear-gradient(135deg, #ffcbf2 0%, #deaaff 45%, #d0d1ff 75%, #c0fdff 100%)' }}
        />

        {/* Abstract Female Silhouette SVG */}
        <svg
          viewBox="0 0 400 400"
          className="relative z-10 w-full max-w-[340px] drop-shadow-xs"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M200 40C270 40 330 100 330 180C330 260 250 330 200 360C150 330 70 260 70 180C70 100 130 40 200 40Z"
            fill="url(#petalGrad)"
            opacity="0.85"
          />
          <path
            d="M190 120C190 105 200 95 215 95C230 95 240 105 240 120C240 135 228 145 215 145C200 145 190 135 190 120Z"
            fill="#7654B5"
            opacity="0.9"
          />
          <path
            d="M170 280C170 230 185 190 205 160C210 152 225 152 230 162C245 192 255 235 255 280C225 290 195 290 170 280Z"
            fill="#DEAAFF"
            opacity="0.92"
          />
          <path
            d="M130 220C100 210 90 170 110 140C125 165 140 190 130 220Z"
            fill="#C0FDFF"
            opacity="0.88"
          />
          <path
            d="M270 220C300 210 310 170 290 140C275 165 260 190 270 220Z"
            fill="#D0D1FF"
            opacity="0.88"
          />
          <circle cx="200" cy="70" r="5" fill="#FFCBF2" />
          <circle cx="120" cy="110" r="4" fill="#D8BBFF" />
          <circle cx="280" cy="110" r="4" fill="#C8E7FF" />
          <circle cx="200" cy="310" r="6" fill="#F3C4FB" />

          <defs>
            <linearGradient id="petalGrad" x1="70" y1="40" x2="330" y2="360" gradientUnits="userSpaceOnUse">
              <stop stopColor="#FFCBF2" stopOpacity="0.45" />
              <stop offset="0.45" stopColor="#DEAAFF" stopOpacity="0.35" />
              <stop offset="0.75" stopColor="#D0D1FF" stopOpacity="0.35" />
              <stop offset="1" stopColor="#C0FDFF" stopOpacity="0.45" />
            </linearGradient>
          </defs>
        </svg>
      </div>
    );
  }

  return (
    <div className={`relative flex items-center justify-center ${className}`}>
      <div className="w-24 h-24 rounded-2xl bg-[#EDE4FA] border border-[#E4DCEB] p-3 flex items-center justify-center shadow-2xs">
        <img src={symbolImg} alt="HerLytics Emblem" className="w-full h-full object-contain" />
      </div>
    </div>
  );
};
