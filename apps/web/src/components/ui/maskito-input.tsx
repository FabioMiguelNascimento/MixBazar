"use client";

import type { MaskitoOptions } from "@maskito/core";
import { useMaskito } from "@maskito/react";
import { Input, type InputProps } from "./input";

export function MaskitoInput({ options, ...props }: InputProps & { options: MaskitoOptions }) {
  const maskitoRef = useMaskito({ options });

  return <Input ref={maskitoRef} {...props} />;
}
