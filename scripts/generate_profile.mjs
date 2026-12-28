import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const ASSETS_DIR = path.join(ROOT, 'assets');
const README_PATH = path.join(ROOT, 'README.md');

// Leroy 02 Graphite & Amber Mono-Accent Palette (Profile photo stays color-accurate; all other elements use mono-amber)
const PALETTE = {
  bg: '#121212',
  card: '#1E1E1E',
  sub: '#161616',
  border: '#303030',
  txt: '#EDEDED',
  muted: '#A3A3A3',
  accent: '#FFB020',
  btnTxt: '#111111',
  sq: ['#242424', '#5C3C08', '#B37412', '#FFB020', '#FFD270'],
  hi: '#FFF6DA',
};

const FONT_MONO = `ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', monospace`;
const FONT_SANS = `ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, 'DejaVu Sans', sans-serif`;

const PIXEL_FONT = {
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
  H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  I: ['11111', '00100', '00100', '00100', '00100', '00100', '11111'],
  V: ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
  G: ['01111', '10000', '10000', '10111', '10001', '10001', '01110'],
  N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  '.': ['00000', '00000', '00000', '00000', '00000', '01100', '01100'],
  ' ': ['000', '000', '000', '000', '000', '000', '000'],
};

const EXCLUDED_REPOS = new Set(['vigilgraph-fin06']);

const CURATED_REPO_COPY = {
  'construction-site-safety-monitoring-system': {
    title: 'Construction-Site-Safety-Monitoring-System',
    desc: '4-class CCTV PPE compliance TensorFlow CNN (Both, Helmet_Only, Vest_Only, Neither); data preprocessing pipeline.',
    logLabel: 'Safety-Monitoring-CNN · 4-Class CCTV PPE',
    footer: 'Python · Jupyter Notebook',
  },
  'hackerrank-hackathon-december-edition': {
    title: 'HackerRank Orchestrate AI Trilogy',
    desc: "Dec '26 Campaign Budget Agent & 5-Pillar Evaluator · Oct '26 GDPR Auditor · Sep '26 Buy or Wait Agent.",
    logLabel: 'Orchestrate-Dec · Budget & 5-Pillar Agent',
    footer: 'Python · AI Agents',
  },
  'hackerrank-hackathon-october-edition-': {
    title: 'HackerRank Orchestrate — Oct Edition',
    desc: 'GDPR compliance & Ghost Data Auditor autonomous agent with policy checks.',
    logLabel: 'Orchestrate-Oct · GDPR Ghost Data Auditor',
    footer: 'Python · AI Agents',
  },
  'hackerrank-hackathon-september-edition-': {
    title: 'HackerRank Orchestrate — Sep Edition',
    desc: '"Buy or Wait?" intelligent affordability advisor agent built for HackerRank.',
    logLabel: 'Orchestrate-Sep · Buy or Wait Fin Agent',
    footer: 'Python · AI Agents',
  },
  website: {
    title: 'NeuralCanvas (website)',
    desc: 'AI Art & Video Generator creative web studio interface built with responsive HTML5, CSS3, and JavaScript.',
    logLabel: 'NeuralCanvas (website) · AI Art & Video UI',
    footer: 'JavaScript · CSS3 · HTML5',
  },
  'shrivignesh-2006': {
    title: 'n8n Self-Hosted AI Lab (Shrivignesh-2006)',
    desc: 'Self-hosted npm setup & workflow automation docs (AI Agent Chat, Form Agent Gmail, Google Sheets triggers).',
    logLabel: 'n8n-AI-Lab · Self-Hosted Chat & Sheets',
    footer: 'n8n · Markdown Docs',
  },
};

