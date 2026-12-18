import { cn } from "@/lib/utils";

type Props = {
  id: string;
  label?: string;
  note?: string;
  className?: string;
  children: React.ReactNode;
};

// Every section fills the window and shares one rhythm: label, name, one line, then the detail at the foot.
export const Section = ({ id, label, note, className, children }: Props) => (
  <section
    id={id}
    aria-labelledby={label && `${id}-label`}
    className={cn(
      "flex min-h-svh snap-start snap-always flex-col px-(--gutter) pt-[calc(var(--bar)+1.25rem)] pb-7 sm:pt-[calc(var(--bar)+1.75rem)] sm:pb-9 side:pt-8.5 side:pr-(--gutter) side:pb-10 side:pl-0",
      className,
    )}
  >
    {label && (
      <div className="mb-[clamp(0.875rem,2.6svh,1.75rem)] flex justify-between gap-6">
        <h2 id={`${id}-label`} className="font-semibold">
          {label}
        </h2>
        {note && <p className="text-soft">{note}</p>}
      </div>
    )}
    {children}
  </section>
);

/** One line at lead size: the first part carries the point, and the rest is quieter. */
export const Lead = ({
  point,
  children,
}: {
  point: string;
  children: React.ReactNode;
}) => (
  <p className="mt-2 max-w-[32em] text-lead">
    {point} <span className="text-soft">{children}</span>
  </p>
);

/** Ruled rows that sit at the foot of a section. */
export const Rows = ({ children }: { children: React.ReactNode }) => (
  <div className="mt-auto pt-6">
    <ul className="divide-y divide-line border-y border-line">{children}</ul>
  </div>
);
