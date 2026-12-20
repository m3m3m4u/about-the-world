"use client";

import { useEffect } from "react";
import { useThree } from "@react-three/fiber";

export function useCitySceneryMotion(setActive: (active: boolean) => void) {
  const invalidate = useThree(state => state.invalidate);
  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let timer: ReturnType<typeof setInterval> | undefined;
    function sync() {
      clearInterval(timer);
      const active = !motion.matches && !document.hidden;
      setActive(active);
      if (active) timer = setInterval(invalidate, 1000 / 30);
      invalidate();
    }
    sync();
    motion.addEventListener("change", sync);
    document.addEventListener("visibilitychange", sync);
    return () => {
      clearInterval(timer);
      setActive(false);
      motion.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", sync);
    };
  }, [invalidate, setActive]);
}
