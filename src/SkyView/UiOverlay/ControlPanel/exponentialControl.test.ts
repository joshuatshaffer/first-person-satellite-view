import { describe, expect, test } from "vitest";

import {
  toExponentialControl,
  fromExponentialControl,
} from "./exponentialControl";

describe("exponential control", () => {
  const cases = [
    { controlValue: -4, value: -8 },
    { controlValue: -3, value: -4 },
    { controlValue: -2, value: -2 },
    { controlValue: -1, value: -1 },
    { controlValue: 0, value: 0 },
    { controlValue: 1, value: 1 },
    { controlValue: 2, value: 2 },
    { controlValue: 3, value: 4 },
    { controlValue: 4, value: 8 },
  ] as const;

  test.each(cases)(
    "toExponentialControl($value) === $controlValue",
    ({ value, controlValue }) => {
      expect(toExponentialControl(value)).toBe(controlValue);
    },
  );

  test.each(cases)(
    "fromExponentialControl($controlValue) === $value",
    ({ controlValue, value }) => {
      expect(fromExponentialControl(controlValue)).toBe(value);
    },
  );
});
