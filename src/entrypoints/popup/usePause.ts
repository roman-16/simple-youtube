import { useEffect, useState } from "react";
import { pauseStorage } from "@/options/pause";

export const usePause = () => {
  const [until, setUntil] = useState<number>();

  useEffect(() => {
    pauseStorage.get().then(setUntil);
    return pauseStorage.watch(setUntil);
  }, []);

  useEffect(() => {
    if (until === undefined) return;

    const timer = setTimeout(
      () => setUntil(undefined),
      Math.max(0, until - Date.now()),
    );
    return () => clearTimeout(timer);
  }, [until]);

  return until;
};
