import { useEffect, useState } from "react";
import { deepEqual, deepMerge } from "@/options/merge";
import { pauseStorage } from "@/options/pause";
import { type Preset, presets } from "@/options/presets";
import type { Options } from "@/options/storage";
import { Menu, type MenuItem, Snackbar } from "./components";
import type { IconName } from "./icons";
import type { Update } from "./useOptions";

const ICONS: Record<Preset["id"], IconName> = {
  all: "checks",
  none: "x",
  recommended: "arrow-counter-clockwise",
};

const MINUTE = 60 * 1000;

const PAUSES = [
  { duration: 10 * MINUTE, label: "Pause for 10 minutes" },
  { duration: 60 * MINUTE, label: "Pause for 1 hour" },
];

const UNDO_MS = 8000;

type Offer = { applied: Options; previous: Options; receipt: string };

export const Actions = ({
  options,
  update,
}: {
  options: Options;
  update: Update;
}) => {
  const [offer, setOffer] = useState<Offer>();

  useEffect(() => {
    if (!offer) return;

    const timer = setTimeout(() => setOffer(undefined), UNDO_MS);
    return () => clearTimeout(timer);
  }, [offer]);

  useEffect(() => {
    setOffer((current) =>
      current &&
      !deepEqual(options, current.applied) &&
      !deepEqual(options, current.previous)
        ? undefined
        : current,
    );
  }, [options]);

  const apply = (preset: Preset) => {
    const applied = deepMerge(options, preset.options);
    if (deepEqual(applied, options)) return;

    update(preset.options);
    setOffer({ applied, previous: options, receipt: preset.receipt });
  };

  const undo = (previous: Options) => {
    update(previous);
    setOffer(undefined);
  };

  const pauses: MenuItem[] = options.enabled
    ? PAUSES.map(({ duration, label }) => ({
        icon: "pause",
        label,
        onSelect: () => pauseStorage.pause(duration),
      }))
    : [];

  return (
    <>
      <Menu
        icon="dots-three"
        label="More"
        groups={[
          pauses,
          presets.map((preset) => ({
            icon: ICONS[preset.id],
            label: preset.label,
            onSelect: () => apply(preset),
          })),
        ]}
      />
      <div className="snackbars" role="status">
        {offer && (
          <Snackbar action="Undo" onAction={() => undo(offer.previous)}>
            {offer.receipt}
          </Snackbar>
        )}
      </div>
    </>
  );
};
