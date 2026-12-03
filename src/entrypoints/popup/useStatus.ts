import { useEffect, useState } from "react";
import type { Options } from "@/options/storage";
import { requestStatus, type Status } from "@/status";

export const useStatus = (options: Options) => {
  const [status, setStatus] = useState<Status>({});

  useEffect(() => {
    let current = true;
    requestStatus(options).then((next) => {
      if (current) setStatus(next ?? {});
    });

    return () => {
      current = false;
    };
  }, [options]);

  return status;
};
