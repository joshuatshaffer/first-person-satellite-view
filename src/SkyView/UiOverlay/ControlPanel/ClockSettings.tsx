import { useAtom } from "jotai";

import {
  clockAtom,
  setClockPaused,
  setClockRealTime,
  setClockSpeed,
} from "../../clock";
import {
  toExponentialControl,
  fromExponentialControl,
} from "./exponentialControl";

export function ClockSettings() {
  const [clock, setClock] = useAtom(clockAtom);

  return (
    <fieldset>
      <legend>Clock</legend>
      <label>
        <input
          type="checkbox"
          checked={clock.paused}
          onChange={(event) => {
            setClock((prev) => setClockPaused(prev, event.target.checked));
          }}
        />{" "}
        Paused
      </label>
      <label>
        <input
          type="checkbox"
          checked={clock.realTime}
          onChange={(event) => {
            setClock((prev) => setClockRealTime(prev, event.target.checked));
          }}
        />{" "}
        Real time
      </label>
      <div>
        <label>
          <input
            type="range"
            min={-15}
            max={15}
            value={toExponentialControl(clock.speed)}
            onChange={(event) => {
              setClock((prev) =>
                setClockSpeed(
                  prev,
                  fromExponentialControl(event.target.valueAsNumber),
                ),
              );
            }}
          />
          {clock.speed}
        </label>
      </div>
      <div>{clock.currentTime.toISOString()}</div>
    </fieldset>
  );
}
