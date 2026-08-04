import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/**
 * Merges Tailwind classes, letting a caller's class override a component's
 * default without specificity fights (twMerge resolves conflicting
 * utilities in favour of the last one).
 */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}
