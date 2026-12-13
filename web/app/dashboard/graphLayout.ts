import type { GChangeset, GSession, GSymbol } from './types';

type Point = { x: number; y: number };
type Tile = Point & ({ kind: 'session'; data: GSession } | { kind: 'symbol'; data: GSymbol });

// Keep each session immediately above its contracts. Input order comes from
// the filtered symbol window, not the independent session query.
export function graphLayout(
  sessions: GSession[],
  symbols: GSymbol[],
  changes: Map<string, GChangeset>,
  available: number,
) {
  const owners = new Map(sessions.map((s) => [s.id, s]));
  const groups = new Map<string, { session?: GSession; symbols: GSymbol[] }>();
  for (const symbol of symbols) {
    const id = changes.get(symbol.changeset_id)?.session_id;
    const session = id ? owners.get(id) : undefined;
    const key = session ? 'session:' + session.id : 'unlinked:' + symbol.id;
    const group = groups.get(key);
    if (group) group.symbols.push(symbol);
    else groups.set(key, { session, symbols: [symbol] });
  }
  const cols = Math.max(1, Math.min(3, groups.size, Math.floor(available / 246)));
  const cell = Math.max(180, Math.min(266, Math.floor(available / cols)));
  const card = cell - 40;
  const width = cols * cell;
  const tiles: Tile[] = [];
  const sessionsAt = new Map<string, Point>(),
    symbolsAt = new Map<string, Point>();
  const heights = Array<number>(cols).fill(16);
  for (const { session, symbols: members } of groups.values()) {
    const col = heights.indexOf(Math.min(...heights));
    const x = 20 + cell * col;
    if (session) {
      const point = { x, y: heights[col] };
      sessionsAt.set(session.id, point);
      tiles.push({ ...point, kind: 'session', data: session });
      heights[col] += 100;
    }
    for (const symbol of members) {
      const point = { x, y: heights[col] };
      symbolsAt.set(symbol.id, point);
      tiles.push({ ...point, kind: 'symbol', data: symbol });
      heights[col] += 108;
    }
  }
  const height = Math.max(...heights);
  // The inner gutter carries session links and the outer one carries arrows.
  function ownership(a: Point, b: Point) {
    return b.y - a.y === 100
      ? `M ${a.x + card / 2} ${a.y + 70} V ${b.y}`
      : `M ${a.x} ${a.y + 35} h -10 V ${b.y + 35} H ${b.x}`;
  }
  function link(a: Point, b: Point) {
    const start = a.x + card,
      end = b.x + card;
    if (a === b) return `M ${start} ${a.y + 16} h 13 v 38 H ${end}`;
    if (a.y === b.y) return `M ${a.x + card / 2} ${a.y + 70} c 0 32 ${b.x - a.x} 32 ${b.x - a.x} 0`;
    // Connect vertically outside all cards. Cross-column runs use the bottom
    // margin so a shorter column cannot put a label over the line.
    if (a.x === b.x) return `M ${start} ${a.y + 35} h 12 V ${b.y + 35} H ${end}`;
    return `M ${start} ${a.y + 35} h 12 V ${height - 10} H ${end + 12} V ${b.y + 35} H ${end}`;
  }
  return { card, width, height, tiles, sessionsAt, symbolsAt, ownership, link };
}
