import { Object3D, PerspectiveCamera, Scene, WebGLRenderer } from "three";
import Stats from "three/addons/libs/stats.module.js";
import { CSS2DRenderer } from "three/addons/renderers/CSS2DRenderer.js";

import { logError } from "../logError";
import { clamp } from "./clamp";
import { clockAtom, updateClock } from "./clock";
import { makeDeviceOrientationControls } from "./DeviceOrientationControls";
import { makeGrid } from "./grid/grid";
import { makeInputs, PointerPosition } from "./inputs";
import { Store } from "./jotai-types";
import { makeHighlightedSatelliteLabels } from "./makeHighlightedSatelliteLabels";
import { degToRad } from "./rotations";
import { satelliteAtPointer } from "./satelliteAtPointer";
import { makeSatelliteLabel } from "./SatelliteLabel/makeSatelliteLabel";
import { makeSatelliteOffscreenPointer } from "./SatelliteLabel/makeSatelliteOffscreenPointer";
import { makeSatellitePoints } from "./SatellitePoints";
import { makeSatellitePositions } from "./SatellitePositions/SatellitePositions";
import { backgroundSettingAtom, viewControlModeAtom } from "./settings";
import { selectedSatelliteIdAtom } from "./urlAtom";

const maxElevation = degToRad(90);
const minElevation = degToRad(-90);

