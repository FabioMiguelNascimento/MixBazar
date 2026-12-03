"use client";

import * as React from "react";
import { Radio as RadioPrimitive } from "@base-ui/react/radio";
import { RadioGroup as RadioGroupPrimitive } from "@base-ui/react/radio-group";
import { cn } from "cn";

function RadioGroup<Value = unknown>({
  className,
  ...props
}: React.ComponentProps<typeof RadioGroupPrimitive<Value>>) {
  return (
    <RadioGroupPrimitive
      data-slot="radio-group"
      className={cn("grid gap-2", className)}
      {...props}
    />
  );
}

function RadioGroupItem({ className, ...props }: React.ComponentProps<typeof RadioPrimitive.Root>) {
  return (
    <RadioPrimitive.Root
      data-slot="radio-group-item"
      className={cn(
        "relative inline-flex size-4 shrink-0 items-center justify-center rounded-full border border-pine/40 text-jungle outline-none transition focus-visible:ring-2 focus-visible:ring-jungle/40 data-checked:border-jungle",
        className,
      )}
      {...props}
    >
      <RadioPrimitive.Indicator className="size-2 rounded-full bg-jungle" />
    </RadioPrimitive.Root>
  );
}

export { RadioGroup, RadioGroupItem };
