import { skills } from "@/lib/data";

const Stack = () => (
  <dl className="divide-border flex flex-col divide-y">
    {skills.map((group) => (
      <div
        key={group.category}
        className="grid gap-x-6 gap-y-2 py-4 first:pt-0 sm:grid-cols-[9.5rem_minmax(0,1fr)]"
      >
        <dt className="text-muted-foreground pt-1 font-mono text-[11px] tracking-[0.12em] uppercase">
          {group.category}
        </dt>
        <dd className="flex flex-wrap gap-x-4 gap-y-1">
          {group.items.map((item) => (
            <span key={item}>{item}</span>
          ))}
        </dd>
      </div>
    ))}
  </dl>
);
export default Stack;
