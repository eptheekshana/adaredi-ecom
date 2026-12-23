import React from "react";

type LogoSize = "xs" | "sm" | "md" | "lg";

const MINTPAY_PILL_HEIGHT: Record<LogoSize, string> = {
  xs: "h-[16px]",
  sm: "h-[19px]",
  md: "h-[22px]",
  lg: "h-[26px]",
};

const MINTPAY_WORDMARK_HEIGHT: Record<LogoSize, string> = {
  xs: "h-[12px]",
  sm: "h-[14px]",
  md: "h-[16px]",
  lg: "h-[20px]",
};

const KOKO_HEIGHT: Record<LogoSize, string> = {
  xs: "h-[13px]",
  sm: "h-[16px]",
  md: "h-[19px]",
  lg: "h-[23px]",
};

export function MintpayLogo({
  size = "sm",
  variant = "pill",
  className = "",
}: {
  size?: LogoSize;
  variant?: "pill" | "card";
  className?: string;
}) {
  if (variant === "card") {
    return (
      <span
        className={`inline-flex items-center justify-center rounded-lg bg-white px-2.5 py-1 border border-zinc-200/90 shadow-2xs shrink-0 ${className}`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/payments/mintpay.png"
          alt="Mintpay"
          className={`${MINTPAY_WORDMARK_HEIGHT[size]} w-auto object-contain select-none`}
        />
      </span>
    );
  }

  return (
    <span className={`inline-flex items-center shrink-0 ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/images/payments/mintpay-pill-hd.png"
        alt="Mintpay"
        className={`${MINTPAY_PILL_HEIGHT[size]} w-auto object-contain select-none`}
      />
    </span>
  );
}

export function KokoLogo({
  size = "sm",
  variant = "inline",
  className = "",
}: {
  size?: LogoSize;
  variant?: "inline" | "card";
  className?: string;
}) {
  if (variant === "card") {
    return (
      <span
        className={`inline-flex items-center justify-center rounded-lg bg-white px-2.5 py-1 border border-zinc-200/90 shadow-2xs shrink-0 ${className}`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/payments/koko.png"
          alt="KOKO"
          className={`${KOKO_HEIGHT[size]} w-auto object-contain select-none`}
        />
      </span>
    );
  }

  return (
    <span className={`inline-flex items-center shrink-0 ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/images/payments/koko.png"
        alt="KOKO"
        className={`${KOKO_HEIGHT[size]} w-auto object-contain select-none`}
      />
    </span>
  );
}

const PAYHERE_HEIGHT: Record<LogoSize, string> = {
  xs: "h-[14px]",
  sm: "h-[17px]",
  md: "h-[20px]",
  lg: "h-[24px]",
};

export function PayHereLogo({
  size = "sm",
  variant = "card",
  className = "",
}: {
  size?: LogoSize;
  variant?: "inline" | "card";
  className?: string;
}) {
  if (variant === "card") {
    return (
      <span
        className={`inline-flex items-center justify-center rounded-lg bg-white px-2.5 py-1 border border-zinc-200/90 shadow-2xs shrink-0 ${className}`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/payments/payhere.png"
          alt="PayHere"
          className={`${PAYHERE_HEIGHT[size]} w-auto object-contain select-none`}
        />
      </span>
    );
  }

  return (
    <span className={`inline-flex items-center shrink-0 ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/images/payments/payhere.png"
        alt="PayHere"
        className={`${PAYHERE_HEIGHT[size]} w-auto object-contain select-none`}
      />
    </span>
  );
}

export function PaymentsLkLogo({
  size = "sm",
  variant = "card",
  className = "",
}: {
  size?: LogoSize;
  variant?: "inline" | "card";
  className?: string;
}) {
  const textClass =
    size === "xs"
      ? "text-[11px]"
      : size === "sm"
        ? "text-xs"
        : size === "md"
          ? "text-sm"
          : "text-base";

  const mark = (
    <span
      className={`inline-flex items-center gap-0.5 font-extrabold tracking-tight leading-none select-none ${textClass}`}
    >
      <span className="text-zinc-950">payments</span>
      <span className="text-emerald-600">.lk</span>
    </span>
  );

  if (variant === "card") {
    return (
      <span
        className={`inline-flex items-center justify-center rounded-lg bg-white px-2.5 py-1.5 border border-zinc-200/90 shadow-2xs shrink-0 ${className}`}
      >
        {mark}
      </span>
    );
  }

  return <span className={`inline-flex items-center shrink-0 ${className}`}>{mark}</span>;
}
