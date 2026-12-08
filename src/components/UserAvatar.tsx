import React, { useState } from 'react';
import { User } from 'lucide-react';

interface UserAvatarProps {
  name?: string;
  avatarUrl?: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const sizeClasses = {
  sm: 'w-7 h-7 text-[11px]',
  md: 'w-9 h-9 text-xs',
  lg: 'w-16 h-16 text-lg',
};

function getInitials(name?: string): string {
  if (!name) return '';
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return '';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export const UserAvatar: React.FC<UserAvatarProps> = ({
  name,
  avatarUrl,
  size = 'sm',
  className = '',
}) => {
  const [imgError, setImgError] = useState(false);
  const initials = getInitials(name);
  const showImage = Boolean(avatarUrl && !imgError);

  if (showImage) {
    return (
      <img
        src={avatarUrl}
        alt={name ? `${name} profile photo` : 'User profile photo'}
        onError={() => setImgError(true)}
        className={`rounded-lg object-cover border border-[#E9E1E3] shrink-0 ${sizeClasses[size]} ${className}`}
      />
    );
  }

  return (
    <div
      aria-label={name ? `${name} avatar` : 'User avatar'}
      className={`rounded-lg bg-[#F7E9EE] text-[#6F2D45] border border-[#E9E1E3] font-semibold flex items-center justify-center shrink-0 select-none ${sizeClasses[size]} ${className}`}
    >
      {initials || <User className={size === 'lg' ? 'w-7 h-7' : 'w-4 h-4'} />}
    </div>
  );
};
