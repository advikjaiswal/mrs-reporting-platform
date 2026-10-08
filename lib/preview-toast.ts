import { toast } from "sonner";

/** Consistent response for buttons that look real but have no backend in this preview build. */
export function previewToast(action: string) {
  toast(action, { description: "Not available in this preview build." });
}
