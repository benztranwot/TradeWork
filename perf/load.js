import { check, sleep } from "k6";
import crypto from "k6/crypto";
import exec from "k6/execution";
import http from "k6/http";

const api = "http://localhost:8090/api/v1";
const usersPerRole = 10;
const seededJobs = 200000;
const pagesPerVisit = 5;

let visit = { page: 0, trade: "", cursor: null };

export const options = {
  vus: 1,
  duration: "30s",
  summaryTrendStats: ["med", "p(95)", "p(99)", "max"],
  thresholds: {
    "http_req_duration{name:feed}": ["p(95)<200"],
    "http_req_duration{name:job}": ["p(95)<150"],
    "http_req_duration{name:write}": ["p(95)<300"],
    http_req_failed: ["rate<0.01"],
  },
};

function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pick(items) {
  return items[randomInt(0, items.length - 1)];
}

function send(method, path, name, token, body) {
  const headers = { "Content-Type": "application/json" };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = http.request(
    method,
    `${api}${path}`,
    body && JSON.stringify(body),
    {
      headers,
      tags: { name },
    },
  );
  check(response, {
    "request succeeded": (r) => r.status >= 200 && r.status < 300,
  });
  return response;
}

function signUp(role, number) {
  const email =
    `load-${role}-${number}-${Date.now()}@example.com`.toLowerCase();
  const password = crypto.hexEncode(crypto.randomBytes(16));

  send("POST", "/auth/register", "auth", null, {
    email,
    password,
    displayName: `Load ${role} ${number}`,
    role,
  });
  const login = send("POST", "/auth/login", "auth", null, { email, password });
  if (login.status !== 200) {
    exec.test.abort("A test user could not sign in");
  }
  return login.json("accessToken");
}

export function setup() {
  const pros = [];
  const clients = [];
  for (let number = 1; number <= usersPerRole; number++) {
    pros.push(signUp("Pro", number));
    clients.push(signUp("Client", number));
  }
  return { pros, clients };
}

function randomOpenJobId() {
  const number = randomInt(0, seededJobs / 5 - 1) * 5 + randomInt(1, 4);
  const hash = crypto.md5(`job-${number}`, "hex");
  return hash.replace(/(.{8})(.{4})(.{4})(.{4})(.{12})/, "$1-$2-$3-$4-$5");
}

function browseFeed(pro) {
  if (!visit.cursor || visit.page === pagesPerVisit) {
    const trade = Math.random() < 0.5 ? `&tradeId=${randomInt(1, 9)}` : "";
    visit = { page: 0, trade, cursor: null };
  }

  const cursor = visit.cursor ? `&cursor=${visit.cursor}` : "";
  const jobs = send("GET", `/jobs/feed?${visit.trade}${cursor}`, "feed", pro);
  visit.page++;
  visit.cursor = jobs.status === 200 ? jobs.json("nextCursor") : null;
  if (visit.cursor === undefined) {
    exec.test.abort("The feed response has no nextCursor");
  }
}

function viewJob(pro) {
  send("GET", `/jobs/${randomOpenJobId()}`, "job", pro);
}

function placeBid(pro, jobId) {
  return send("POST", `/jobs/${jobId}/bids`, "write", pro, {
    amount: randomInt(100, 5000),
    estimatedDays: randomInt(1, 30),
    message: "Licensed, insured and available next week.",
  });
}

function hirePro(client, pro) {
  const job = send("POST", "/jobs", "write", client, {
    tradeId: randomInt(1, 9),
    title: "Load test job",
    description: "Repair work needed at a two-bedroom house.",
    budgetMin: 100,
    budgetMax: 5000,
    zip: "78701",
  });
  if (job.status !== 201) {
    return;
  }

  const jobId = job.json("id");
  const bid = placeBid(pro, jobId);
  if (bid.status === 201) {
    send(
      "POST",
      `/jobs/${jobId}/bids/${bid.json("id")}/accept`,
      "write",
      client,
    );
  }
}

export default function ({ pros, clients }) {
  if (exec.vu.iterationInScenario === 0) {
    sleep(Math.random());
  }

  const pro = pick(pros);
  const choice = Math.random();

  if (choice < 0.7) {
    browseFeed(pro);
  } else if (choice < 0.9) {
    viewJob(pro);
  } else if (choice < 0.98) {
    placeBid(pro, randomOpenJobId());
  } else {
    hirePro(pick(clients), pro);
  }

  sleep(1);
}
