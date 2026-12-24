import { spawnSync } from "node:child_process";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const [name, ...sizes] = process.argv.slice(2);
if (!name) {
  console.error("Usage: node perf/run.mjs <name> [users ...]");
  process.exit(1);
}

const crowdSizes = sizes.length ? sizes.map(Number) : [1, 5, 10, 25, 50];
const rounds = 3;
const seconds = 120;
const folder = `perf/results/${name}`;

function resetData() {
  const { status, error } = spawnSync(
    "docker",
    [
      "compose",
      "-f",
      "docker-compose.perf.yml",
      "exec",
      "-T",
      "postgres",
      "sh",
      "-c",
      'psql -q -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d "$POSTGRES_DB"',
    ],
    {
      input: readFileSync("perf/reset.sql"),
      stdio: ["pipe", "ignore", "inherit"],
    },
  );
  if (error || status !== 0) {
    throw error ?? new Error(`Data reset stopped with exit code ${status}`);
  }
}

function runK6(users, duration, ...options) {
  resetData();
  const { status, error } = spawnSync(
    "k6",
    [
      "run",
      "--quiet",
      "--vus",
      users,
      "--duration",
      `${duration}s`,
      ...options,
      "perf/load.js",
    ],
    { stdio: ["ignore", "ignore", "inherit"] },
  );
  const thresholdsCrossed = 99;
  if (error || (status !== 0 && status !== thresholdsCrossed)) {
    throw error ?? new Error(`k6 stopped with exit code ${status}`);
  }
}

async function cpuPercent(service, time) {
  const containers = `tradework-perf-${service}-[0-9]+`;
  const query = `sum(rate(container_cpu_usage_seconds_total{name=~"${containers}"}[60s]))`;
  const response = await fetch(
    `http://localhost:9090/api/v1/query?${new URLSearchParams({ query, time })}`,
  );
  const { data } = await response.json();
  if (!data?.result.length) {
    throw new Error(`Prometheus has no CPU data for ${containers}`);
  }
  return Math.round(data.result[0].value[1] * 100);
}

async function measure(users, round) {
  const exportFile = join(tmpdir(), `tradework-k6-${process.pid}.json`);
  let summary;
  try {
    runK6(users, seconds, "--summary-export", exportFile);
    summary = JSON.parse(readFileSync(exportFile, "utf8"));
  } finally {
    rmSync(exportFile, { force: true });
  }

  const time = Date.now() / 1000 - 30;
  const { passes, fails } = summary.root_group.checks["request succeeded"];
  const result = {
    users,
    requestsPerSecond: (passes + fails) / seconds,
    cpuPercent: {
      postgres: await cpuPercent("postgres", time),
      api: await cpuPercent("api", time),
    },
    metrics: summary.metrics,
  };
  writeFileSync(
    `${folder}/${users}-users-run-${round}.json`,
    `${JSON.stringify(result, null, 2)}\n`,
  );
  return result;
}

const feedP95 = ({ metrics }) =>
  metrics["http_req_duration{name:feed}"]["p(95)"];

function middleRun(runs) {
  return runs.toSorted((a, b) => feedP95(a) - feedP95(b))[
    Math.floor(runs.length / 2)
  ];
}

function tableRow({ users, requestsPerSecond, cpuPercent, metrics }) {
  const times = (group) => {
    const trend = metrics[`http_req_duration{name:${group}}`];
    return ["med", "p(95)", "p(99)"]
      .map((stat) => Math.round(trend[stat]).toLocaleString("en-US"))
      .join(" / ");
  };
  const cells = [
    users,
    requestsPerSecond.toFixed(1),
    times("feed"),
    times("job"),
    times("write"),
    `${(metrics.http_req_failed.value * 100).toFixed(1)}%`,
    `${cpuPercent.postgres}%`,
    `${cpuPercent.api}%`,
  ];
  return `| ${cells.join(" | ")} |`;
}

mkdirSync(folder, { recursive: true });
console.log("Warm-up");
runK6(5, 30);

const results = new Map(crowdSizes.map((users) => [users, []]));
for (let round = 1; round <= rounds; round++) {
  for (const users of crowdSizes) {
    console.log(`Round ${round} of ${rounds}: ${users} users`);
    results.get(users).push(await measure(users, round));
  }
}

const table = [
  "| Users | Requests/s | Feed (ms) | Job (ms) | Write (ms) | Failed | Postgres CPU | API CPU |",
  "| ----- | ---------- | --------- | -------- | ---------- | ------ | ------------ | ------- |",
  ...[...results.values()].map((runs) => tableRow(middleRun(runs))),
].join("\n");
writeFileSync(`${folder}/summary.md`, `${table}\n`);
console.log(`\n${table}`);