function esc(str) {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

function truncate(str, max) {
  const s = String(str || '').trim();
  return s.length <= max ? s : s.slice(0, max - 3).trimEnd() + '...';
}

function wrapTwoLines(text, maxLine = 58) {
  const words = String(text || '').trim().split(/\s+/).filter(Boolean);
  let line1 = '';
  let line2 = '';
  for (const w of words) {
    if (!line2 && (line1 ? `${line1} ${w}` : w).length <= maxLine) {
      line1 = line1 ? `${line1} ${w}` : w;
    } else {
      line2 = line2 ? `${line2} ${w}` : w;
    }
  }
  return [line1, truncate(line2, maxLine)];
}

function cardFrame(w, h, title, rightLabel, bodySvg, extraDefs = '', extraStyle = '') {
  const rightNode = rightLabel
    ? `<text x="${w - 20}" y="30" text-anchor="end" fill="${PALETTE.muted}" font-family="${FONT_MONO}" font-size="12" font-weight="600">${esc(rightLabel)}</text>`
    : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">
  <defs>${extraDefs}</defs>
  ${extraStyle ? `<style>${extraStyle}</style>` : ''}
  <rect x="0.5" y="0.5" width="${w - 1}" height="${h - 1}" rx="14" fill="${PALETTE.card}" stroke="${PALETTE.border}" stroke-width="1"/>
  <text x="20" y="30" fill="${PALETTE.txt}" font-family="${FONT_MONO}" font-size="12" font-weight="700">${esc(title)}</text>
  ${rightNode}
  ${bodySvg}
</svg>\n`;
}

async function fetchLiveStats(fallback) {
  const token = process.env.GITHUB_TOKEN;
  const login = fallback.username || 'shrivignesh07102006-droid';
  if (!token) return fallback;

  const query = `query($login: String!) {
    user(login: $login) {
      name
      login
      pinnedItems(first: 4, types: REPOSITORY) {
        nodes {
          ... on Repository {
            name
            description
            url
            stargazerCount
            primaryLanguage { name }
            languages(first: 3, orderBy: {field: SIZE, direction: DESC}) {
              edges { node { name } }
            }
          }
        }
      }
      allVisibleRepos: repositories(first: 100, privacy: PUBLIC, ownerAffiliations: [OWNER, COLLABORATOR]) {
        nodes {
          name
          stargazerCount
        }
      }
      repositories(first: 100, privacy: PUBLIC, ownerAffiliations: OWNER, orderBy: {field: PUSHED_AT, direction: DESC}) {
        nodes {
          name
          description
          url
          pushedAt
          isFork
          stargazerCount
          primaryLanguage { name }
          defaultBranchRef {
            target {
              ... on Commit {
                abbreviatedOid
                messageHeadline
              }
            }
          }
          languages(first: 10, orderBy: {field: SIZE, direction: DESC}) {
            edges { size node { name } }
          }
        }
      }
      contributionsCollection {
        totalCommitContributions
        totalPullRequestContributions
        totalIssueContributions
        contributionCalendar {
          totalContributions
          weeks {
            contributionDays { contributionCount }
          }
        }
      }
    }
  }`;

  try {
    const res = await fetch('https://api.github.com/graphql', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
        'User-Agent': 'shrivignesh-profile-generator',
      },
      body: JSON.stringify({ query, variables: { login } }),
    });
    if (!res.ok) return fallback;
    const payload = await res.json();
    const user = payload?.data?.user;
    if (!user) return fallback;

    const visibleRepos = (user.repositories?.nodes || []).filter((r) => {
      const low = (r.name || '').toLowerCase();
      return !EXCLUDED_REPOS.has(low) && low !== login.toLowerCase();
    });
    const allVisibleNodes = (user.allVisibleRepos?.nodes || []).filter(
      (r) => !EXCLUDED_REPOS.has((r.name || '').toLowerCase())
    );
    const allPublicCount = allVisibleNodes.length;
    const stars = allVisibleNodes.reduce((sum, r) => sum + (r.stargazerCount || 0), 0);

    const langBytes = new Map();
    for (const repo of visibleRepos) {
      for (const edge of repo.languages?.edges || []) {
        const name = edge?.node?.name;
        if (!name || name === 'Batchfile' || name === 'PowerShell') continue;
        langBytes.set(name, (langBytes.get(name) || 0) + (edge.size || 0));
      }
    }

    const totalBytes = [...langBytes.values()].reduce((a, b) => a + b, 0);
    let languages = fallback.languages;
    if (totalBytes > 0) {
      const top = [...langBytes.entries()]
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5)
        .map(([name, bytes], idx) => ({
          name,
          pct: Math.max(1, Math.round((bytes / totalBytes) * 100)),
          lvl: idx === 0 ? 4 : idx === 1 ? 3 : idx <= 3 ? 2 : 1,
        }));
      const diff = 100 - top.reduce((s, l) => s + l.pct, 0);
      if (top.length > 0 && diff !== 0) top[0].pct = Math.max(1, top[0].pct + diff);
      languages = top;
    }

    // Build live Major Projects Git Log from latest pushed non-excluded owned repos
    const majorLogs = visibleRepos.slice(0, 5).map((r) => {
      const key = (r.name || '').toLowerCase();
      const curated = CURATED_REPO_COPY[key];
      const sha = r.defaultBranchRef?.target?.abbreviatedOid || 'main';
      const rawHeadline = curated?.logLabel || `${r.name}${r.description ? ` · ${r.description}` : ''}`;
      return [sha, truncate(rawHeadline, 42)];
    });

    // Build live Featured Projects: pinned first, then any newly uploaded public repos, then core flagships
    const FLAGSHIP_ORDER = [
      'construction-site-safety-monitoring-system',
      'hackerrank-hackathon-december-edition',
      'website',
      'shrivignesh-2006',
    ];
    const picked = [];
    const seen = new Set();
    const tryAdd = (repo) => {
      if (!repo?.name || picked.length >= 4) return;
      const low = repo.name.toLowerCase();
      if (EXCLUDED_REPOS.has(low) || low === login.toLowerCase() || seen.has(low)) return;
      seen.add(low);
      picked.push(repo);
    };

    for (const pr of user.pinnedItems?.nodes || []) tryAdd(pr);
    for (const repo of visibleRepos) {
      if (!CURATED_REPO_COPY[repo.name.toLowerCase()]) tryAdd(repo);
    }
    for (const fname of FLAGSHIP_ORDER) {
      const match = visibleRepos.find((r) => r.name.toLowerCase() === fname);
      if (match) tryAdd(match);
    }
    for (const repo of visibleRepos) tryAdd(repo);

    const featuredRepos = picked.slice(0, 4).map((r) => {
      const key = (r.name || '').toLowerCase();
      const curated = CURATED_REPO_COPY[key];
      const langList = (r.languages?.edges || [])
        .map((e) => e?.node?.name)
        .filter((n) => n && n !== 'Batchfile' && n !== 'PowerShell')
        .slice(0, 3);
      return {
        name: truncate(curated?.title || r.name, 42),
        url: r.url,
        desc: curated?.desc || r.description || `Public ${r.primaryLanguage?.name || 'software'} project by @${login}.`,
        footer: curated?.footer || (langList.length > 0 ? langList.join(' · ') : (r.primaryLanguage?.name || 'GitHub Repository')),
      };
    });

    const rawWeeks = user.contributionsCollection?.contributionCalendar?.weeks || [];
    let activeDays = 0;
    let curStreak = 0;
    let bestStreak = 0;
    const weeks = rawWeeks.map((w) =>
      w.contributionDays.map((d) => {
        const c = d.contributionCount || 0;
        if (c > 0) {
          activeDays += 1;
          curStreak += 1;
          if (curStreak > bestStreak) bestStreak = curStreak;
        } else {
          curStreak = 0;
        }
        return c === 0 ? 0 : c === 1 ? 1 : c === 2 ? 2 : c <= 4 ? 3 : 4;
      })
    );

    const nextSnap = {
      username: user.login,
      name: user.name || fallback.name,
      stats: {
        commits: user.contributionsCollection?.totalCommitContributions ?? fallback.stats.commits,
        prs: user.contributionsCollection?.totalPullRequestContributions ?? fallback.stats.prs,
        issues: user.contributionsCollection?.totalIssueContributions ?? fallback.stats.issues,
        stars,
        repos: allPublicCount || fallback.stats.repos,
        totalContribs:
          user.contributionsCollection?.contributionCalendar?.totalContributions ??
          fallback.stats.totalContribs,
        activeDays,
        longestStreak: bestStreak,
      },
      languages,
      majorLogs: majorLogs.length > 0 ? majorLogs : fallback.majorLogs,
      featuredRepos: featuredRepos.length > 0 ? featuredRepos : fallback.featuredRepos,
      weeks: weeks.length > 0 ? weeks : fallback.weeks,
    };

    fs.writeFileSync(path.join(ASSETS_DIR, 'stats_snapshot.json'), JSON.stringify(nextSnap));
    return nextSnap;
  } catch {
    return fallback;
  }
}

function buildHeaderMatrixSvg(matrix) {
  const M = matrix.grid || 70;
  const cells = matrix.cells || [];
  const defs = `
    <pattern id="bgGrid70" width="4" height="4" patternUnits="userSpaceOnUse">
      <rect x="0.35" y="0.35" width="3.3" height="3.3" rx="0.6" fill="${PALETTE.sq[0]}"/>
    </pattern>
    <clipPath id="portraitClip">
      <rect x="20" y="44" width="280" height="280" rx="12"/>
    </clipPath>
    <mask id="rainMask">
      <rect x="20" y="44" width="280" height="280" fill="#000"/>
      ${Array.from({ length: M }, (_, c) => {
        const delay = (((c * 37 + c * c * 11 + 5) % 29) * 0.04).toFixed(2);
        const cx = 20 + c * 4;
        return `<rect x="${cx}" y="44" width="4.1" height="280" fill="#fff">
          <animateTransform attributeName="transform" type="translate" values="0,0;0,0;0,-280;0,0;0,0" keyTimes="0;0.54;0.64;0.88;1" dur="10s" begin="${delay}s" repeatCount="indefinite"/>
        </rect>`;
      }).join('')}
    </mask>`;

  const portraitRects = cells
    .map(([r, c, hex]) => `<rect x="${(20 + c * 4 + 0.35).toFixed(2)}" y="${(44 + r * 4 + 0.35).toFixed(2)}" width="3.3" height="3.3" fill="${hex}"/>`)
    .join('');

  const rainDrops = Array.from({ length: M }, (_, c) => {
    const delay = (((c * 37 + c * c * 11 + 5) % 29) * 0.04).toFixed(2);
    const x = (20 + c * 4 + 0.35).toFixed(2);
    return `<rect x="${x}" y="38" width="3.3" height="10" rx="0.8" fill="${PALETTE.hi}" opacity="0">
      <animateTransform attributeName="transform" type="translate" values="0,0;0,0;0,292;0,292" keyTimes="0;0.64;0.88;1" dur="10s" begin="${delay}s" repeatCount="indefinite"/>
      <animate attributeName="opacity" values="0;0;0.95;0.95;0;0" keyTimes="0;0.63;0.65;0.86;0.89;1" dur="10s" begin="${delay}s" repeatCount="indefinite"/>
    </rect>`;
  }).join('');

  // Mono-Accent Matrix Name Board (SHRI VIGNESH.S)
  const nameCols = [];
  for (const ch of 'SHRI VIGNESH.S') {
    const g = PIXEL_FONT[ch] || PIXEL_FONT[' '];
    for (let c = 0; c < g[0].length; c++) {
      nameCols.push(g.map((row) => (row[c] === '1' ? 1 : 0)));
    }
    nameCols.push([0, 0, 0, 0, 0, 0, 0]);
  }
  const boxN = Math.floor(600 / nameCols.length);
  const oxN = 324 + Math.floor((632 - nameCols.length * boxN) / 2);
  const oyN = 44 + Math.floor((236 - 7 * (boxN + 3)) / 2);

  let nameSquares = '';
  for (let c = 0; c < nameCols.length; c++) {
    for (let r = 0; r < 7; r++) {
      const x = oxN + c * boxN;
      const y = oyN + r * (boxN + 3);
      const isLit = nameCols[c][r] === 1;
      if (isLit) {
        const hi = (c + r) % 4 === 0 ? PALETTE.sq[4] : PALETTE.sq[3];
        const delay = ((c / nameCols.length) * 1.1).toFixed(2);
        nameSquares += `<rect x="${x}" y="${y}" width="${boxN - 2}" height="${boxN + 1}" rx="1.5" fill="${hi}">
          <animate attributeName="fill" values="${hi};${hi};${PALETTE.sq[0]};${PALETTE.hi};${hi};${hi}" keyTimes="0;0.54;0.64;0.76;0.88;1" dur="10s" begin="${delay}s" repeatCount="indefinite"/>
        </rect>`;
      } else {
        const accentSpark = (c * 19 + r * 11) % 17 === 0 ? PALETTE.sq[1] : PALETTE.sq[0];
        nameSquares += `<rect x="${x}" y="${y}" width="${boxN - 2}" height="${boxN + 1}" rx="1.5" fill="${accentSpark}"/>`;
      }
    }
  }

  const body = `
    <g clip-path="url(#portraitClip)">
      <rect x="20" y="44" width="280" height="280" fill="${PALETTE.bg}"/>
      <rect x="20" y="44" width="280" height="280" fill="url(#bgGrid70)"/>
      <g mask="url(#rainMask)">${portraitRects}</g>
      ${rainDrops}
    </g>
    <rect x="20" y="44" width="280" height="280" rx="12" fill="none" stroke="${PALETTE.border}" stroke-width="1"/>
    <rect x="320" y="44" width="640" height="236" rx="12" fill="${PALETTE.bg}" stroke="${PALETTE.border}" stroke-width="1"/>
    ${nameSquares}
    <text x="324" y="308" fill="${PALETTE.txt}" font-family="${FONT_MONO}" font-size="13" font-weight="600">@shrivignesh07102006-droid</text>
    <text x="956" y="308" text-anchor="end" fill="${PALETTE.muted}" font-family="${FONT_MONO}" font-size="13">Python · Vision CNN · n8n</text>`;

  return cardFrame(980, 344, '', 'AI Systems · Automation', body, defs);
}

function buildMajorProjectsSvg(majorLogs) {
  const commits = (majorLogs || []).slice(0, 5);
  const trunk = `<line x1="48" y1="74" x2="48" y2="${74 + (commits.length - 1) * 40}" stroke="${PALETTE.sq[3]}" stroke-width="3" stroke-dasharray="165" stroke-dashoffset="165">
    <animate attributeName="stroke-dashoffset" values="165;0;0;165" keyTimes="0;0.28;0.88;1" dur="9s" repeatCount="indefinite"/>
  </line>`;
  const rows = commits
    .map(([hash, msg], i) => {
      const y = 74 + i * 40;
      const b = (i * 0.28).toFixed(2);
      return `<g>
        <rect x="42" y="${y - 6}" width="12" height="12" rx="2" fill="${PALETTE.sq[4]}">
          <animate attributeName="opacity" values="0.2;1;1;0.3" keyTimes="0;0.22;0.88;1" dur="9s" begin="${b}s" repeatCount="indefinite"/>
        </rect>
        <text x="66" y="${y + 4}" fill="${PALETTE.sq[4]}" font-family="${FONT_MONO}" font-size="12" font-weight="700">${esc(hash)}</text>
        <text x="132" y="${y + 4}" fill="${PALETTE.txt}" font-family="${FONT_SANS}" font-size="12.5">${esc(msg)}</text>
      </g>`;
    })
    .join('');
  const body = `<rect x="20" y="44" width="442" height="214" rx="10" fill="${PALETTE.bg}"/>${trunk}${rows}`;
  return cardFrame(482, 276, 'MAJOR PROJECTS', 'Git Log', body);
}

function buildTechStackSvg() {
  const tools = [
    ['PY', 'Python', 5], ['TF', 'TensorFlow', 4], ['CV', 'Vision CNN', 4], ['AG', 'AI Agents', 4], ['N8', 'n8n Auto', 4],
    ['JN', 'Jupyter', 4], ['JS', 'JavaScript', 3], ['H5', 'HTML5', 3], ['C3', 'CSS3', 3], ['GA', 'GH Actions', 3],
  ];
  const tiles = tools
    .map(([code, lbl, lvl], idx) => {
      const col = idx % 5;
      const row = Math.floor(idx / 5);
      const x = 20 + col * 90;
      const y = 46 + row * 108;
      const badgeFill = PALETTE.sq[3 + (idx % 2)];
      const pips = Array.from({ length: 5 }, (_, pi) => {
        const px = x + 15 + pi * 11;
        return `<rect x="${px}" y="${y + 79}" width="8" height="8" rx="2" fill="${pi < lvl ? PALETTE.sq[3] : PALETTE.sq[0]}"/>`;
      }).join('');
      return `<g>
        <rect x="${x}" y="${y}" width="82" height="98" rx="10" fill="${PALETTE.sub}" stroke="${PALETTE.border}"/>
        <rect x="${x + 25}" y="${y + 12}" width="32" height="32" rx="6" fill="${badgeFill}"/>
        <text x="${x + 41}" y="${y + 32}" text-anchor="middle" fill="${PALETTE.btnTxt}" font-family="${FONT_MONO}" font-size="12" font-weight="800">${esc(code)}</text>
        <text x="${x + 41}" y="${y + 64}" text-anchor="middle" fill="${PALETTE.txt}" font-family="${FONT_SANS}" font-size="11.5" font-weight="600">${esc(lbl)}</text>
        ${pips}
      </g>`;
    })
    .join('');
  return cardFrame(482, 276, 'TECH STACK', '', tiles);
}

function buildGithubStatsSvg(stats) {
  const maxVal = Math.max(12, stats.commits, stats.repos, stats.stars, stats.prs, stats.issues);
  const toBlocks = (val) => (val <= 0 ? 1 : Math.min(8, Math.max(2, Math.round((val / maxVal) * 8))));
  const bars = [
    ['Commits', stats.commits, toBlocks(stats.commits)],
    ['PRs', stats.prs, toBlocks(stats.prs)],
    ['Issues', stats.issues, toBlocks(stats.issues)],
    ['Stars', stats.stars, toBlocks(stats.stars)],
    ['Repos', stats.repos, toBlocks(stats.repos)],
  ];
  const cols = bars
    .map(([lbl, val, blocks], bi) => {
      const bx = 56 + bi * 82;
      const stack = Array.from({ length: blocks }, (_, b) => {
        const by = 180 - b * 16;
        const fill = b === blocks - 1 ? PALETTE.sq[4] : PALETTE.sq[3];
        const delay = (bi * 0.14 + b * 0.06).toFixed(2);
        return `<rect x="${bx}" y="${by}" width="38" height="12" rx="2" fill="${fill}">
          <animate attributeName="opacity" values="0.18;1;1;0.4" keyTimes="0;0.18;0.88;1" dur="8s" begin="${delay}s" repeatCount="indefinite"/>
        </rect>`;
      }).join('');
      return `<g>
        ${stack}
        <text x="${bx + 19}" y="${173 - blocks * 16}" text-anchor="middle" fill="${PALETTE.txt}" font-family="${FONT_MONO}" font-size="13" font-weight="700">${esc(val)}</text>
        <text x="${bx + 19}" y="212" text-anchor="middle" fill="${PALETTE.muted}" font-family="${FONT_MONO}" font-size="12">${esc(lbl)}</text>
      </g>`;
    })
    .join('');
  const body = `<rect x="20" y="44" width="442" height="186" rx="10" fill="${PALETTE.bg}"/>${cols}`;
  return cardFrame(482, 250, 'GITHUB STATS', '', body);
}

function buildLanguagesWaffleSvg(languages) {
  const cells = [];
  for (const lang of languages) {
    for (let i = 0; i < lang.pct && cells.length < 100; i += 1) cells.push(lang.lvl);
  }
  while (cells.length < 100) cells.push(1);

  const rects = cells
    .map((lvl, idx) => {
      const r = Math.floor(idx / 10);
      const c = idx % 10;
      const x = 32 + c * 17;
      const y = 52 + r * 17;
      const delay = ((idx % 20) * 0.05).toFixed(2);
      return `<rect x="${x}" y="${y}" width="13.5" height="13.5" rx="2.5" fill="${PALETTE.sq[lvl]}">
        <animate attributeName="opacity" values="0.25;1;1;0.6" keyTimes="0;0.2;0.88;1" dur="8s" begin="${delay}s" repeatCount="indefinite"/>
      </rect>`;
    })
    .join('');

  const legend = languages
    .map((lang, idx) => {
      const y = 84 + idx * 28;
      return `<g>
        <rect x="226" y="${y - 10}" width="12" height="12" rx="2.5" fill="${PALETTE.sq[lang.lvl]}"/>
        <text x="246" y="${y}" fill="${PALETTE.txt}" font-family="${FONT_MONO}" font-size="12">${esc(lang.name)}</text>
        <text x="448" y="${y}" text-anchor="end" fill="${PALETTE.txt}" font-family="${FONT_MONO}" font-size="12" font-weight="700">${lang.pct}%</text>
      </g>`;
    })
    .join('');

  const body = `<rect x="22" y="44" width="190" height="186" rx="10" fill="${PALETTE.bg}"/>${rects}${legend}`;
  return cardFrame(482, 250, 'LANGUAGES', '', body);
}

function buildStreakSnakeSvg(stats) {
  const weeks = stats.weeks || [];
  const weeksN = weeks.length || 53;
  const stepX = weeksN > 1 ? Math.min(17.6, 926 / (weeksN - 1)) : 17.6;
  const stepY = 19;
  const ox = 24;
  const oy = 56;
  let gridSvg = '';
  for (let w = 0; w < weeksN; w += 1) {
    for (let d = 0; d < (weeks[w] || []).length; d += 1) {
      const lvl = weeks[w][d];
      const x = (ox + w * stepX).toFixed(1);
      const y = oy + d * stepY;
      const fill = lvl === 0 ? PALETTE.sq[0] : PALETTE.sq[Math.min(4, lvl)];
      const pulse = lvl > 0
        ? `<animate attributeName="opacity" values="1;0.42;1" dur="2.2s" begin="${(w * 0.05).toFixed(2)}s" repeatCount="indefinite"/>`
        : '';
      gridSvg += `<rect x="${x}" y="${y}" width="14" height="14" rx="3" fill="${fill}">${pulse}</rect>`;
    }
  }

  const xL = (ox + 7).toFixed(1);
  const xR = (ox + (weeksN - 1) * stepX + 7).toFixed(1);
  const ys = Array.from({ length: 7 }, (_, d) => (oy + d * stepY + 7).toFixed(1));
  const snakePath = `M ${xL} ${ys[0]} L ${xR} ${ys[0]} L ${xR} ${ys[1]} L ${xL} ${ys[1]} L ${xL} ${ys[2]} L ${xR} ${ys[2]} L ${xR} ${ys[3]} L ${xL} ${ys[3]} L ${xL} ${ys[4]} L ${xR} ${ys[4]} L ${xR} ${ys[5]} L ${xL} ${ys[5]} L ${xL} ${ys[6]} L ${xR} ${ys[6]} L ${xR} ${ys[0]} Z`;

  let segsSvg = '';
  const dur = '22s';
  const baseOff = -4.2;
  for (let s = 12; s >= 1; s -= 1) {
    const sz = Math.max(8, 14.8 - s * 0.5);
    const half = (sz / 2).toFixed(1);
    const col = s <= 3 ? PALETTE.sq[4] : s <= 8 ? PALETTE.sq[3] : PALETTE.sq[2];
    const op = (1 - s * 0.055).toFixed(2);
    const beg = (baseOff + s * 0.115).toFixed(3);
    segsSvg += `<rect x="-${half}" y="-${half}" width="${sz.toFixed(1)}" height="${sz.toFixed(1)}" rx="4" fill="${col}" opacity="${op}">
      <animateMotion path="${snakePath}" dur="${dur}" begin="${beg}s" repeatCount="indefinite" rotate="auto"/>
    </rect>`;
  }

  const headSvg = `<g>
    <rect x="-8.5" y="-8.5" width="17" height="17" rx="4.5" fill="${PALETTE.hi}" stroke="${PALETTE.sq[3]}" stroke-width="2"/>
    <circle cx="3" cy="-3.2" r="1.8" fill="${PALETTE.btnTxt}"/>
    <circle cx="3" cy="3.2" r="1.8" fill="${PALETTE.btnTxt}"/>
    <animateMotion path="${snakePath}" dur="${dur}" begin="${baseOff.toFixed(3)}s" repeatCount="indefinite" rotate="auto"/>
  </g>`;

  const rightTxt = `${stats.stats.totalContribs} Contributions · ${stats.stats.longestStreak}-Day Streak`;
  const body = `<rect x="16" y="44" width="948" height="150" rx="10" fill="${PALETTE.bg}"/>${gridSvg}${segsSvg}${headSvg}`;
  return cardFrame(980, 212, 'CONTRIBUTION STREAK', rightTxt, body);
}

function buildFeaturedProjectSvg(repo) {
  const [line1, line2] = wrapTwoLines(repo.desc, 58);
  const body = `
    <rect x="444" y="18" width="14" height="14" rx="3" fill="${PALETTE.sq[3]}"/>
    <text x="20" y="64" fill="${PALETTE.txt}" font-family="${FONT_SANS}" font-size="12.5" opacity="0.88">${esc(line1)}</text>
    <text x="20" y="83" fill="${PALETTE.txt}" font-family="${FONT_SANS}" font-size="12.5" opacity="0.88">${esc(line2)}</text>
    <text x="20" y="110" fill="${PALETTE.muted}" font-family="${FONT_MONO}" font-size="12">${esc(repo.footer)} -&gt;</text>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 482 128" width="482" height="128">
  <rect x="0.5" y="0.5" width="481" height="127" rx="12" fill="${PALETTE.card}" stroke="${PALETTE.border}" stroke-width="1"/>
  <text x="20" y="30" fill="${PALETTE.txt}" font-family="${FONT_SANS}" font-size="14" font-weight="700">${esc(repo.name)}</text>
  ${body}
</svg>\n`;
}

function buildMilestonesSvg(stats) {
  const items = [
    ['HR', 'HackerRank Orchestrate — 3 Editions', 'Built autonomous AI agents across Sep, Oct & Dec editions'],
    ['CV', '4-Class PPE Safety Vision Pipeline', 'TensorFlow CNN detecting Both, Helmet_Only, Vest_Only, Neither'],
    ['N8', 'Self-Hosted n8n Automation Lab', 'End-to-end AI Agent Chat, Gmail Form & Sheets workflows'],
    ['GH', `${stats.repos} Public Projects · ${stats.totalContribs} Contributions`, 'Auto-updating mono-accent matrix synced across all repositories'],
  ];
  const cards = items
    .map(([code, title, desc], idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const x = 20 + col * 476;
      const y = 46 + row * 82;
      const badgeFill = PALETTE.sq[3 + (idx % 2)];
      return `<g>
        <rect x="${x}" y="${y}" width="464" height="72" rx="10" fill="${PALETTE.sub}" stroke="${PALETTE.border}"/>
        <rect x="${x + 14}" y="${y + 12}" width="28" height="28" rx="6" fill="${badgeFill}"/>
        <text x="${x + 28}" y="${y + 30}" text-anchor="middle" fill="${PALETTE.btnTxt}" font-family="${FONT_MONO}" font-size="12" font-weight="800">${esc(code)}</text>
        <text x="${x + 52}" y="${y + 30}" fill="${PALETTE.txt}" font-family="${FONT_SANS}" font-size="13.5" font-weight="700">${esc(title)}</text>
        <text x="${x + 14}" y="${y + 56}" fill="${PALETTE.txt}" font-family="${FONT_SANS}" font-size="12" opacity="0.82">${esc(desc)}</text>
      </g>`;
    })
    .join('');
  return cardFrame(980, 214, 'MILESTONES & TROPHIES', '', cards);
}

function buildConnectSvg() {
  const body = `
    <rect x="20" y="46" width="940" height="44" rx="10" fill="${PALETTE.sq[3]}"/>
    <text x="490" y="73" text-anchor="middle" fill="${PALETTE.btnTxt}" font-family="${FONT_MONO}" font-size="14" font-weight="800">CONNECT ON LINKEDIN -&gt;</text>`;
  return cardFrame(980, 110, 'CONNECT', 'Auto-Synced Every 2h · Live Stats', body);
}

function syncReadmeFeaturedBlock(featuredRepos) {
  if (!fs.existsSync(README_PATH) || !Array.isArray(featuredRepos) || featuredRepos.length === 0) return;
  const raw = fs.readFileSync(README_PATH, 'utf8');
  const startTag = '<!-- FEATURED_PROJECTS:START -->';
  const endTag = '<!-- FEATURED_PROJECTS:END -->';
  const si = raw.indexOf(startTag);
  const ei = raw.indexOf(endTag);
  if (si === -1 || ei === -1 || ei < si) return;

  const slotLink = (idx, repo) =>
    `  <a href="${repo.url}">\n    <img src="assets/project-slot-${idx + 1}.svg" alt="${esc(repo.name)}" width="49%" />\n  </a>`;

  const row1 = [0, 1]
    .filter((i) => featuredRepos[i])
    .map((i) => slotLink(i, featuredRepos[i]))
    .join('\n');
  const row2 = [2, 3]
    .filter((i) => featuredRepos[i])
    .map((i) => slotLink(i, featuredRepos[i]))
    .join('\n');

  const block = [
    startTag,
    row1 ? `<p align="center">\n${row1}\n</p>` : '',
    row2 ? `\n<p align="center">\n${row2}\n</p>` : '',
    endTag,
  ]
    .filter(Boolean)
    .join('\n');

  const updated = raw.slice(0, si) + block + raw.slice(ei + endTag.length);
  fs.writeFileSync(README_PATH, updated, 'utf8');
}

async function main() {
  const matrix = JSON.parse(fs.readFileSync(path.join(ASSETS_DIR, 'portrait_matrix.json'), 'utf8'));
  const snapshot = JSON.parse(fs.readFileSync(path.join(ASSETS_DIR, 'stats_snapshot.json'), 'utf8'));
  const live = await fetchLiveStats(snapshot);

  const outputs = [
    ['header-matrix.svg', buildHeaderMatrixSvg(matrix)],
    ['major-projects.svg', buildMajorProjectsSvg(live.majorLogs)],
    ['tech-stack.svg', buildTechStackSvg()],
    ['github-stats.svg', buildGithubStatsSvg(live.stats)],
    ['languages-waffle.svg', buildLanguagesWaffleSvg(live.languages)],
    ['streak-snake.svg', buildStreakSnakeSvg(live)],
    ['milestones-trophies.svg', buildMilestonesSvg(live.stats)],
    ['connect-linkedin.svg', buildConnectSvg()],
  ];

  const featured = (live.featuredRepos || []).slice(0, 4);
  featured.forEach((repo, idx) => {
    outputs.push([`project-slot-${idx + 1}.svg`, buildFeaturedProjectSvg(repo)]);
  });

  for (const [file, svg] of outputs) {
    fs.writeFileSync(path.join(ASSETS_DIR, file), svg, 'utf8');
  }
  syncReadmeFeaturedBlock(featured);
  console.log(`Generated ${outputs.length} SVG assets in ${ASSETS_DIR}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
