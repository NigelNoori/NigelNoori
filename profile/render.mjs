import { readFile, writeFile, mkdir } from "node:fs/promises";
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import sharp from "sharp";
import * as icons from "simple-icons";
import subsetFontModule from "subset-font";

const subsetFont = subsetFontModule.default || subsetFontModule;
const root = resolve(import.meta.dirname, "..");
const config = JSON.parse(await readFile(resolve(root, "profile/config.json"), "utf8"));
const data = JSON.parse(await readFile(resolve(root, "profile/data/github.json"), "utf8"));
const cardsDir = resolve(root, "profile/cards");
await mkdir(cardsDir, { recursive: true });

const palettes = {
  light: {
    card: "#FBF3EC", border: "#EAD3CC", text: "#1E0B0C", secondary: "#7A5E5A",
    levels: ["#F1E2DD", "#F7C6BF", "#F08A80", "#E1141A", "#9A0B10", "#E95048", "#B80F14"]
  },
  dark: {
    card: "#140A0B", border: "#2E1A1C", text: "#FBF3EC", secondary: "#A98F8B",
    levels: ["#24100F", "#5A0D12", "#9A1218", "#E1141A", "#FF5A5E", "#D61217", "#FF8286"]
  }
};

let jetBrains;
try {
  const response = await fetch("https://raw.githubusercontent.com/JetBrains/JetBrainsMono/master/fonts/ttf/JetBrainsMono-Regular.ttf");
  if (response.ok) jetBrains = Buffer.from(await response.arrayBuffer());
} catch {}

async function fontFace(text) {
  if (!jetBrains) return "";
  const unique = [...new Set(text + Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i)).join("") + "•·–—…")].join("");
  try {
    const subset = await subsetFont(jetBrains, unique, {
      targetFormat: "woff2",
      noHinting: true,
      dropTables: ["GDEF", "GPOS", "GSUB"]
    });
    return `@font-face{font-family:JM;src:url(data:font/woff2;base64,${subset.toString("base64")}) format('woff2');font-weight:400;font-style:normal}`;
  } catch {
    return "";
  }
}

const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const shortRange = (range) => String(range).replace(/\d{4}-(\d\d)-(\d\d)/g, (_, month, day) => `${monthNames[Number(month) - 1]} ${Number(day)}`);

function escapeXml(value) {
  return String(value).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}

const customIconPaths = {
  linkedin: "M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.35V9h3.414v1.561h.049c.476-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 1 1 .001-4.124 2.062 2.062 0 0 1-.001 4.124zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"
};

function iconPath(name) {
  const key = name.replace(/[^A-Za-z0-9]/g, "").toLowerCase();
  if (customIconPaths[key]) return customIconPaths[key];
  const found = Object.entries(icons).find(([exportName]) => exportName.slice(2).toLowerCase() === key);
  return found?.[1]?.path || "";
}

function iconMarkup(name, x, y, size, color) {
  const path = iconPath(name);
  if (!path) return "";
  return `<g transform="translate(${x} ${y}) scale(${size / 24})" fill="${color}"><path d="${path}"/></g>`;
}

async function avatarPixels() {
  const sources = [resolve(root, "profile/photo.jpg"), resolve(root, "profile/avatar.jpeg")];
  const source = sources.find(existsSync);
  if (!source) return Array.from({ length: 1600 }, (_, i) => i % 7);
  const { data: pixels } = await sharp(source)
    .resize(40, 40, { fit: "cover", position: "centre" })
    .grayscale()
    .raw()
    .toBuffer({ resolveWithObject: true });
  return [...pixels].map((tone) => Math.min(6, Math.floor(tone / 37)));
}

const pixelFont = {
  N:["11110","10010","10010","10010","10010","10010","10010"],
  I:["11111","00100","00100","00100","00100","00100","11111"],
  G:["01110","10001","10000","10111","10001","10001","01110"],
  E:["11111","10000","11110","10000","10000","10000","11111"],
  L:["10000","10000","10000","10000","10000","10000","11111"]
};

