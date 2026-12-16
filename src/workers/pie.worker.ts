import { runPieExperiment } from "@/lib/pie/engine";
import type { PieSimulationConfig } from "@/lib/pie/types";

interface WorkerRequest {
  requestId: number;
  config: PieSimulationConfig;
}

self.onmessage = (event: MessageEvent<WorkerRequest>) => {
  const { requestId, config } = event.data;
  const result = runPieExperiment(config);
  self.postMessage({ requestId, result });
};
