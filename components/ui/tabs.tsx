"use client";

import * as TabsPrimitive from "@radix-ui/react-tabs";

import { cn } from "@/lib/utils";

export const Tabs = TabsPrimitive.Root;

export const TabsList = ({
  className,
  ...props
}: React.ComponentProps<typeof TabsPrimitive.List>) => (
  <TabsPrimitive.List className={cn("flex gap-5", className)} {...props} />
);

export const TabsTrigger = ({
  className,
  ...props
}: React.ComponentProps<typeof TabsPrimitive.Trigger>) => (
  <TabsPrimitive.Trigger
    className={cn(
      "cursor-pointer border-b-[3px] border-transparent py-2 text-soft hover:text-ink data-[state=active]:border-current data-[state=active]:font-semibold data-[state=active]:text-ink",
      className,
    )}
    {...props}
  />
);

export const TabsContent = TabsPrimitive.Content;
