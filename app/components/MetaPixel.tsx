"use client";

import { useCallback, useEffect, useRef } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { trackMetaEvent } from "@/app/lib/metaPixel";

export default function MetaPixel() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const lastTrackedUrl = useRef<string | null>(null);

  const trackPageView = useCallback(() => {
    // The shared head script creates fbq's queue before hydration.
    const url = window.location.pathname + window.location.search;
    if (lastTrackedUrl.current === url) return;

    if (trackMetaEvent("PageView")) lastTrackedUrl.current = url;
  }, []);

  useEffect(() => {
    trackPageView();
  }, [pathname, searchParams, trackPageView]);

  return null;
}
