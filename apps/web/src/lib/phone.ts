/** The register box shows a fixed GH +233, so a local "024 418 7702" is sent as "+233244187702". */
export function withCountryCode(raw: string): string {
  const value = raw.trim();
  if (value.startsWith('+')) return value.replace(/[\s-]/g, '');
  return `+233${value.replace(/\D/g, '').replace(/^0/, '')}`;
}
