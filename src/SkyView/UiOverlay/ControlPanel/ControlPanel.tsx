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
    </div>
  );
}
