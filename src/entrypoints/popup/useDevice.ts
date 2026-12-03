import { useEffect, useState } from "react";
import { browser } from "#imports";
import type { Device } from "@/options/features";

const deviceOf = async (): Promise<Device> => {
  try {
    const { os } = await browser.runtime.getPlatformInfo();
    return os === "android" ? "phone" : "desktop";
  } catch {
    return "desktop";
  }
};

export const useDevice = () => {
  const [device, setDevice] = useState<Device>();

  useEffect(() => {
    deviceOf().then(setDevice);
  }, []);

  return device;
};
