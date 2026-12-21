#!/usr/bin/env node
const fs = require("node:fs");
const vm = require("node:vm");
const source = fs.readFileSync("assets/agentmesh-runtime.js", "utf8");
const sandbox = { window: {} };
vm.runInNewContext(source, sandbox, { filename: "agentmesh-runtime.js" });
const result = sandbox.window.AgentMeshRuntime.selfTest();
for (const item of result.results) {
  process.stdout.write((item.pass ? "PASS " : "FAIL ") + item.name + "\n");
}
if (result.passed !== result.total) process.exit(1);
process.stdout.write(`PASS ${result.passed}/${result.total} AgentMesh runtime checks\n`);
