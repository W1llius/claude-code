import { cn } from "@/lib/utils";

export function Section({ id, className, children, tone = "white" }: { id?: string; className?: string; children: React.ReactNode; tone?: "white" | "surface" | "dark" }) {
  return (
    <section
      id={id}
      className={cn("py-20 sm:py-24", tone === "surface" && "bg-surface", tone === "dark" && "bg-forest text-white", className)}
    >
      <div className="container-page">{children}</div>
    </section>
  );
}

export function SectionHeading({ title, subtitle, eyebrow, center = false, light = false }: { title: string; subtitle?: string; eyebrow?: string; center?: boolean; light?: boolean }) {
  return (
    <div className={cn("max-w-2xl", center && "mx-auto text-center")}>
      {eyebrow && <p className={cn("mb-3 text-sm font-medium", light ? "text-mint" : "text-forest/60")}>{eyebrow}</p>}
      <h2 className={cn("text-3xl font-semibold tracking-tight sm:text-[2.1rem] sm:leading-tight", light ? "text-white" : "text-forest")}>{title}</h2>
      {subtitle && <p className={cn("mt-4 text-base leading-7", light ? "text-white/70" : "text-muted")}>{subtitle}</p>}
    </div>
  );
}

export function PageHero({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div className="border-b border-line bg-surface">
      <div className="container-page py-16 sm:py-20">
        <h1 className="max-w-3xl text-4xl font-semibold tracking-tight sm:text-5xl">{title}</h1>
        {subtitle && <p className="mt-5 max-w-2xl text-lg leading-8 text-muted">{subtitle}</p>}
      </div>
    </div>
  );
}
