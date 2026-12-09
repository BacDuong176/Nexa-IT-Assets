'use client';

import { useEffect, useState } from 'react';

interface Summary {
  totalAssets: number;
  availableAssets: number;
  inUseAssets: number;
  underMaintenanceAssets: number;
  brokenAssets: number;
  licenseSeats: number;
  usedLicenseSeats: number;
  softwareCount: number;
  licensesExpiringSoon: { id: string }[];
}

export default function useInventorySummary() {
  const [summary, setSummary] = useState<Summary>();
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch('/api/dashboard/stats', { signal: controller.signal });
        if (response.ok) setSummary(await response.json());
      } catch (error) {
        if (!controller.signal.aborted) console.error('Không thể tải số liệu tổng quan', error);
      }
    }
    void load();
    return () => controller.abort();
  }, [revision]);

  return { summary, refreshSummary: () => setRevision((current) => current + 1) };
}
