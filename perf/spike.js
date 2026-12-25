import crypto from "k6/crypto";
import exec from "k6/execution";
import http from "k6/http";
import { Counter, Rate, Trend } from "k6/metrics";

const api = "http://localhost:8090/api/v1";
const bidders = 20;
const seededJobs = 200000;
const spikeStart = 20;
const spikeEnd = 50;
const spikeRate = 3000;

const visitorTime = new Trend("visitor_time", true);
const visitorFailed = new Rate("visitor_failed");
const spikeRequests = new Counter("spike_requests");

const phases = ["before", "spike", "after"];
const targets = { feed: 200, job: 150, bid: 300 };
const outcomes = { 201: "accepted", 409: "already bid", 429: "rejected" };

const thresholds = {};
for (const phase of phases) {
  for (const [name, target] of Object.entries(targets)) {
    thresholds[`visitor_time{phase:${phase},name:${name}}`] = [
      `p(95)<${target}`,
    ];
  }
  thresholds[`visitor_failed{phase:${phase}}`] = ["rate<0.01"];
}
for (const outcome of [...Object.values(outcomes), "failed"]) {
  thresholds[`spike_requests{outcome:${outcome}}`] = ["count>=0"];
}

export const options = {
  setupTimeout: "60s",
  summaryTrendStats: ["med", "p(95)", "max"],
  thresholds,
  scenarios: {
    readers: {
      executor: "constant-arrival-rate",
      exec: "read",
      rate: 300,
      duration: "65s",
      preAllocatedVUs: 600,
    },
    bidders: {
      executor: "constant-arrival-rate",
      exec: "bid",
      rate: 3,
      duration: "65s",
      preAllocatedVUs: 60,
    },
    spike: {
      executor: "constant-arrival-rate",
      exec: "flood",
      rate: spikeRate,
      startTime: `${spikeStart}s`,
      duration: `${spikeEnd - spikeStart}s`,
      preAllocatedVUs: 1000,
    },
  },
};

function request(method, path, name, token, body) {
  return http.request(method, `${api}${path}`, body && JSON.stringify(body), {
    headers: {
      "Content-Type": "application/json",
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    tags: { name },
  });
}

function signUpPro(name) {
  const email = `load-${name}-${Date.now()}@example.com`;
  const password = crypto.hexEncode(crypto.randomBytes(16));
  request("POST", "/auth/register", "auth", null, {
    email,
    password,
    displayName: "Load Pro",
    role: "Pro",
  });
  const login = request("POST", "/auth/login", "auth", null, {
    email,
    password,
  });
  if (login.status !== 200) {
    exec.test.abort("A test user could not sign in");
  }
  return login.json("accessToken");
}

export function setup() {
  const pros = [];
  for (let number = 1; number <= bidders; number++) {
    pros.push(signUpPro(`bidder-${number}`));
  }
  return { pros, flooder: signUpPro("flooder"), startedAt: Date.now() };
}

function randomOpenJobId() {
  const block = Math.floor(Math.random() * (seededJobs / 5));
  const number = block * 5 + Math.floor(Math.random() * 4) + 1;
  const hash = crypto.md5(`job-${number}`, "hex");
  return hash.replace(/(.{8})(.{4})(.{4})(.{4})(.{12})/, "$1-$2-$3-$4-$5");
}

function placeBid(token) {
  return request("POST", `/jobs/${randomOpenJobId()}/bids`, "bid", token, {
    amount: 500,
    estimatedDays: 3,
    message: "Licensed, insured and available next week.",
  });
}

function record(name, startedAt, response) {
  const second = (Date.now() - startedAt) / 1000;
  const phase =
    second < spikeStart ? "before" : second < spikeEnd ? "spike" : "after";
  visitorTime.add(response.timings.duration, { phase, name });
  visitorFailed.add(response.status < 200 || response.status >= 300, { phase });
}

export function read({ pros, startedAt }) {
  const pro = pros[exec.scenario.iterationInTest % bidders];
  if (Math.random() < 0.75) {
    record("feed", startedAt, request("GET", "/jobs/feed", "feed", pro));
  } else {
    record(
      "job",
      startedAt,
      request("GET", `/jobs/${randomOpenJobId()}`, "job", pro),
    );
  }
}

export function bid({ pros, startedAt }) {
  const pro = pros[exec.scenario.iterationInTest % bidders];
  record("bid", startedAt, placeBid(pro));
}

export function flood({ flooder }) {
  const { status } = placeBid(flooder);
  spikeRequests.add(1, { outcome: outcomes[status] ?? "failed" });
}
