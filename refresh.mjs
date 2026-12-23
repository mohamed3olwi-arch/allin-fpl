import { writeFileSync, mkdirSync, readFileSync } from 'node:fs';

const cfg = JSON.parse(readFileSync(new URL('../config.json', import.meta.url), 'utf8'));
const OUT = new URL('../data/', import.meta.url);
mkdirSync(OUT, { recursive: true });

const UA = 'ALLIN-FPL/1.0 (static site snapshot; read-only)';
const BASE = 'https://fantasy.premierleague.com/api';
const PL = 'https://footballapi.pulselive.com/football';

async function getJSON(url, origin) {
  const headers = { 'User-Agent': UA, Accept: 'application/json' };
  if (origin) headers.Origin = origin;
  const r = await fetch(url, { headers });
  if (!r.ok) throw new Error(`${r.status} ${url}`);
  return r.json();
}
const write = (name, data) => {
  writeFileSync(new URL(name, OUT), JSON.stringify(data));
  console.log(`  ${name} ${(JSON.stringify(data).length / 1024).toFixed(0)} KB`);
};

async function main() {
  console.log('ALLIN FPL snapshot', new Date().toISOString());
  const bootstrap = await getJSON(`${BASE}/bootstrap-static/`);
  write('bootstrap.json', bootstrap);

  const fixtures = await getJSON(`${BASE}/fixtures/`);
  write('fixtures.json', fixtures);

  const current = bootstrap.events.find((e) => e.is_current) || [...bootstrap.events].reverse().find((e) => e.finished);
  const next = bootstrap.events.find((e) => e.is_next) || bootstrap.events.find((e) => !e.finished);

  const status = await getJSON(`${BASE}/event-status/`).catch(() => null);
  if (status) write('event-status.json', status);

  if (current) {
    const live = await getJSON(`${BASE}/event/${current.id}/live/`).catch(() => null);
    if (live) write('live.json', live);
  }

  const entryId = cfg.entry_id;
  const entry = await getJSON(`${BASE}/entry/${entryId}/`);
  write('entry.json', entry);

  const history = await getJSON(`${BASE}/entry/${entryId}/history/`).catch(() => null);
  if (history) write('history.json', history);

  const transfers = await getJSON(`${BASE}/entry/${entryId}/transfers/`).catch(() => []);
  write('transfers.json', transfers);

  let picks = null, picksGw = null;
  const startGw = current ? current.id : (next ? next.id - 1 : 1);
  for (let gw = startGw; gw >= Math.max(1, startGw - 3); gw--) {
    const p = await getJSON(`${BASE}/entry/${entryId}/event/${gw}/picks/`).catch(() => null);
    if (p && p.picks && p.picks.length) { picks = p; picksGw = gw; break; }
  }
  if (picks) write('picks.json', { ...picks, event: picksGw });

  const leagues = (entry.leagues?.classic || []).slice(0, cfg.leagues_to_snapshot || 3);
  const leagueData = [];
  for (const l of leagues) {
    const st = await getJSON(`${BASE}/leagues-classic/${l.id}/standings/`).catch(() => null);
    if (st) leagueData.push({ id: l.id, name: l.name, standings: st.standings, league: st.league });
  }
  write('leagues.json', leagueData);

  const plFixtures = await getJSON(`${PL}/fixtures?comps=1&compSeasons=${cfg.comp_season_id}&page=0&pageSize=40&sort=asc&altIds=true`, 'https://www.premierleague.com').catch(() => null);
  if (plFixtures) write('matchcentre.json', plFixtures.content || []);

  write('meta.json', {
    generated_at: new Date().toISOString(),
    entry_id: entryId,
    season: cfg.season,
    current_event: current ? current.id : null,
    next_event: next ? next.id : null,
    picks_event: picksGw,
    players: bootstrap.elements.length,
    teams: bootstrap.teams.length,
    sources: ['fantasy.premierleague.com/api', 'footballapi.pulselive.com'],
  });
  console.log('done');
}

main().catch((e) => { console.error('snapshot failed:', e.message); process.exit(1); });
