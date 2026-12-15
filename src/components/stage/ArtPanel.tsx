"use client";

import Image from "next/image";
import { m } from "motion/react";
import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";
import { fadeIn } from "@/components/motion/variants";
import { useMotionSafe } from "@/components/motion/useMotionSafe";
import { MonoLabel } from "@/components/hud/MonoLabel";
import { TickRail } from "@/components/hud/TickRail";

type FloatingCloudProps = {
  className: string;
  duration: number;
  delay: number;
};

function FloatingCloud({ className, duration, delay }: FloatingCloudProps) {
  const { reduce } = useMotionSafe();

  return (
    <m.div
      aria-hidden="true"
      className={cn("pointer-events-none absolute rounded-full blur-2xl", className)}
      animate={reduce ? undefined : { y: [0, -14, 0] }}
      transition={
        reduce
          ? undefined
          : { duration, repeat: Number.POSITIVE_INFINITY, ease: "easeInOut", delay }
      }
    />
  );
}

type ArtPanelProps = {
  /** Optional muted loop. Omitted for the static poster-only panel. */
  src?: string;
  poster?: string;
  alt?: string;
  className?: string;
};

/**
 * Right-hand art panel: static poster (always supplied), optional muted loop,
 * and three floating cloud layers, staggered by 1.3s. No money lives here.
 */
export function ArtPanel({
  src,
  poster = "/media/auth-art.png",
  alt = "Hairline instrument panel with an engraved ring gauge",
  className,
}: ArtPanelProps) {
  const { reduce, safe } = useMotionSafe();
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !src) return;

    const sync = () => {
      if (reduce || document.visibilityState === "hidden") {
        video.pause();
      } else {
        void video.play().catch(() => undefined);
      }
    };

    sync();
    document.addEventListener("visibilitychange", sync);
    return () => document.removeEventListener("visibilitychange", sync);
  }, [reduce, src]);

  return (
    <div
      className={cn(
        "relative hidden overflow-hidden border-l border-hair bg-ink-950 lg:block",
        className
      )}
    >
      <m.div variants={safe(fadeIn)} initial="hidden" animate="show" className="absolute inset-0">
        {src ? (
          <video
            ref={videoRef}
            className="absolute inset-0 size-full object-cover opacity-90"
            poster={poster}
            preload="metadata"
            muted
            playsInline
            loop
            aria-label={alt}
          >
            <source src={src} />
          </video>
        ) : (
          <Image
            src={poster}
            alt={alt}
            fill
            priority
            sizes="55vw"
            className="object-cover opacity-90"
          />
        )}
      </m.div>

      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(90%_70%_at_70%_20%,transparent,rgba(8,11,20,0.85))]" />

      <FloatingCloud
        className="left-[8%] top-[18%] size-56 bg-sky-deep/25"
        duration={11}
        delay={0}
      />
      <FloatingCloud
        className="right-[4%] top-[42%] size-72 bg-chrome-violet/20"
        duration={14}
        delay={1.3}
      />
      <FloatingCloud
        className="bottom-[10%] left-[24%] size-64 bg-sky-mid/20"
        duration={9}
        delay={2.6}
      />

      <div className="relative flex h-full flex-col justify-between p-8">
        <div className="flex items-center gap-3">
          <span className="h-px w-8 bg-white/40" />
          <MonoLabel>OpsPilot / instrument</MonoLabel>
        </div>

        <div className="max-w-sm">
          <p className="font-display text-[clamp(1.5rem,2.2vw,2rem)] font-normal leading-tight tracking-[-0.01em] text-white/90">
            Cash is a system, not a spreadsheet.
          </p>
          <p className="mt-3 font-sans text-sm leading-6 text-white/75">
            Thirteen weeks of forecast, agent reasoning and human approval, printed on one quiet
            surface.
          </p>
        </div>

        <div className="space-y-3">
          <TickRail count={40} majorEvery={5} tickGap={9} />
          <div className="flex items-center justify-between">
            <MonoLabel>13-week horizon</MonoLabel>
            <MonoLabel>INR · paise</MonoLabel>
          </div>
        </div>
      </div>
    </div>
  );
}
