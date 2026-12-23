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

export function VisaLogo({ className = "" }: { className?: string }) {
  return (
    <span
      className={`inline-flex items-center justify-center rounded-lg bg-white px-2.5 py-1.5 border border-zinc-200/90 shadow-2xs shrink-0 ${className}`}
      title="Visa"
    >
      <svg
        viewBox="0 0 48 16"
        className="h-[14px] w-auto select-none"
        role="img"
        aria-label="Visa"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d="M19.44 1.23L16.33 14.77H12.82L15.93 1.23H19.44ZM34.18 9.96L36.02 4.89L37.08 9.96H34.18ZM38.11 14.77H41.36L38.52 1.23H35.51C34.84 1.23 34.27 1.62 34.02 2.22L28.76 14.77H32.45L33.18 12.74H37.68L38.11 14.77ZM28.94 10.34C28.96 6.76 23.99 6.56 24.02 4.96C24.03 4.47 24.5 3.95 25.51 3.82C26.01 3.75 27.39 3.7 28.95 4.42L29.56 1.56C28.72 1.26 27.64 0.96 26.3 0.96C22.84 0.96 20.41 2.8 20.39 5.44C20.37 7.39 22.13 8.48 23.46 9.13C24.83 9.79 25.29 10.22 25.28 10.81C25.27 11.72 24.19 12.12 23.18 12.14C21.41 12.17 20.38 11.66 19.56 11.28L18.92 14.23C19.74 14.61 21.26 14.94 22.84 14.96C26.52 14.96 28.93 13.14 28.94 10.34ZM14.43 1.23L8.75 14.77H5.03L2.24 3.97C2.07 3.31 1.92 3.06 1.4 2.78C0.56 2.33 -0.82 1.91 -2.01 1.65L-1.92 1.23H4.07C4.83 1.23 5.52 1.74 5.69 2.61L7.17 10.48L10.82 1.23H14.43Z"
          fill="#1434CB"
          transform="translate(2, 0)"
        />
      </svg>
    </span>
  );
}

export function MastercardLogo({ className = "" }: { className?: string }) {
  return (
    <span
      className={`inline-flex items-center justify-center rounded-lg bg-white px-2.5 py-1 border border-zinc-200/90 shadow-2xs shrink-0 ${className}`}
      title="Mastercard"
    >
      <svg
        viewBox="0 0 36 22"
        className="h-[18px] w-auto select-none"
        role="img"
        aria-label="Mastercard"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <circle cx="13" cy="11" r="9" fill="#EB001B" />
        <circle cx="23" cy="11" r="9" fill="#F79E1B" />
        <path
          d="M18 3.9A8.97 8.97 0 0 1 21.5 11 8.97 8.97 0 0 1 18 18.1 8.97 8.97 0 0 1 14.5 11 8.97 8.97 0 0 1 18 3.9Z"
          fill="#FF5F00"
        />
      </svg>
    </span>
  );
}
