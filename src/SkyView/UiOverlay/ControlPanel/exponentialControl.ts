export function toExponentialControl(x: number) {
  if (x > 1) {
    return Math.log2(x) + 1;
  } else if (x < -1) {
    return -(Math.log2(-x) + 1);
  } else {
    return x;
  }
}

export function fromExponentialControl(x: number) {
  if (x > 1) {
    return 2 ** (x - 1);
  } else if (x < -1) {
    return -(2 ** (-x - 1));
  } else {
    return x;
  }
}
