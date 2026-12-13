"use client";

import { LandingPageDesktop } from "@/components/LandingPageDesktop";
import { LandingPageMobile } from "@/components/LandingPageMobile";

export function LandingPage(props: {
  demoAvailable?: boolean;
  onEnterDemo?: () => void;
  isAuthenticated?: boolean;
}) {
  return (
    <>
      <div className="bp-desktop-only">
        <LandingPageDesktop {...props} />
      </div>
      <div className="bp-mobile-only">
        <LandingPageMobile {...props} />
      </div>
    </>
  );
}
