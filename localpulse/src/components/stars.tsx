import { Star } from "lucide-react";

export function Stars({ rating, size = "size-4" }: { rating: number; size?: string }) {
  return (
    <span className="inline-flex" role="img" aria-label={`${rating}/5`}>
      {Array.from({ length: 5 }).map((_, i) => (
        <Star key={i} className={`${size} ${i < rating ? "fill-forest text-forest" : "text-line"}`} aria-hidden />
      ))}
    </span>
  );
}
