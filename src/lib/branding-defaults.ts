export const defaults = { name: 'Nexa-IT-Assets', color: '#2866e8', logoUrl: null as string | null };

export function readablePrimary(color: string) {
  if (!/^#[0-9a-f]{6}$/i.test(color)) return false;
  const channels = color.slice(1).match(/../g)!.map(channel => parseInt(channel, 16) / 255);
  const [r, g, b] = channels.map(v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  return 1.05 / (0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05) >= 4.5;
}

