"use client";

import { useState } from "react";
import { getImageProps } from "next/image";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Leaf, ShieldCheck } from "lucide-react";
import type { PublicBanner } from "@/app/lib/publicDataClient";

type HeroSectionProps = { initialBanners?: PublicBanner[]; managed?: boolean };
const MOBILE_BANNER = "/banner-mobile.webp";
const safeHref = (href: string) =>
  /^(\/(?!\/)|https?:\/\/)/i.test(href) ? href : "/shop";
const { props: desktopImage } = getImageProps({
  src: "/banner2.png",
  alt: "Gram Ansh cold pressed oils and natural masalas",
  width: 2172,
  height: 724,
  sizes: "(max-width: 1536px) 100vw, 1536px",
});

export default function HeroSection({ initialBanners = [] }: HeroSectionProps) {
  const [selected, setSelected] = useState(0);
  const banners = initialBanners.filter((banner) => banner.img);
  const index = selected % Math.max(1, banners.length);
  const banner = banners[index];
  const href = safeHref(banner?.href || "/shop");
  const title =
    banner?.title || "Gram Ansh cold pressed oils and natural masalas";

  return (
    <section
      aria-label="Gram Ansh highlights"
      className="bg-[#f5f0e5] px-3 py-3 sm:px-5 lg:px-8 lg:py-5"
    >
      <div className="mx-auto max-w-[1536px] overflow-hidden rounded-2xl border border-[#e0d6c3] bg-[#fffcf5]">
        <h1 className="sr-only">
          Gram Ansh cold pressed oils and natural masalas
        </h1>
        <Link
          href={href}
          aria-label="Shop Gram Ansh oils and natural masalas"
          className="relative block aspect-[1092/1440] overflow-hidden bg-[#efe6d5] md:aspect-[3/1]"
        >
          <picture>
            <source
              media="(min-width: 768px)"
              srcSet={banner?.img || desktopImage.srcSet || desktopImage.src}
              sizes={banner ? undefined : desktopImage.sizes}
            />
            <img
              src={MOBILE_BANNER}
              alt="Gram Ansh: प्रकृति का अंश, आपके लिए विशेष — cold pressed oils and natural masalas"
              width="1092"
              height="1440"
              fetchPriority="high"
              decoding="async"
              className="h-full w-full object-contain md:object-cover"
            />
          </picture>
        </Link>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#e5dccd] px-4 py-3 sm:px-5">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-semibold text-primary">
            <span className="inline-flex items-center gap-2">
              <Leaf className="h-4 w-4 text-secondary" />
              Oils & natural masalas
            </span>
            <span className="inline-flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-secondary" />
              Everyday essentials
            </span>
          </div>
          <Link
            href={href}
            className="inline-flex min-h-11 items-center gap-3 rounded-xl bg-primary px-5 text-sm font-bold text-white transition-colors hover:bg-primary-container"
          >
            Shop the range
            <ArrowRight className="h-4 w-4" />
          </Link>
          {banners.length > 1 && (
            <div
              className="hidden items-center gap-2 md:flex"
              aria-label="Desktop banner controls"
            >
              <button
                aria-label="Previous banner"
                onClick={() =>
                  setSelected((index + banners.length - 1) % banners.length)
                }
                className="flex h-11 w-11 items-center justify-center rounded-full border border-outline-variant/50 bg-white"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
              <span className="px-1 text-xs tabular-nums" aria-live="polite">
                {index + 1} / {banners.length}
              </span>
              <button
                aria-label="Next banner"
                onClick={() => setSelected((index + 1) % banners.length)}
                className="flex h-11 w-11 items-center justify-center rounded-full border border-outline-variant/50 bg-white"
              >
                <ArrowRight className="h-4 w-4" />
              </button>
              <span className="sr-only">{title}</span>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
