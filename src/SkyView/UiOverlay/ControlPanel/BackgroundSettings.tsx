import { useAtom } from "jotai";

import { backgroundSettingAtom, backgroundSettingValues } from "../../settings";
import { SelectField } from "./SelectField";
import { StarBrightnessField } from "./StarBrightnessField";

export function BackgroundSettings() {
  const [background, setBackground] = useAtom(backgroundSettingAtom);

  return (
    <>
      <SelectField
        label="Background"
        options={backgroundSettingValues}
        getOptionLabel={(option) =>
          ({
            none: "None",
            stars: "Stars",
            cameraPassthrough: "Camera Passthrough",
          })[option]
        }
        value={background}
        onChange={setBackground}
      />
      {background === "stars" ? <StarBrightnessField /> : null}
    </>
  );
}
