import type { SoftwareLicense } from '@prisma/client';

export function publicLicense({ id, softwareName, vendor, seatsTotal, seatsUsed, purchaseDate, expirationDate, status, notes }: SoftwareLicense) {
  return { id, softwareName, vendor, seatsTotal, seatsUsed, purchaseDate, expirationDate, status, notes };
}

