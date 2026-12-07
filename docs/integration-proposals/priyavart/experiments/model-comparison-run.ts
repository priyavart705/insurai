import { providerConfigFromEnv } from "../../../../src/server/llm/provider";
import { compareSyntheticModel } from "./model-comparison";

// At most two calls, sequentially, without automatic retries. Print no candidate,
// raw error, URL or credential. The caller decides whether to save the summary.
async function main() {
  try {
    const config = providerConfigFromEnv();
    console.log(JSON.stringify(await compareSyntheticModel(config), null, 2));
  } catch {
    console.error("Experiment unavailable: check private provider configuration.");
    process.exitCode = 1;
  }
}
void main();
