export const formatAddress = (addrString?: string): string => {
  if (!addrString) return "";
  try {
    const parsed = JSON.parse(addrString);
    const addr = parsed.addr || parsed;
    const { bno, st, loc, locality, dst, stcd, pncd } = addr;
    return [bno, st, loc, locality, dst, stcd, pncd].filter(Boolean).join(", ");
  } catch {
    return addrString;
  }
};