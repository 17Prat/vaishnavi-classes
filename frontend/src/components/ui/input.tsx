"use client";

import * as React from "react";
import { TextInput as AstryxTextInput } from "@astryxdesign/core/TextInput";
import { cn } from "@/lib/utils";

export type InputProps = React.InputHTMLAttributes<HTMLInputElement>;

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type, style, ...props }, ref) => {
    return (
      <AstryxTextInput
        ref={ref as any}
        type={type as any}
        style={{ backgroundColor: "#ffffff", color: "#0f172a", ...style }}
        className={cn(
          "flex h-10 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:cursor-not-allowed disabled:opacity-50",
          className
        )}
        {...(props as any)}
      />
    );
  }
);
Input.displayName = "Input";

export { Input };
