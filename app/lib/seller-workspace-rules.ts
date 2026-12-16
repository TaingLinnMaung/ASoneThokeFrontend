const uuid = "[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}";
const routes: [string, RegExp][] = [
  ["GET", /^categories$/],
  ["GET", /^upload-rules$/],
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
  return routes.some(
    ([methods, pattern]) => methods.split("|").includes(method) && pattern.test(path),
  );
}
export const multipartLimit = 260 * 1024 * 1024;

export type UploadFormats = Record<
  string,
  { type: string; extensions: string[]; max_bytes: number }
>;

export function productFormats(formats: UploadFormats): UploadFormats {
  // Leave room for form fields and multipart headers at the workspace proxy.
  return Object.fromEntries(Object.entries(formats).map(([mime, rule]) => [
    mime, { ...rule, max_bytes: Math.min(rule.max_bytes, multipartLimit - 65536) },
  ]));
}

export function fileFormat(name: string, formats: UploadFormats) {
  const extension = name.slice(name.lastIndexOf(".") + 1).toLowerCase();
  if (!name.includes(".")) return;
  for (const [mime, format] of Object.entries(formats)) {
    if (format.extensions.includes(extension)) return { ...format, mime };
  }
}
function limitLabel(bytes: number) {
  return bytes % 1048576 === 0
    ? bytes / 1048576 + " MiB"
    : bytes.toLocaleString("en-US") + " bytes";
}
export function uploadOptions(formats: UploadFormats) {
  const values = Object.values(formats);
  return {
    accept: values.flatMap((value) => value.extensions.map((ext) => "." + ext)).join(","),
    description: values
      .map((value) => value.extensions.join("/").toUpperCase() + " " + limitLabel(value.max_bytes))
      .join(" · "),
  };
}
export function validateAssetFile(file: { name: string; size: number }, formats: UploadFormats) {
  const format = fileFormat(file.name, formats);
  if (!format) return "Choose a supported file format.";
  if (!file.size) return "This file is empty. Choose a file with content.";
  if (file.size > format.max_bytes)
    return "This file exceeds the " + limitLabel(format.max_bytes) + " limit for its format.";
  return null;
}
export function formatBytes(value: number) {
  return value < 1024 * 1024
    ? `${Math.max(1, Math.ceil(value / 1024))} KB`
    : `${(value / (1024 * 1024)).toFixed(1)} MB`;
}
