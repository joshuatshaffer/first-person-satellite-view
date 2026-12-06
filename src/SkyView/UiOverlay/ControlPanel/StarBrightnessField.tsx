import { useAtom } from "jotai";
import { useId } from "react";

import { starBrightnessAtom } from "../../settings";

import styles from "./Field.module.css";

export function StarBrightnessField() {
  const id = useId();
  const [starBrightness, setStarBrightness] = useAtom(starBrightnessAtom);

  return (
    <div className={styles.fieldContainer}>
      <label htmlFor={id} className={styles.fieldLabel}>
        Star brightness{" "}
      </label>
      <input
        type="range"
        id={id}
        className={styles.fieldInput}
        min={0}
        max={1}
        step={0.1}
        value={starBrightness}
        onChange={(event) => {
          setStarBrightness(event.target.valueAsNumber);
        }}
      />
    </div>
  );
}
