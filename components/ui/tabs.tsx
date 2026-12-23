"use client";

import * as TabsPrimitive from "@radix-ui/react-tabs";

export const Tabs = TabsPrimitive.Root;

export const TabsList = (
  props: React.ComponentProps<typeof TabsPrimitive.List>,
) => <TabsPrimitive.List className="flex gap-5" {...props} />;

export const TabsTrigger = (
  props: React.ComponentProps<typeof TabsPrimitive.Trigger>,
) => (
  <TabsPrimitive.Trigger
    className="cursor-pointer border-b-[3px] border-transparent py-2 text-soft hover:text-ink data-[state=active]:border-current data-[state=active]:font-semibold data-[state=active]:text-ink"
    {...props}
  />
);

export const TabsContent = TabsPrimitive.Content;
