import { generateCandidate } from "./provider";

// Synthetic connectivity check only; do not print provider text or secrets.
generateCandidate([{ role: "user", content: "Reply with the word OK." }])
  .then(({ latencyMs, usage }) => {
    console.log(JSON.stringify({ ok: true, latencyMs, usage }));
  })
  .catch(() => {
    console.error("Provider smoke test failed. Check approved configuration and connectivity; no credentials or provider output are logged.");
    process.exitCode = 1;
  });
