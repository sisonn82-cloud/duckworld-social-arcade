import { ClientOnly } from "@tanstack/react-router";
import { lazy, Suspense } from "react";

import type { AvatarConfig, Catalog } from "@/lib/avatar";
import { cn } from "@/lib/utils";

const AvatarViewer = lazy(() => import("@/game/avatar/AvatarViewer"));

type Props = { avatar: AvatarConfig; catalog: Catalog; autoRotate?: boolean; className?: string };

/** The 3D avatar preview; three.js loads only in the browser. */
export function AvatarStage({ avatar, catalog, autoRotate, className }: Props) {
  return (
    <div className={cn("relative touch-none", className)} data-avatar-stage>
      <ClientOnly fallback={null}>
        <Suspense fallback={null}>
          <AvatarViewer avatar={avatar} catalog={catalog} {...(autoRotate ? { autoRotate } : {})} />
        </Suspense>
      </ClientOnly>
    </div>
  );
}
