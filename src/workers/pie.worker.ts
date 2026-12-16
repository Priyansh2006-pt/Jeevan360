import { runPieExperiment } from "@/lib/pie/engine";
import {
  PIE_ALGORITHM_VERSION,
  type PieWorkerRequest,
  type PieWorkerResponse,
} from "@/lib/pie/worker-protocol";

function post(message: PieWorkerResponse) {
  self.postMessage(message);
}

self.onmessage = (event: MessageEvent<PieWorkerRequest>) => {
  const data = event.data;
  if (!data || data.type !== "RUN_EXPERIMENT" || typeof data.requestId !== "number") {
    return;
  }

  const { requestId, config } = data;
  try {
    post({
      type: "PROGRESS",
      requestId,
      phase: `Simulating ${config.populationSize.toLocaleString("en-IN")} synthetic policyholders…`,
      progressPct: 25,
    });

    const result = runPieExperiment(config);

    post({
      type: "PROGRESS",
      requestId,
      phase: "Aggregating benchmarks & early-warning metrics…",
      progressPct: 90,
    });

    post({
      type: "SUCCESS",
      requestId,
      result,
      algorithmVersion: PIE_ALGORITHM_VERSION,
    });
  } catch (err) {
    post({
      type: "ERROR",
      requestId,
      error:
        err instanceof Error
          ? err.message
          : "Unexpected error inside PIE simulation worker.",
    });
  }
};
