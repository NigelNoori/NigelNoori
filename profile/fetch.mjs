import { readFile, writeFile, mkdir } from "node:fs/promises";
import { resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const config = JSON.parse(await readFile(resolve(root, "profile/config.json"), "utf8"));
const token = process.env.GITHUB_TOKEN;

if (!token) {
  console.log("No GITHUB_TOKEN provided; using config.json sample data");
  const data = {
    ...config.sampleData,
    longestStreakRange: "Nov 08 - Nov 25",
    currentStreakRange: "Dec 14 - Dec 20"
  };
  await mkdir(resolve(root, "profile/data"), { recursive: true });
  await writeFile(resolve(root, "profile/data/github.json"), JSON.stringify(data, null, 2));
  process.exit(0);
}

const query = `
query($login: String!) {
  user(login: $login) {
    contributionsCollection {
      contributionCalendar {
        totalContributions
        weeks {
          contributionDays { color contributionCount date }
        }
      }
    }
    pullRequests(states: MERGED) { totalCount }
    issues { totalCount }
    repositories(first: 100, ownerAffiliations: OWNER) {
      totalCount
      nodes {
        stargazerCount
        languages(first: 5, orderBy: {field: SIZE, direction: DESC}) {
          edges { size node { name color } }
        }
      }
    }
    followers { totalCount }
  }
}`;

const response = await fetch("https://api.github.com/graphql", {
  method: "POST",
  headers: {
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json"
  },
  body: JSON.stringify({ query, variables: { login: config.user.username } })
});

if (!response.ok) throw new Error(`GitHub GraphQL failed: ${response.status} ${await response.text()}`);
const payload = await response.json();
if (payload.errors) throw new Error(payload.errors.map((error) => error.message).join("; "));

const user = payload.data.user;
const calendar = user.contributionsCollection.contributionCalendar;
const contributionDays = calendar.weeks.flatMap((week) => week.contributionDays);
const repos = user.repositories.nodes;

const languageTotals = new Map();
for (const repo of repos) {
  for (const edge of repo.languages.edges) {
    const name = edge.node.name;
    languageTotals.set(name, (languageTotals.get(name) || 0) + edge.size);
  }
}
const languageTotal = [...languageTotals.values()].reduce((sum, size) => sum + size, 0);
const languages = [...languageTotals.entries()]
  .sort((a, b) => b[1] - a[1])
  .slice(0, 6)
  .map(([name, size]) => {
    const edge = repos.flatMap((repo) => repo.languages.edges).find((item) => item.node.name === name);
    return { name, percent: languageTotal ? Math.round((size / languageTotal) * 100) : 0, color: edge?.node.color || "#7A5E5A" };
  });

let longest = 0;
let longestStart = "";
let longestEnd = "";
let run = 0;
let runStart = "";
for (const day of contributionDays) {
  if (day.contributionCount > 0) {
    if (run === 0) runStart = day.date;
    run += 1;
    if (run > longest) {
      longest = run;
      longestStart = runStart;
      longestEnd = day.date;
    }
  } else {
    run = 0;
  }
}

let current = 0;
let currentEnd = "";
let currentStart = "";
for (let index = contributionDays.length - 1; index >= 0; index -= 1) {
  if (contributionDays[index].contributionCount > 0) {
    if (current === 0) currentEnd = contributionDays[index].date;
    currentStart = contributionDays[index].date;
    current += 1;
  } else if (current > 0) {
    break;
  }
}

const data = {
  commits: calendar.totalContributions,
  pullRequests: user.pullRequests.totalCount,
  issues: user.issues.totalCount,
  stars: repos.reduce((sum, repo) => sum + repo.stargazerCount, 0),
  repos: user.repositories.totalCount,
  followers: user.followers.totalCount,
  languages,
  longestStreak: longest,
  longestStreakRange: `${longestStart} - ${longestEnd}`,
  currentStreak: current,
  currentStreakRange: current ? `${currentStart} - ${currentEnd}` : "No active streak",
  totalContributions: calendar.totalContributions,
  contributionDays
};

await mkdir(resolve(root, "profile/data"), { recursive: true });
await writeFile(resolve(root, "profile/data/github.json"), JSON.stringify(data, null, 2));
