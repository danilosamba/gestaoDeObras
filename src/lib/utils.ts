import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function cleanData(obj: any) {
  if (!obj) return obj;
  const newObj = { ...obj };
  for (const key in newObj) {
    if (typeof newObj[key] === 'string') {
      let val = newObj[key].trim();
      // Remove extra quotes if present (some PHP JSON encoding issues)
      if (val.startsWith('"') && val.endsWith('"')) {
        try {
          const parsed = JSON.parse(val);
          if (typeof parsed === 'string') val = parsed;
        } catch (e) {}
      }
      // Ensure Base64 prefix for logos
      if (key.includes('logo') && val && !val.startsWith('data:') && !val.startsWith('http') && !val.startsWith('/')) {
        val = `data:image/png;base64,${val}`;
      }
      newObj[key] = val;
    }
  }
  return newObj;
}
