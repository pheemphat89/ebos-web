import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/**
 * Merges Tailwind class strings safely, resolving conflicts (e.g.
 * "px-2" vs "px-4") in favor of the last one applied. Standard shadcn/ui
 * convention — every component in src/components/ui uses this.
 */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}
