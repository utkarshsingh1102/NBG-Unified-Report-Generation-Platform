export interface AppEntry {
  key: string;
  name: string;
  description: string;
  accent: string;
  mode: "proxy" | "link";
  prefix?: string;
  href: string;
  target: string;
  apiTarget?: string;
  healthUrl: string;
}

export const APPS: AppEntry[];
