import { getInitials } from '@/lib/format';

export interface AvatarProps {
  name?: string | null;
  size?: 'sm' | 'lg';
  className?: string;
}

export function Avatar({ name, size = 'sm', className = '' }: AvatarProps) {
  const initials = getInitials(name);
  const sizeClasses = size === 'lg' ? 'w-16 h-16 text-xl' : 'w-9 h-9 text-xs';

  return (
    <div
      className={`rounded-full bg-gray-300 text-gray-800 font-medium inline-flex items-center justify-center shrink-0 select-none ${sizeClasses} ${className}`}
    >
      {initials}
    </div>
  );
}
