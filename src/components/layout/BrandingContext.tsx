'use client';

import { createContext, useContext, type ReactNode } from 'react';
import { defaults } from '@/lib/branding-defaults';

const Branding = createContext(defaults);
export const useBranding = () => useContext(Branding);

export default function BrandingProvider({ branding, children }: { branding: typeof defaults; children: ReactNode }) {
  return <Branding.Provider value={branding}>{children}</Branding.Provider>;
}

export function BrandMark({ name, logoUrl, color }: typeof defaults) {
  return logoUrl
    ? <img src={logoUrl} alt="" width={38} height={38} className="h-[38px] w-[38px] shrink-0 object-contain" />
    : <span aria-hidden="true" style={{ backgroundColor: color }} className="grid h-[38px] w-[38px] shrink-0 place-items-center rounded-[11px] text-lg font-bold text-white">{name.charAt(0).toUpperCase()}</span>;
}

