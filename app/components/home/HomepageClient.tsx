"use client";

import { useEffect, useState } from "react";
import HeroSection from "@/app/components/home/HeroSection";
import SpotlightProducts from "@/app/components/home/SpotlightProductsSection";
import FeaturedProducts from "@/app/components/home/FeaturedProductsSection";
import HeritageSection from "@/app/components/home/HeritageSection";
import {
  SlowCraftSection,
  NewsletterSection,
} from "@/app/components/HomeSections2";
import TestimonialsSection from "@/app/components/Testimonials";
import {
  fetchPublicHomepageData,
  type PublicHomepageData,
} from "@/app/lib/publicDataClient";
import {
  readHomepagePublicCache,
  writeHomepagePublicCache,
} from "@/app/lib/homepagePublicCache";

const EMPTY_HOME_DATA: PublicHomepageData = {
  banners: [],
  featuredProducts: [],
  categories: [],
  testimonials: [],
  settings: null,
};
// Share the in-flight request when React remounts effects during development.
let pendingHomepage: Promise<PublicHomepageData> | null = null;
const loadHomepage = () => {
  if (!pendingHomepage)
    pendingHomepage = fetchPublicHomepageData().finally(() => {
      pendingHomepage = null;
    });
  return pendingHomepage;
};

export default function HomepageClient() {
  const [homepageData, setHomepageData] =
    useState<PublicHomepageData>(EMPTY_HOME_DATA);
  const [isPublicDataLoading, setIsPublicDataLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const cacheReady = Promise.resolve().then(() => {
      const cache = readHomepagePublicCache();
      if (active && cache.data) {
        setHomepageData(cache.data);
        setIsPublicDataLoading(false);
      }
      return cache;
    });
    // Refresh once in the background; cached content stays visible throughout.
    cacheReady
      .then(async (cache) => {
        const data = await loadHomepage();
        if (!active) return;
        const hasData =
          data.featuredProducts.length ||
          data.banners.length ||
          data.testimonials.length ||
          data.settings;
        if (hasData || !cache.data) {
          setHomepageData(data);
          if (hasData) writeHomepagePublicCache(data);
        }
      })
      .catch(() => {
        // Preserve cached content if the network is unavailable.
      })
      .finally(() => {
        if (active) setIsPublicDataLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <>
      <HeroSection initialBanners={homepageData.banners} managed />
      <SpotlightProducts
        initialProducts={homepageData.featuredProducts}
        managed
        loading={
          isPublicDataLoading && homepageData.featuredProducts.length === 0
        }
      />
      <FeaturedProducts
        initialProducts={homepageData.featuredProducts}
        managed
        loading={
          isPublicDataLoading && homepageData.featuredProducts.length === 0
        }
      />
      <HeritageSection />
      <SlowCraftSection />
      <TestimonialsSection
        initialTestimonials={homepageData.testimonials}
        managed
      />
      <NewsletterSection />
    </>
  );
}
