
export const resolveAssetUrl = (value?: string): string => {
  if (!value) return "";
  if (/^https?:\/\//i.test(value)) return value;
  return `${process.env.UPLOADS_URL}${value.startsWith("/") ? value : `/${value}`}`;
};