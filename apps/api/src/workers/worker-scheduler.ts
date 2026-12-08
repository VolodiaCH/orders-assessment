export interface WorkerHandle {
  stop: () => void;
}

export interface IntervalWorkerOptions {
  name: string;
  intervalMs: number;
  run: () => Promise<void>;
}

/**
 * Runs `run` on a fixed interval, skipping a tick if the previous run is
 * still in flight (so a slow pass can never overlap itself) and isolating
 * any error so one failed tick never stops future polling.
 */
export function startIntervalWorker(options: IntervalWorkerOptions): WorkerHandle {
  let running = false;
  let stopped = false;

  const tick = (): void => {
    if (running || stopped) {
      return;
    }
    running = true;
    options
      .run()
      .catch((error: unknown) => {
        console.error(`[worker:${options.name}] run failed`, error);
      })
      .finally(() => {
        running = false;
      });
  };

  const timer = setInterval(tick, options.intervalMs);

  return {
    stop: () => {
      stopped = true;
      clearInterval(timer);
    },
  };
}
