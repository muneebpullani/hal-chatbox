import { type ClassValue, clsx } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/**
 * Extract the sent timestamp from FCM payload data
 * @param data FCM payload data object
 * @returns Date object representing when the message was sent, or current time if not available
 */
export function extractSentTimestamp(data?: Record<string, any>): Date {
  if (data?.['google.c.a.ts']) {
    // Convert from seconds to milliseconds
    return new Date(parseInt(data['google.c.a.ts']) * 1000);
  }
  return new Date();
}

/**
 * Convert a Date to FCM timestamp format (seconds since epoch)
 * @param date Date to convert
 * @returns String representation of seconds since epoch
 */
export function toFCMTimestamp(date: Date): string {
  return Math.floor(date.getTime() / 1000).toString();
}

/**
 * Generates initials from a name
 */
export function getInitials(name: string | undefined | null): string {
  if (!name || typeof name !== 'string') return '?';

  const trimmed = name.trim();
  if (trimmed.length === 0) return '?';

  const words = trimmed.split(/\s+/);
  if (words.length === 1) {
    // If there is only one word, use the first two letters of the name
    // to keep a two-letter avatar fallback (e.g., "Hal" -> "HA")
    const firstTwo = words[0].slice(0, 2).toUpperCase();
    return firstTwo;
  }

  return words
    .slice(0, 2)
    .map(word => word.charAt(0).toUpperCase())
    .join('');
}

/**
 * Generates a consistent color based on a string
 */
export function getAvatarColor(name: string | undefined | null): string {
  if (!name || typeof name !== 'string') return 'bg-gray-500';
  
  const colors = [
    'bg-red-500',
    'bg-blue-500', 
    'bg-green-500',
    'bg-yellow-500',
    'bg-purple-500',
    'bg-pink-500',
    'bg-indigo-500',
    'bg-teal-500',
    'bg-orange-500',
    'bg-cyan-500'
  ];
  
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  
  const index = Math.abs(hash) % colors.length;
  return colors[index];
}

/**
 * Gets avatar props for a message
 */
export function getAvatarProps(message: any, isOwnMessage: boolean) {
  if (isOwnMessage) {
    // User message - use user name
    const userName = message.sender || 'User';
    return {
      initials: getInitials(userName),
      color: getAvatarColor(userName),
      alt: userName
    };
  } else {
    // Response message - use sender name or default
    const senderName = message.sender || 'Assistant';
    return {
      initials: getInitials(senderName),
      color: getAvatarColor(senderName),
      alt: senderName
    };
  }
}
