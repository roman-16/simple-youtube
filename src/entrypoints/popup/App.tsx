import { type Device, labelOf } from "@/options/features";
import { effective, pauseStorage } from "@/options/pause";
import { schema } from "@/options/schema";
import type { Options } from "@/options/storage";
import { Actions } from "./Actions";
import { Switch } from "./components";
import { Groups } from "./Groups";
import { useDevice } from "./useDevice";
import { type Update, useOptions } from "./useOptions";
import { usePause } from "./usePause";
import { useStatus } from "./useStatus";

const clock = new Intl.DateTimeFormat(undefined, { timeStyle: "short" });

const Popup = ({
  device,
  options,
  pausedUntil,
  update,
}: {
  device: Device;
  options: Options;
  pausedUntil: number | undefined;
  update: Update;
}) => {
  const status = useStatus(effective(options, pausedUntil));
  const paused = options.enabled && pausedUntil !== undefined;

  return (
    <main className="popup">
      <header className="top-bar">
        <span className="brand">
          <img className="brand-icon" src="/icons/48.png" alt="" />
          <h1 className="brand-name">Simple YouTube</h1>
        </span>
        <span className="spacer" />
        <Actions options={options} update={update} />
        <Switch
          aria-label={labelOf(schema.label, device)}
          checked={options.enabled}
          onCheckedChange={(enabled) => update({ enabled })}
        />
      </header>
      {paused && (
        <div className="banner tone-warning" role="status">
          <span>Paused until {clock.format(pausedUntil)}</span>
          <button
            type="button"
            className="button small quiet"
            onClick={() => pauseStorage.clear()}
          >
            Resume
          </button>
        </div>
      )}
      <Groups
        device={device}
        disabled={!options.enabled || paused}
        options={options}
        status={status}
        update={update}
      />
    </main>
  );
};

export const App = () => {
  const [options, update] = useOptions();
  const pausedUntil = usePause();
  const device = useDevice();

  if (!options || !device) return null;

  return (
    <Popup
      device={device}
      options={options}
      pausedUntil={pausedUntil}
      update={update}
    />
  );
};