export function startSkyViewRenderer({
  canvas,
  labelRoot,
  hudRoot,
  store,
}: {
  canvas: HTMLCanvasElement;

  /**
   * For rendering DOM elements in 3D space.
   */
  labelRoot: HTMLDivElement;

  /**
   * For rendering DOM elements in screen space.
   */
  hudRoot: HTMLDivElement;

  store: Store;
}) {
  console.log("Initializing AR overlay");

  /**
   * We rely on the insertion order to update and dispose of dependencies in
   * order.
   */
  const lifeCycleCallbacks = new Set<{
    update?: () => void;
    dispose?: () => void;
  }>();

  {
    let previousTime = performance.now();
    lifeCycleCallbacks.add({
      update: () => {
        const currentTime = performance.now();
        const deltaTime = currentTime - previousTime;

        store.set(clockAtom, (clock) => updateClock(clock, deltaTime));

        previousTime = currentTime;
      },
    });
  }

  {
    const stats = new Stats();
    document.body.appendChild(stats.dom);

    lifeCycleCallbacks.add({
      update: () => {
        stats.update();
      },
      dispose: () => {
        stats.dom.remove();
      },
    });
  }

  const scene = new Scene();
  const camera = new PerspectiveCamera(
    // TODO: Match the physical camera's field of view.
    75,
    window.innerWidth / window.innerHeight,
    0.1,
    1000,
  );

  const onClick = (pointerPosition: PointerPosition) => {
    store.set(
      selectedSatelliteIdAtom,
      satelliteAtPointer({
        satellitePositions,
        pointerPosition,
        camera,
        canvas,
        store,
      }),
    );
  };

  {
    const deviceOrientationControls = makeDeviceOrientationControls(camera);

    lifeCycleCallbacks.add({
      update: () => {
        deviceOrientationControls.update();
      },
      dispose: () => {
        deviceOrientationControls.disable();
      },
    });

    const updateActiveControls = () => {
      const viewControlMode = store.get(viewControlModeAtom);

      if (viewControlMode === "deviceOrientation") {
        deviceOrientationControls.enable();
      } else {
        deviceOrientationControls.disable();
      }
    };

    updateActiveControls();
    const unsubscribeViewControlModeAtom = store.sub(
      viewControlModeAtom,
      updateActiveControls,
    );

    lifeCycleCallbacks.add({
      dispose: () => {
        unsubscribeViewControlModeAtom();
      },
    });
  }

  let zoom = 1;
  const onZoom = (delta: number) => {
    // TODO: Zoom towards the pointer position when in drag mode.
    zoom = clamp(zoom - delta * 0.001, 1, 10);

    camera.zoom = zoom * zoom;
    camera.updateProjectionMatrix();
  };

  const inputs = makeInputs(canvas, {
    onDrag: ({ from, to, pinchingWith }) => {
      const viewControlMode = store.get(viewControlModeAtom);

      if (viewControlMode === "drag") {
        const scale = degToRad(camera.getEffectiveFOV());

        camera.rotation.set(
          clamp(
            camera.rotation.x +
              ((to.offsetY - from.offsetY) / window.innerHeight) * scale,
            minElevation,
            maxElevation,
          ),
          camera.rotation.y +
            ((to.offsetX - from.offsetX) / window.innerWidth) * scale,
          0,
          "YXZ",
        );
      }

      if (pinchingWith) {
        const fromDx = from.offsetX - pinchingWith.offsetX;
        const fromDy = from.offsetY - pinchingWith.offsetY;
        const toDx = to.offsetX - pinchingWith.offsetX;
        const toDy = to.offsetY - pinchingWith.offsetY;
        const fromDistance = Math.sqrt(fromDx * fromDx + fromDy * fromDy);
        const toDistance = Math.sqrt(toDx * toDx + toDy * toDy);

        onZoom((fromDistance - toDistance) * 5);
      }
    },
    onClick,
    onZoom,
  });
  lifeCycleCallbacks.add(inputs);

  {
    // Update grid after everything that could move the camera.
    const grid = makeGrid(camera);
    scene.add(grid.gridRoot);
    lifeCycleCallbacks.add(grid);
  }

  {
    let starBackground:
      | { root: Object3D; update?: () => void; dispose?: () => void }
      | undefined;

    const isEnabled = () => store.get(backgroundSettingAtom) === "stars";

    const updateStarBackgroundVisibility = () => {
      if (isEnabled()) {
        // Lazy load the star background because the star catalog has a lot of
        // data.
        import("./starBackground/starBackground")
          .then(({ makeStarBackground }) => {
            // Recheck enabled in case it changed while loading the module.
            if (isEnabled()) {
              starBackground = makeStarBackground(store);
              scene.add(starBackground.root);
              lifeCycleCallbacks.add(starBackground);
            }
          })
          .catch(logError);
      } else {
        if (starBackground) {
          scene.remove(starBackground.root);
          lifeCycleCallbacks.delete(starBackground);
          starBackground.dispose?.();
          starBackground = undefined;
        }
      }
    };

    updateStarBackgroundVisibility();
    const unsubscribeBackgroundSettingAtom = store.sub(
      backgroundSettingAtom,
      updateStarBackgroundVisibility,
    );

    lifeCycleCallbacks.add({
      dispose: () => {
        unsubscribeBackgroundSettingAtom();
      },
    });
  }

  const satellitePositions = makeSatellitePositions(store);
  lifeCycleCallbacks.add(satellitePositions);

  const satellitePoints = makeSatellitePoints(store, satellitePositions);
  scene.add(satellitePoints.points);
  lifeCycleCallbacks.add({
    update: () => {
      satellitePoints.update();
    },
    dispose: () => {
      scene.remove(satellitePoints.points);
      satellitePoints.dispose();
    },
  });

  {
    const hoverLabel = makeSatelliteLabel(scene, satellitePositions, store);

    lifeCycleCallbacks.add({
      update: () => {
        const inputState = inputs.getInputState();
        const pointerPosition =
          inputState.mightClick ?? inputState.hoveringPointers[0];

        const hoveredSatelliteId = pointerPosition
          ? satelliteAtPointer({
              pointerPosition,
              satellitePositions,
              camera,
              canvas,
              store,
            })
          : undefined;

        hoverLabel.update(hoveredSatelliteId);

        if (hoveredSatelliteId) {
          canvas.style.cursor = "pointer";
        } else {
          const viewControlMode = store.get(viewControlModeAtom);

          if (viewControlMode === "drag") {
            if (inputState.downPointers.length > 0) {
              canvas.style.cursor = "grabbing";
            } else {
              canvas.style.cursor = "grab";
            }
          } else {
            canvas.style.cursor = "default";
          }
        }
      },
      dispose: () => {
        hoverLabel.dispose();
      },
    });
  }

  {
    const selectedSatelliteLabel = makeSatelliteLabel(
      scene,
      satellitePositions,
      store,
    );
    lifeCycleCallbacks.add({
      update: () => {
        selectedSatelliteLabel.update(store.get(selectedSatelliteIdAtom));
      },
    });
  }

  {
    const selectedSatelliteOffscreenPointer = makeSatelliteOffscreenPointer({
      hudRoot,
      satellitePositions,
      store,
      camera,
    });
    lifeCycleCallbacks.add({
      update: () => {
        selectedSatelliteOffscreenPointer.update(
          store.get(selectedSatelliteIdAtom),
        );
      },
      dispose: () => {
        selectedSatelliteOffscreenPointer.dispose();
      },
    });
  }

  {
    const highlightedSatelliteLabels = makeHighlightedSatelliteLabels({
      scene,
      hudRoot,
      satellitePositions,
      store,
      camera,
    });
    lifeCycleCallbacks.add(highlightedSatelliteLabels);
  }

  {
    const renderer = new WebGLRenderer({ canvas, alpha: true });
    renderer.setClearColor(0x000000, 0);
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setAnimationLoop(animate);

    lifeCycleCallbacks.add({
      update: () => {
        renderer.render(scene, camera);
      },
      dispose: () => {
        renderer.setAnimationLoop(null);
        renderer.dispose();
      },
    });

    const labelRenderer = new CSS2DRenderer({ element: labelRoot });
    labelRenderer.setSize(window.innerWidth, window.innerHeight);

    lifeCycleCallbacks.add({
      update: () => {
        labelRenderer.render(scene, camera);
      },
      dispose: () => {
        labelRenderer.domElement.innerHTML = "";
      },
    });

    {
      const onWindowResize = () => {
        // TODO: Update FOV when screen rotates. FOV is for the width of the screen.
        camera.aspect = window.innerWidth / window.innerHeight;
        camera.updateProjectionMatrix();

        renderer.setSize(window.innerWidth, window.innerHeight);
        labelRenderer.setSize(window.innerWidth, window.innerHeight);
      };

      window.addEventListener("resize", onWindowResize);

      lifeCycleCallbacks.add({
        dispose: () => {
          window.removeEventListener("resize", onWindowResize);
        },
      });
    }
  }

  function animate() {
    for (const x of lifeCycleCallbacks) {
      x.update?.();
    }
  }

  return () => {
    console.log("Cleaning up AR overlay");

    // Dispose in reverse order so that items are disposed before their
    // dependencies.
    for (const x of [...lifeCycleCallbacks].toReversed()) {
      x.dispose?.();
    }
  };
}
