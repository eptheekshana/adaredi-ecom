import React from "react";
import type { Metadata } from "next";
import { ModernSizeGuideClient } from "@/components/size-guide/ModernSizeGuideClient";

export const metadata: Metadata = {
  title: "Official Size Charts & Price Lists | 100% Cotton & Twill Cotton",
  description:
    "Interactive Sri Lanka bedsheet size finder and official Adaredi.com Flat & Fitted set price lists from Single (6x3 ft) to Super King (6x7 ft).",
};

export default function SizeGuidePage() {
  return <ModernSizeGuideClient />;
}
