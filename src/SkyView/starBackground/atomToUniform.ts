import { Atom } from "jotai";
import { IUniform } from "three";

import { Store } from "../jotai-types";

export function atomToUniform<Value>(store: Store, atom: Atom<Value>) {
  const uniform: IUniform<Value> = { value: store.get(atom) };

  const dispose = store.sub(atom, () => {
    uniform.value = store.get(atom);
  });

  return { uniform, dispose };
}
