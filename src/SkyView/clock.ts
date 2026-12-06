import { atom } from "jotai";

export interface ClockState {
  readonly paused: boolean;
  readonly realTime: boolean;
  readonly speed: number;
  readonly currentTime: Date;
}

export function setClockPaused(clock: ClockState, paused: boolean): ClockState {
  if (clock.paused === paused) {
    return clock;
  }

  return {
    ...clock,
    paused,
    realTime: paused ? false : clock.realTime,
  };
}

export function setClockRealTime(
  clock: ClockState,
  realTime: boolean,
): ClockState {
  if (clock.realTime === realTime) {
    return clock;
  }

  if (realTime) {
    return {
      ...clock,
      realTime: true,
      speed: 1,
      paused: false,
      currentTime: new Date(),
    };
  } else {
    return {
      ...clock,
      realTime: false,
    };
  }
}

export function setClockSpeed(clock: ClockState, speed: number): ClockState {
  if (clock.speed === speed) {
    return clock;
  }

  return {
    ...clock,
    speed,
    realTime: speed !== 1 ? false : clock.realTime,
  };
}

export function updateClock(clock: ClockState, deltaTime: number): ClockState {
  if (clock.paused) {
    return clock;
  }

  if (clock.realTime) {
    return {
      ...clock,
      currentTime: new Date(),
    };
  }

  return {
    ...clock,
    currentTime: new Date(
      clock.currentTime.valueOf() + clock.speed * deltaTime,
    ),
  };
}

export const clockAtom = atom<ClockState>({
  paused: false,
  realTime: true,
  speed: 1,
  currentTime: new Date(),
} satisfies ClockState);

export const nowDateAtom = atom((get) => get(clockAtom).currentTime);
