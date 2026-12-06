import {
  buildDate,
  buildUrl,
  commitUrl,
  commitAbbrevHash,
} from "virtual:build-info";

import { BackgroundSettings } from "./BackgroundSettings";
import { ClockSettings } from "./ClockSettings";
import { ObserverPositionSettings } from "./ObserverPositionSettings";
import { ViewControlSettings } from "./ViewControlSettings";

import styles from "./ControlPanel.module.css";

export function ControlPanel() {
  return (
    <div className={styles.controlPanel}>
      <div>Control Panel</div>
      <BackgroundSettings />
      <ViewControlSettings />
      <ClockSettings />
      <ObserverPositionSettings />
      <div>
        Built at <a href={buildUrl}>{buildDate}</a> from{" "}
        <a href={commitUrl}>{commitAbbrevHash}</a>
      </div>
    </div>
  );
}
