const uuid = "[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}";
const routes: [string, RegExp][] = [
  ["GET", /^categories$/],
  ["GET|POST", /^seller\/products$/],
  ["GET|PATCH", /^seller\/products\/[1-9]\d*$/],
  ["POST", /^seller\/products\/[1-9]\d*\/(publish|archive|assets)$/],
  ["PATCH|DELETE", /^seller\/products\/[1-9]\d*\/assets\/[1-9]\d*$/],
  ["POST", /^assets\/[1-9]\d*\/access$/],
  ["GET", /^assets$/],
  ["POST", /^assets\/initiate$/],
  ["GET|DELETE", new RegExp(`^assets/${uuid}$`)],
  ["POST", new RegExp(`^assets/${uuid}/complete$`)],
  ["GET", new RegExp(`^assets/${uuid}/access$`)],
];
export function allowedSellerRoute(method: string, path: string) {
  return routes.some(([methods, pattern]) => methods.split("|").includes(method) && pattern.test(path));
}
export const uploadFormats: Record<string, { mime: string; max: number }> = {
  jpg: { mime: "image/jpeg", max: 5 }, jpeg: { mime: "image/jpeg", max: 5 }, png: { mime: "image/png", max: 5 }, webp: { mime: "image/webp", max: 5 },
  txt: { mime: "text/plain", max: 5 }, pdf: { mime: "application/pdf", max: 50 }, mp3: { mime: "audio/mpeg", max: 30 }, mp4: { mime: "video/mp4", max: 200 }, zip: { mime: "application/zip", max: 100 },
};
export function fileFormat(name: string) { return uploadFormats[name.split(".").pop()?.toLowerCase() ?? ""]; }
export function validateAssetFile(file: { name: string; size: number }) {
  const format = fileFormat(file.name);
  if (!format) return "Choose a JPG, PNG, WebP, TXT, PDF, MP3, MP4, or ZIP file.";
  if (!file.size) return "This file is empty. Choose a file with content.";
  if (file.size > format.max * 1024 * 1024) return `This file exceeds the ${format.max} MB limit for its format.`;
  return null;
}
export function formatBytes(value: number) {
  return value < 1024 * 1024 ? `${Math.max(1, Math.ceil(value / 1024))} KB` : `${(value / (1024 * 1024)).toFixed(1)} MB`;
}
