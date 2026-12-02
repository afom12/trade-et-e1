import React from "react";
import Image from "next/image";

export interface BrandIconProps {
  className?: string;
  size?: number;
}

export function TradeEthiopiaLogo({ className = "h-8 w-8 sm:h-9 sm:w-9", size = 36 }: BrandIconProps) {
  return (
    <Image
      src="/icons/trade-ethiopia-logo.png"
      alt="TradeEthiopia Logo"
      width={size}
      height={size}
      className={`object-contain shrink-0 transition-transform duration-200 group-hover:scale-105 ${className}`}
      priority
    />
  );
}

export function TesbinnIcon({ className = "h-6 w-6", size = 28 }: BrandIconProps) {
  return (
    <Image
      src="/icons/tesbinn.png"
      alt="TESBINN Training"
      width={size}
      height={size}
      className={`object-contain ${className}`}
      priority
    />
  );
}

export function BunaTaleIcon({ className = "h-6 w-6", size = 28 }: BrandIconProps) {
  return (
    <Image
      src="/icons/bunatale.png"
      alt="BunaTale Coffee"
      width={size}
      height={size}
      className={`object-contain ${className}`}
      priority
    />
  );
}

export function TradexTvIcon({ className = "h-6 w-6", size = 28 }: BrandIconProps) {
  return (
    <Image
      src="/icons/tradextv.png"
      alt="TradeEx TV Media"
      width={size}
      height={size}
      className={`object-contain ${className}`}
      priority
    />
  );
}

export function EnisraIcon({ className = "h-6 w-6", size = 28 }: BrandIconProps) {
  return (
    <Image
      src="/icons/enisra.png"
      alt="Enisra Jobs"
      width={size}
      height={size}
      className={`object-contain ${className}`}
      priority
    />
  );
}
