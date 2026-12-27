import { useEffect } from 'react';

export function formatPhp(amount: number): string {
  return `₱${Math.round(amount).toLocaleString('en-PH')}`;
}

export function generateCode(prefix: string): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 6; i++) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return `${prefix}-${suffix}`;
}

export function usePageMeta(title: string, description: string): void {
  useEffect(() => {
    document.title = `${title} | Sali Argao Boardriding and Adventures Inc.`;
    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) {
      metaDesc.setAttribute('content', description);
    }
    const ogTitle = document.querySelector('meta[property="og:title"]');
    if (ogTitle) {
      ogTitle.setAttribute('content', `${title} | SABAI`);
    }
    const ogDesc = document.querySelector('meta[property="og:description"]');
    if (ogDesc) {
      ogDesc.setAttribute('content', description);
    }
  }, [title, description]);
}

export const PACKAGE_MULTIPLIERS: Record<string, number> = {
  'Standard Session': 1,
  'With Equipment Rental': 1.25,
  'Private Coaching': 1.75,
  'Group Adventure Pack': 0.9,
};
