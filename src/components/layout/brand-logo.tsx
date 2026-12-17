import Image from "next/image";
import { cn } from "@/lib/utils";

interface BrandLogoProps {
  size?: "sm" | "md" | "lg";
  className?: string;
}

const SIZE_MAP = {
  sm: { box: "h-7 w-7 rounded-md", px: 28 },
  md: { box: "h-8 w-8 rounded-lg", px: 32 },
  lg: { box: "h-9 w-9 rounded-lg", px: 36 },
} as const;

export function BrandLogo({ size = "md", className }: BrandLogoProps) {
  const { box, px } = SIZE_MAP[size];
  return (
    <span
      className={cn(
        "border-border/50 inline-flex shrink-0 items-center justify-center overflow-hidden border bg-white p-0.5 shadow-xs",
        box,
        className
      )}
    >
      <Image
        src="/tokenwise-logo.png"
        alt="TokenWise logo"
        width={px}
        height={px}
        className="h-full w-full object-contain"
        priority
      />
    </span>
  );
}
