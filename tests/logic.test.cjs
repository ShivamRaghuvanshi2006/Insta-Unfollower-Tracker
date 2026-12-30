const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const logic = require("../logic.js");

const root = path.resolve(__dirname, "..");
const read = (file) => fs.readFileSync(path.join(root, file), "utf8");

test("extractUsers parses followers array export", () => {
  const data = [
    { title: "alice", string_list_data: [{ href: "https://www.instagram.com/alice", value: "alice", timestamp: 1 }] },
    { title: "", string_list_data: [{ href: "https://www.instagram.com/bob/", value: "bob" }] },
  ];
  assert.deepEqual(logic.extractUsers(data), ["alice", "bob"]);
});

test("extractUsers parses following object export", () => {
  const data = {
    relationships_following: [
      { title: "Alice", string_list_data: [{ value: "Alice" }] },
      { title: "@carol", string_list_data: [] },
    ],
  };
  assert.deepEqual(logic.extractUsers(data), ["Alice", "carol"]);
});

test("extractUsers deduplicates case-insensitively and skips empty names", () => {
  const data = ["alice", "Alice", "@alice", "", null, { title: "bob" }];
  assert.deepEqual(logic.extractUsers(data), ["alice", "bob"]);
});

test("extractUsers rejects unrecognized data", () => {
  assert.throws(() => logic.extractUsers({ nope: [] }), /Unrecognized export format/);
  assert.throws(() => logic.extractUsers("not json"), /Unrecognized export format/);
});

test("compare returns the three cohorts case-insensitively", () => {
  const result = logic.compare(["alice", "Bob", "dave"], ["ALICE", "carol", "bob", "eve"]);
  assert.deepEqual(result.notFollowingBack, ["carol", "eve"]);
  assert.deepEqual(result.notFollowedByYou, ["dave"]);
  assert.deepEqual(result.mutual, ["ALICE", "bob"]);
  assert.equal(result.followersCount, 3);
  assert.equal(result.followingCount, 4);
});

test("compare handles empty sides and duplicate inputs", () => {
  assert.deepEqual(logic.compare([], ["a", "a"]).notFollowingBack, ["a"]);
  assert.deepEqual(logic.compare(["x"], []).notFollowedByYou, ["x"]);
  assert.deepEqual(logic.compare([], []), {
    followersCount: 0,
    followingCount: 0,
    notFollowingBack: [],
    notFollowedByYou: [],
    mutual: [],
  });
});

test("CSV output quotes values, escapes quotes, and neutralizes formulas", () => {
  assert.equal(logic.csvCell('=HYPERLINK("http://x")'), '"\'=HYPERLINK(""http://x"")"');
  assert.equal(logic.csvCell("normal_user"), '"normal_user"');
  const csv = logic.toCsv(["alice", 'evil"name'], "Don't follow you back");
  assert.match(csv, /^"Category","Username"\r\n/);
  assert.match(csv, /"Don't follow you back","alice"/);
  assert.match(csv, /"evil""name"/);
});

test("app renders usernames with textContent and makes no network requests", () => {
  const app = read("app.js");
  assert.match(app, /li\.textContent = name/);
  assert.doesNotMatch(app, /innerHTML\s*=\s*[^"']/);
  assert.doesNotMatch(app, /\b(fetch|XMLHttpRequest|WebSocket|sendBeacon)\b/);
  assert.doesNotMatch(app, /localStorage|sessionStorage|document\.cookie/);
  const html = read("index.html");
  assert.match(html, /followers_1\.json/);
  assert.match(html, /following\.json/);
  assert.match(html, /never leave this page/i);
});

test("README describes the official-export workflow and drops the bundled scraping script", () => {
  const readme = read("README.md");
  assert.match(readme, /Download your information/);
  assert.match(readme, /no login, cookies, scraping, or uploads/i);
  assert.ok(readme.length < 12000, "README should stay readable, not embed a bundled script");
});
