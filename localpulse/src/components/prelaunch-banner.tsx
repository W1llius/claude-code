import { isPrelaunch } from "@/config/site";

export function PrelaunchBanner({ text }: { text: string }) {
  if (!isPrelaunch()) return null;
  return (
    <div role="note" className="no-print bg-mint px-4 py-2 text-center text-xs font-medium text-forest sm:text-sm">
      {text}
    </div>
  );
}