function baseSvg(width, height, palette, body, text) {
  const face = palette.card;
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="${escapeXml(text)}">
<style>
${fontFacePromiseCache[text] || ""}
.s{animation:squareFade 6s ease-in-out infinite}
@keyframes squareFade{0%{opacity:.22}16.66%{opacity:1}83.33%{opacity:1}95%{opacity:.22}100%{opacity:.22}}
@media(prefers-reduced-motion:reduce){.s{animation:none!important}}
text{font-family:JM,'JetBrains Mono',monospace}
.heading{font-family:JM,'JetBrains Mono',monospace;font-size:22px;font-weight:700;letter-spacing:.8px}
.title{font-family:JM,'JetBrains Mono',monospace;font-size:18px;font-weight:700;letter-spacing:.2px}
.body{font-family:JM,'JetBrains Mono',monospace;font-size:15px;font-weight:400}
.detail{font-family:JM,'JetBrains Mono',monospace;font-size:13px;font-weight:400}
.caption{font-family:JM,'JetBrains Mono',monospace;font-size:12px;font-weight:400}
.metric{font-family:JM,'JetBrains Mono',monospace;font-size:28px;font-weight:700}
</style>
<rect x="0" y="0" width="${width}" height="${height}" rx="3" fill="${face}" stroke="${palette.border}" stroke-width="2"/>
${body}</svg>`;
}

const fontFacePromiseCache = {};
async function prepareFont(text) {
  fontFacePromiseCache[text] = await fontFace(text);
}

function stagger(index, x, y) {
  const delay = 0.02 * (index + (x + y) * 0.04);
  return `style="animation-delay:${delay.toFixed(2)}s"`;
}

function squareGrid(x, y, columns, rows, cell, gap, paletteIndex = 0) {
  let out = "";
  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < columns; col += 1) {
      const index = row * columns + col;
      out += `<rect class="s" ${stagger(index, col, row)} x="${x + col * (cell + gap)}" y="${y + row * (cell + gap)}" width="${cell}" height="${cell}" rx="1.5" fill="${palettes[paletteIndex].levels[index % 5]}"/>`;
    }
  }
  return out;
}

async function makeCard(name, width, height, mode, text, bodyFactory) {
  await prepareFont(text);
  const palette = palettes[mode];
  const body = bodyFactory(palette);
  await writeFile(resolve(cardsDir, `${name}_${mode}.svg`), baseSvg(width, height, palette, body, text));
}

async function renderLinks() {
  for (let index = 0; index < config.links.length; index += 1) {
    const link = config.links[index];
    const name = `card_link_${index + 1}`;
    await makeCard(name, 410, 80, "light", `${link.name} ${link.label}`, (p) => linkBody(p, link, index));
    await makeCard(name, 410, 80, "dark", `${link.name} ${link.label}`, (p) => linkBody(p, link, index));
  }
}

async function renderAll() {
  const pixels = await avatarPixels();
  await makeCard("card_header", 1280, 420, "light", "NIGEL Full Stack Developer Calgary Canada Oculon Studio Cinematic Sites Backend Systems", (p) =>
    `${headerBody(p, pixels, "light")}`
  );
  await makeCard("card_header", 1280, 420, "dark", "NIGEL Full Stack Developer Calgary Canada Oculon Studio Cinematic Sites Backend Systems", (p) =>
    `${headerBody(p, pixels, "dark")}`
  );

  await makeCard("card_about", 1280, 280, "light", "git log --graph HEAD main Oculon Studio backend Linux Docker Epsilondot", (p) => aboutBody(p, "light"));
  await makeCard("card_about", 1280, 280, "dark", "git log --graph HEAD main Oculon Studio backend Linux Docker Epsilondot", (p) => aboutBody(p, "dark"));

  await makeCard("card_stack", 1280, 260, "light", `Tech Stack ${config.stack.join(" ")}`, (p) => stackBody(p));
  await makeCard("card_stack", 1280, 260, "dark", `Tech Stack ${config.stack.join(" ")}`, (p) => stackBody(p));

  await makeCard("card_stats", 630, 340, "light", `Stats Commits ${data.commits} PRs ${data.pullRequests} Issues ${data.issues} Stars ${data.stars} Repos ${data.repos}`, (p) => statsBody(p));
  await makeCard("card_stats", 630, 340, "dark", `Stats Commits ${data.commits} PRs ${data.pullRequests} Issues ${data.issues} Stars ${data.stars} Repos ${data.repos}`, (p) => statsBody(p));

  await makeCard("card_languages", 630, 340, "light", `Languages ${data.languages.map((item) => `${item.name} ${item.percent}%`).join(" ")}`, (p) => languagesBody(p));
  await makeCard("card_languages", 630, 340, "dark", `Languages ${data.languages.map((item) => `${item.name} ${item.percent}%`).join(" ")}`, (p) => languagesBody(p));

  await makeCard("card_streak", 1280, 260, "light", `Contribution Streak Total ${data.totalContributions} Current ${data.currentStreak} Longest ${data.longestStreak}`, (p) => streakBody(p));
  await makeCard("card_streak", 1280, 260, "dark", `Contribution Streak Total ${data.totalContributions} Current ${data.currentStreak} Longest ${data.longestStreak}`, (p) => streakBody(p));

  for (let index = 0; index < config.projects.length; index += 1) {
    const project = config.projects[index];
    const name = `card_project_${index + 1}`;
    const text = `${project.name} ${project.description} ${project.language} ${project.tags.join(" ")}`;
    await makeCard(name, 630, 260, "light", text, (p) => projectBody(p, project, index));
    await makeCard(name, 630, 260, "dark", text, (p) => projectBody(p, project, index));
  }

  await renderLinks();

  await makeCard("card_footer", 1280, 120, "light", "git push origin main Everything up-to-date", (p) => footerBody(p));
  await makeCard("card_footer", 1280, 120, "dark", "git push origin main Everything up-to-date", (p) => footerBody(p));

  await writeReadme();
  await writePreview();
}

function headerBody(p, pixels, mode) {
  const avatarPaths = p.levels.map(() => "");
  for (let row = 0; row < 40; row += 1) {
    for (let col = 0; col < 40; col += 1) {
      const tone = pixels[row * 40 + col];
      const x = 60 + col * 7;
      const y = 45 + row * 7;
      avatarPaths[tone] += `M${x} ${y}h6v6h-6z`;
    }
  }
  let avatar = avatarPaths.map((d, tone) => d ? `<path class="s" ${stagger(tone, tone, 0)} d="${d}" fill="${p.levels[tone]}"/>` : "").join("");
  let nameGrid = "";
  let cursor = 500;
  for (const letter of "NIGEL") {
    const pattern = pixelFont[letter];
    for (let row = 0; row < 7; row += 1) {
      for (let col = 0; col < 5; col += 1) {
        if (pattern[row][col] === "1") {
          const index = row * 5 + col;
          nameGrid += `<rect class="s" ${stagger(index, cursor + col, row)} x="${cursor + col * 24}" y="${96 + row * 24}" width="21" height="21" rx="2" fill="${p.text}"/>`;
        }
      }
    }
    cursor += 145;
  }
  return `${avatar}${nameGrid}
<text class="title" x="500" y="330" fill="${p.text}" font-size="20">${config.user.tagline}</text>
<text class="body" x="500" y="365" fill="${p.secondary}" font-size="16">${config.user.subline}</text>`;
}

function aboutBody(p) {
  let body = `<text class="body" x="40" y="52" fill="${p.secondary}" font-size="16">$ git log --graph --oneline</text>`;
  config.about.forEach((commit, index) => {
    const y = 112 + index * 58;
    body += `<circle class="s" cx="74" cy="${y - 8}" r="7" fill="${p.text}"/>`;
    if (index < 2) body += `<rect x="71" y="${y - 1}" width="6" height="51" rx="1.5" fill="${p.border}"/>`;
    body += `<text class="body" x="94" y="${y - 8}" fill="${p.text}" font-size="15">${commit.hash} ${commit.subject}: ${escapeXml(commit.message)}</text>
<text class="detail" x="94" y="${y + 17}" fill="${p.secondary}" font-size="13">${commit.date}</text>`;
  });
  return body;
}

function stackBody(p) {
  let body = `<text class="heading" x="40" y="42" fill="${p.text}" font-size="22">TECH STACK</text>`;
  config.stack.forEach((name, index) => {
    const col = index % 8;
    const row = Math.floor(index / 8);
    const x = 40 + col * 150;
    const y = 64 + row * 92;
    body += `<rect class="s" ${stagger(index, col, row)} x="${x}" y="${y}" width="132" height="72" rx="3" fill="${p.card}" stroke="${p.border}" stroke-width="2"/>
${iconMarkup(name, x + 10, y + 18, 28, p.text)}
<text class="detail" x="${x + 48}" y="${y + 34}" fill="${p.text}" font-size="13">${escapeXml(name)}</text>
<rect x="${x + 10}" y="${y + 55}" width="112" height="5" rx="1.5" fill="${p.levels[index % 5]}"/>`;
  });
  return body;
}

function statsBody(p) {
  const values = [
    ["Commits", data.commits],
    ["PRs", data.pullRequests],
    ["Issues", data.issues],
    ["Stars", data.stars],
    ["Repos", data.repos]
  ];
  const max = Math.max(...values.map(([, value]) => value), 1);
  let body = `<text class="heading" x="36" y="42" fill="${p.text}" font-size="22">GITHUB STATS</text>
<rect x="36" y="58" width="558" height="2" rx="1" fill="${p.border}"/>`;
  values.forEach(([label, value], index) => {
    const x = 55 + index * 112;
    const scaled = Math.log10(value + 1) / Math.log10(max + 1);
    const blocks = Math.max(1, Math.min(7, Math.round(scaled * 7)));
    for (let block = 0; block < blocks; block += 1) {
      body += `<rect class="s" ${stagger(index * 10 + block, index, block)} x="${x}" y="${260 - block * 22}" width="70" height="16" rx="2" fill="${p.levels[Math.min(4, Math.floor(block / 2))]}"/>`;
    }
    body += `<text class="metric" x="${x + 35}" y="${260 - blocks * 22 - 10}" fill="${p.text}" font-size="20" text-anchor="middle">${value}</text>
<text class="detail" x="${x + 35}" y="300" fill="${p.secondary}" font-size="13" text-anchor="middle">${label}</text>`;
  });
  return body;
}

function languagesBody(p) {
  const langs = data.languages.slice(0, 6);
  const colors = ["#3178C6", "#F7DF1E", "#663399", "#89E051", "#3776AB", p.levels[2]];
  const squares = Array.from({ length: 100 }, (_, i) => i);
  let body = `<text class="heading" x="32" y="38" fill="${p.text}" font-size="22">LANGUAGES</text>`;
  let cursor = 0;
  const assignments = [];
  langs.forEach((lang, index) => {
    const count = Math.max(1, Math.round(lang.percent));
    for (let i = 0; i < count && cursor < 100; i += 1) assignments[cursor++] = index;
  });
  for (let i = cursor; i < 100; i += 1) assignments[i] = Math.min(langs.length - 1, langs.length - 1);
  const languagePaths = langs.map(() => "");
  squares.forEach((i) => {
    const col = i % 10;
    const row = Math.floor(i / 10);
    const langIndex = assignments[i] || 0;
    languagePaths[langIndex] += `M${32 + col * 23} ${58 + row * 23}h20v20h-20z`;
  });
  languagePaths.forEach((d, index) => {
    if (d) body += `<path class="s" ${stagger(index, index, 0)} d="${d}" fill="${langs[index]?.color || colors[index]}"/>`;
  });
  langs.forEach((lang, index) => {
    const y = 72 + index * 38;
    body += `<rect x="306" y="${y - 12}" width="12" height="12" rx="2" fill="${lang.color || colors[index]}"/>
<text class="body" x="326" y="${y}" fill="${p.text}" font-size="14">${lang.name}</text>
<text class="detail" x="580" y="${y}" fill="${p.secondary}" font-size="13" text-anchor="end">${lang.percent}%</text>`;
  });
  return body;
}

function streakBody(p) {
  let body = `<text class="heading" x="36" y="42" fill="${p.text}" font-size="22">CONTRIBUTION STREAK</text>`;
  const days = data.contributionDays?.length ? data.contributionDays : Array.from({ length: 371 }, (_, i) => ({ contributionCount: (i * 7 + i % 3) % 11 }));
  const paths = p.levels.map(() => "");
  for (let week = 0; week < 53; week += 1) {
    for (let day = 0; day < 7; day += 1) {
      const i = week * 7 + day;
      const count = days[i]?.contributionCount || 0;
      const level = count === 0 ? 0 : count < 3 ? 1 : count < 6 ? 2 : count < 9 ? 3 : 4;
      paths[level] += `M${40 + week * 16} ${68 + day * 16}h12v12h-12z`;
    }
  }
  paths.forEach((d, level) => {
    if (d) body += `<path class="s" ${stagger(level, level, 0)} d="${d}" fill="${p.levels[level]}"/>`;
  });
  const x = 940;
  body += `<rect x="${x - 20}" y="58" width="2" height="174" fill="${p.border}"/>
<text class="caption" x="${x}" y="92" fill="${p.secondary}" font-size="12">TOTAL CONTRIBUTIONS</text>
<text class="metric" x="${x}" y="124" fill="${p.text}" font-size="30">${data.totalContributions}</text>
<text class="caption" x="${x}" y="158" fill="${p.secondary}" font-size="12">CURRENT STREAK</text>
<text class="metric" x="${x}" y="190" fill="${p.text}" font-size="24">${data.currentStreak} days</text>
<text class="caption" x="${x}" y="218" fill="${p.secondary}" font-size="12">${shortRange(data.currentStreakRange)}</text>
<text class="caption" x="${x + 180}" y="158" fill="${p.secondary}" font-size="12">LONGEST</text>
<text class="metric" x="${x + 180}" y="190" fill="${p.text}" font-size="24">${data.longestStreak} days</text>
<text class="caption" x="${x + 180}" y="218" fill="${p.secondary}" font-size="12">${shortRange(data.longestStreakRange)}</text>`;
  return body;
}

function projectBody(p, project, index) {
  const dot = project.language === "TypeScript" ? "#3178C6" : project.language === "JavaScript" ? "#F7DF1E" : project.language === "React" ? "#61DAFB" : "#89E051";
  let body = `<rect class="s" ${stagger(index, 0, 0)} x="24" y="24" width="582" height="212" rx="3" fill="${p.card}" stroke="${p.border}" stroke-width="2"/>
<path d="M24 58H606" stroke="${p.border}" stroke-width="1"/>
${iconMarkup(project.language, 44, 38, 24, p.text)}
<text class="title" x="78" y="54" fill="${p.text}" font-size="18">${project.name}</text>
<circle cx="80" cy="85" r="5" fill="${dot}"/>
<text class="caption" x="94" y="90" fill="${p.secondary}" font-size="13">${project.language}</text>
<text class="body" x="44" y="130" fill="${p.text}" font-size="15">${escapeXml(project.description)}</text>`;
  project.tags.forEach((tag, tagIndex) => {
    const x = 44 + tagIndex * 172;
    body += `<rect class="s" ${stagger(tagIndex, tagIndex, index)} x="${x}" y="174" width="158" height="34" rx="2" fill="${p.levels[(tagIndex + index) % 5]}" fill-opacity=".18" stroke="${p.border}"/>
<text class="caption" x="${x + 79}" y="196" fill="${p.text}" font-size="13" text-anchor="middle">${escapeXml(tag)}</text>`;
  });
  return body;
}

function linkBody(p, link, index) {
  const iconName = link.name === "Email" ? "Gmail" : link.name;
  const iconColor = link.name === "Email" ? "#EA4335" : link.name === "LinkedIn" ? "#0A66C2" : p.text;
  return `<rect class="s" ${stagger(index, index, 0)} x="0" y="0" width="410" height="80" rx="3" fill="${p.card}" stroke="${p.border}" stroke-width="2"/>
${iconMarkup(iconName, 24, 24, 32, iconColor)}
<text class="body" x="70" y="34" fill="${p.text}" font-size="16">${link.name}</text>
<text class="detail" x="70" y="58" fill="${p.secondary}" font-size="13">${link.label}</text>
<rect x="378" y="24" width="8" height="32" rx="2" fill="${p.levels[index + 1]}"/>`;
}

function footerBody(p) {
  let body = `<text class="title" x="40" y="46" fill="${p.text}" font-size="18">$ git push origin main</text>`;
  for (let i = 0; i < 20; i += 1) {
    body += `<rect class="s" ${stagger(i, i, 0)} x="${40 + i * 42}" y="70" width="34" height="16" rx="2" fill="${p.levels[Math.min(4, i / 5)]}"/>`;
  }
  body += `<text class="body" x="970" y="83" fill="${p.secondary}" font-size="16">Everything up-to-date</text>`;
  return body;
}

async function writeReadme() {
  const picture = (name, alt) => `<picture><source media="(prefers-color-scheme: dark)" srcset="profile/cards/${name}_dark.svg"><img alt="${alt}" src="profile/cards/${name}_light.svg" width="100%"></picture>`;
  const half = (name, alt) => `<picture><source media="(prefers-color-scheme: dark)" srcset="profile/cards/${name}_dark.svg"><img alt="${alt}" src="profile/cards/${name}_light.svg" width="49%"></picture>`;
  let readme = `<div align="center">\n\n${picture("card_header", "Nigel profile header")}\n\n${picture("card_about", "Git log about Nigel")}\n\n${picture("card_stack", "Nigel technology stack")}\n\n${half("card_stats", "GitHub statistics")} ${half("card_languages", "Programming language breakdown")}\n\n${picture("card_streak", "GitHub contribution streak")}\n\n`;
  for (let index = 1; index <= 4; index += 1) {
    readme += `${half(`card_project_${index}`, `Project ${index}`)}${index % 2 ? " " : "\n\n"}`;
  }
  readme += `\n<p>\n`;
  for (let index = 1; index <= 3; index += 1) {
    readme += `<picture><source media="(prefers-color-scheme: dark)" srcset="profile/cards/card_link_${index}_dark.svg"><img alt="Social link ${index}" src="profile/cards/card_link_${index}_light.svg" width="32%"></picture>\n`;
  }
  readme += `</p>\n\n${picture("card_footer", "Git push status")}\n\n</div>\n`;
  await writeFile(resolve(root, "README.md"), readme);
}

async function writePreview() {
  const card = (name, alt) => `<div class="card"><picture><source media="(prefers-color-scheme: dark)" srcset="cards/${name}_dark.svg"><img alt="${alt}" src="cards/${name}_light.svg"></picture></div>`;
  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>Nigel Profile Card Preview</title>
  <style>
    :root{color-scheme:light dark}*{box-sizing:border-box}
    body{margin:0;background:#fff;color:#1e0b0c;font-family:"JetBrains Mono","Cascadia Code",Consolas,monospace;font-size:14px}
    body.dark{background:#0d0808;color:#fbf3ec}
    .toolbar{position:sticky;top:0;z-index:5;display:flex;justify-content:space-between;align-items:center;padding:12px 20px;background:#fbf3ec;border-bottom:1px solid #ead3cc;font-size:13px;letter-spacing:.4px}
    body.dark .toolbar{background:#140a0b;border-color:#2e1a1c}
    button{border:1px solid #ead3cc;border-radius:3px;padding:8px 12px;background:#fbf3ec;font:inherit}body.dark button{border-color:#2e1a1c;background:#140a0b;color:#fbf3ec}
    main{max-width:1280px;margin:20px auto;padding:0 12px}.row{display:grid;grid-template-columns:repeat(2,minmax(0,49%));justify-content:space-between;gap:16px 0}.row.projects{gap:16px}.links{display:grid;grid-template-columns:repeat(3,minmax(0,32%));justify-content:space-between}.card{margin:8px 0}.card img,.card picture{display:block;width:100%}.links img{width:100%}details{margin-top:24px;border:1px solid #ead3cc;padding:12px}body.dark details{border-color:#2e1a1c}
    @media(max-width:700px){.row,.links{grid-template-columns:1fr}.links{gap:8px}.links img{max-width:410px}}
  </style>
</head>
<body>
  <div class="toolbar"><strong>NIGEL / CARD PREVIEW</strong><button id="theme">Toggle light/dark</button></div>
  <main>
    ${card("card_header", "Nigel profile header")}
    ${card("card_about", "Git log about Nigel")}
    ${card("card_stack", "Nigel technology stack")}
    <div class="row">${card("card_stats", "GitHub statistics")}${card("card_languages", "Programming language breakdown")}</div>
    ${card("card_streak", "GitHub contribution streak")}
    <div class="row projects">${card("card_project_1", "Oculon Studio project")}${card("card_project_2", "Epsilondot project")}${card("card_project_3", "Cinematic portfolio project")}${card("card_project_4", "VPS DevOps tools project")}</div>
    <div class="links">${card("card_link_1", "GitHub link")}${card("card_link_2", "LinkedIn link")}${card("card_link_3", "Email link")}</div>
    ${card("card_footer", "Git push status")}
    <details open><summary>Local instructions</summary><p>Run <code>node profile/fetch.mjs &amp;&amp; node profile/render.mjs</code>, then open this page locally.</p></details>
  </main>
  <script>
    const button=document.querySelector('#theme');
    button.addEventListener('click',()=>document.body.classList.toggle('dark'));
  </script>
</body>
</html>`;
  await writeFile(resolve(root, "profile/preview.html"), html);
}

if (process.argv.includes("--links-only")) {
  await renderLinks();
} else {
  await renderAll();
}
