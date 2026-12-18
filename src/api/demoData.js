/**
 * Dataset simulasi lokal (Mode Demo) — 8 Pool (4 Kiri + 4 Kanan) -> 8 Besar -> Semifinal -> Final
 * lengkap dengan Deuce/Jus, 3 Kelas Terpisah (Grade A+ & A, Grade B, Grade C), dan Juara 3 Bersama.
 */

const DEMO_TOURNAMENT = {
  id: 999,
  code: 'MC/2026/DEMO',
  name: 'Mini Cup Tenis Meja 2026 (Mode Demo)',
  sport_code: 'table_tennis',
  sport_name: 'Tenis Meja',
  scoring_type: 'set_based',
  format: 'pool_knockout',
  third_place_mode: 'shared',
  state: 'ongoing',
  best_of_label: 'Best of 5 (3 Set, 11 Poin, Deuce/Jus)',
  sets_to_win: 3,
  max_sets: 5,
  points_per_set: 11,
  use_deuce: true,
  allow_draw: false,
  win_points: 2,
  draw_points: 0,
  loss_points: 1,
  forfeit_loss_points: 0,
  date_start: '2026-12-19',
  date_end: '2026-12-20',
  location: 'GOR Perusahaan (Meja 1 - 3)',
  divisions: [
    { id: 1, code: 'A_PLUS_A', name: 'Grade A+ & A', sequence: 10 },
    { id: 2, code: 'B', name: 'Grade B', sequence: 20 },
    { id: 3, code: 'C', name: 'Grade C', sequence: 30 },
  ],
};

export const DEMO_SPORTS_RESPONSE = {
  ok: true,
  sports: [
    {
      id: 1,
      code: 'table_tennis',
      name: 'Tenis Meja',
      scoring_type: 'set_based',
      best_of_label: 'Best of 5 (3 Set Kemenangan)',
      tournaments: [DEMO_TOURNAMENT],
    },
  ],
};

function makePool(id, side, table, time, p1, p2, p3) {
  const rows = [
    { rank: 1, participant_id: p1[0], name: p1[1], department: p1[2], grade_code: 'a_plus', grade: 'A+', pool_id: id, pool_name: `Pool ${id}`, matches_played: 2, wins: 2, draws: 0, losses: 0, walkover_losses: 0, sets_won: 6, sets_lost: 1, set_diff: 5, set_ratio: 6, points_scored: 76, points_conceded: 55, point_diff: 21, point_ratio: 1.38, standing_points: 4, is_qualified: true },
    { rank: 2, participant_id: p2[0], name: p2[1], department: p2[2], grade_code: 'a', grade: 'A', pool_id: id, pool_name: `Pool ${id}`, matches_played: 2, wins: 1, draws: 0, losses: 1, walkover_losses: 0, sets_won: 4, sets_lost: 4, set_diff: 0, set_ratio: 1, points_scored: 72, points_conceded: 70, point_diff: 2, point_ratio: 1.03, standing_points: 3, is_qualified: false },
    { rank: 3, participant_id: p3[0], name: p3[1], department: p3[2], grade_code: 'a', grade: 'A', pool_id: id, pool_name: `Pool ${id}`, matches_played: 2, wins: 0, draws: 0, losses: 2, walkover_losses: 0, sets_won: 1, sets_lost: 6, set_diff: -5, set_ratio: 0.17, points_scored: 51, points_conceded: 74, point_diff: -23, point_ratio: 0.69, standing_points: 2, is_qualified: false },
  ];
  return {
    id,
    code: `P${id}`,
    name: `Pool ${id}`,
    sequence: id,
    bracket_side: side,
    table_number: table,
    schedule: `2026-12-19 ${time}`,
    qualifiers_count: 1,
    is_completed: true,
    standings: rows,
  };
}

const DEMO_POOLS_A = [
  makePool(1, 'left', 'Meja 1', '08:30', [1, 'Alan Anugrah', 'IT Infra'], [2, 'Budi Santoso', 'QC'], [3, 'Candra Putra', 'Produksi']),
  makePool(2, 'left', 'Meja 2', '08:30', [4, 'Dodi Pratama', 'Engineering'], [5, 'Eko Saputra', 'HRGA'], [6, 'Fajar Hidayat', 'Finance']),
  makePool(3, 'left', 'Meja 3', '08:30', [7, 'Gilang Ramadhan', 'IT Infra'], [8, 'Hendra Wijaya', 'Warehouse'], [9, 'Indra Kusuma', 'Maintenance']),
  makePool(4, 'left', 'Meja 1', '09:15', [10, 'Joko Susilo', 'Produksi'], [11, 'Kevin Pratama', 'PPIC'], [12, 'Lukman Hakim', 'Purchasing']),
  makePool(5, 'right', 'Meja 2', '09:15', [13, 'Maman Suherman', 'QC'], [14, 'Nanda Putra', 'HRGA'], [15, 'Oki Setiawan', 'Sales']),
  makePool(6, 'right', 'Meja 3', '09:15', [16, 'Panji Saputra', 'Engineering'], [17, 'Qori Ahmad', 'Finance'], [18, 'Rudi Hartono', 'Produksi']),
  makePool(7, 'right', 'Meja 1', '10:00', [19, 'Slamet Riyadi', 'Warehouse'], [20, 'Tebe Nugroho', 'Maintenance'], [21, 'Udin Pratama', 'PPIC']),
  makePool(8, 'right', 'Meja 2', '10:00', [22, 'Wildan Hakim', 'IT Infra'], [23, 'Yogi Prasetyo', 'QC'], [24, 'Zaki Mahendra', 'Sales']),
];

const GRADE_B_ROWS = [
  { rank: 1, participant_id: 31, name: 'Agung Wibowo', department: 'QC', grade_code: 'b', grade: 'B', pool_id: null, pool_name: null, matches_played: 2, wins: 2, draws: 0, losses: 0, walkover_losses: 0, sets_won: 6, sets_lost: 1, set_diff: 5, set_ratio: 6, points_scored: 75, points_conceded: 53, point_diff: 22, point_ratio: 1.42, standing_points: 4, is_qualified: false },
  { rank: 2, participant_id: 32, name: 'Bagus Setiawan', department: 'HRGA', grade_code: 'b', grade: 'B', pool_id: null, pool_name: null, matches_played: 2, wins: 1, draws: 0, losses: 1, walkover_losses: 0, sets_won: 4, sets_lost: 4, set_diff: 0, set_ratio: 1, points_scored: 70, points_conceded: 68, point_diff: 2, point_ratio: 1.03, standing_points: 3, is_qualified: false },
  { rank: 3, participant_id: 33, name: 'Dimas Prakoso', department: 'Sales', grade_code: 'b', grade: 'B', pool_id: null, pool_name: null, matches_played: 2, wins: 0, draws: 0, losses: 2, walkover_losses: 0, sets_won: 1, sets_lost: 6, set_diff: -5, set_ratio: 0.17, points_scored: 47, points_conceded: 71, point_diff: -24, point_ratio: 0.66, standing_points: 2, is_qualified: false },
];

const GRADE_C_ROWS = [
  { rank: 1, participant_id: 41, name: 'Putri Lestari', department: 'Finance', grade_code: 'c', grade: 'C', pool_id: null, pool_name: null, matches_played: 1, wins: 1, draws: 0, losses: 0, walkover_losses: 0, sets_won: 3, sets_lost: 0, set_diff: 3, set_ratio: 3, points_scored: 33, points_conceded: 20, point_diff: 13, point_ratio: 1.65, standing_points: 2, is_qualified: false },
  { rank: 2, participant_id: 42, name: 'Rina Sari', department: 'Admin', grade_code: 'c', grade: 'C', pool_id: null, pool_name: null, matches_played: 1, wins: 0, draws: 0, losses: 1, walkover_losses: 0, sets_won: 0, sets_lost: 3, set_diff: -3, set_ratio: 0, points_scored: 20, points_conceded: 33, point_diff: -13, point_ratio: 0.61, standing_points: 1, is_qualified: false },
];

export const DEMO_STANDINGS_RESPONSE = {
  ok: true,
  tournament: DEMO_TOURNAMENT,
  divisions: [
    {
      id: 1,
      code: 'A_PLUS_A',
      name: 'Grade A+ & A',
      has_pools: true,
      pools: DEMO_POOLS_A,
      standings: DEMO_POOLS_A.flatMap((p) => p.standings),
    },
    { id: 2, code: 'B', name: 'Grade B', has_pools: false, pools: [], standings: GRADE_B_ROWS },
    { id: 3, code: 'C', name: 'Grade C', has_pools: false, pools: [], standings: GRADE_C_ROWS },
  ],
};

function pObj(id, name, department, gradeCode = 'a_plus', grade = 'A+') {
  return { id, name, department, grade_code: gradeCode, grade };
}

function makeSetMatch({
  id, ref, divId = 1, divCode = 'A_PLUS_A', divName = 'Grade A+ & A',
  stage = 'knockout', poolId = null, poolName = null,
  koRound = null, koLabel = null, side = 'left', pos = 1,
  nextId = null, nextSlot = null, roundNum = 1,
  date, table, slotA = '', slotB = '', pa, pb,
  state = 'done', sets = [], notes = '',
}) {
  let sa = 0; let sb = 0; let pta = 0; let ptb = 0; let hasDeuce = false;
  const setObjs = sets.map(([a, b], idx) => {
    pta += a; ptb += b;
    const isDeuce = Math.min(a, b) >= 10;
    if (isDeuce) hasDeuce = true;
    const ws = a > b ? 'a' : 'b';
    if (ws === 'a') sa += 1; else sb += 1;
    return { set_number: idx + 1, score_a: a, score_b: b, is_deuce: isDeuce, is_valid: true, winner_side: ws, winner_id: ws === 'a' ? pa?.id : pb?.id };
  });
  const winner = state === 'done' ? (sa > sb ? pa : pb) : null;
  return {
    id, reference: ref, name: `[${divName}] ${pa?.name || slotA} vs ${pb?.name || slotB}`,
    division_id: divId, division_code: divCode, division_name: divName,
    stage, pool_id: poolId, pool_name: poolName,
    knockout_round: koRound, knockout_round_label: koLabel, bracket_side: side, bracket_position: pos,
    next_match_id: nextId, next_match_slot: nextSlot, round_number: roundNum,
    match_date: date, table_number: table, slot_a_label: slotA, slot_b_label: slotB,
    participant_a: pa, participant_b: pb, state, is_bye: false, is_walkover: false,
    has_deuce_set: hasDeuce, scoring_type: 'set_based',
    sets_won_a: sa, sets_won_b: sb, total_points_a: pta, total_points_b: ptb,
    score_display: `${sa} - ${sb}`,
    set_score_summary: sets.map(([a, b]) => `${a}-${b}`).join(', '),
    sets: setObjs, winner_id: winner?.id || null, winner_name: winner?.name || null,
    is_draw: false, notes,
  };
}

const P_ALAN = pObj(1, 'Alan Anugrah', 'IT Infra');
const P_BUDI = pObj(2, 'Budi Santoso', 'QC', 'a', 'A');
const P_DODI = pObj(4, 'Dodi Pratama', 'Engineering');
const P_GILANG = pObj(7, 'Gilang Ramadhan', 'IT Infra');
const P_JOKO = pObj(10, 'Joko Susilo', 'Produksi');
const P_MAMAN = pObj(13, 'Maman Suherman', 'QC');
const P_PANJI = pObj(16, 'Panji Saputra', 'Engineering');
const P_SLAMET = pObj(19, 'Slamet Riyadi', 'Warehouse');
const P_WILDAN = pObj(22, 'Wildan Hakim', 'IT Infra');

export const DEMO_MATCHES = [
  // Sample Pool Match
  makeSetMatch({
    id: 100, ref: 'MCH/2026/0010', stage: 'group', poolId: 1, poolName: 'Pool 1',
    date: '2026-12-19 08:30', table: 'Meja 1', pa: P_ALAN, pb: P_BUDI,
    sets: [[11, 8], [12, 10], [9, 11], [11, 6]], notes: 'Pertandingan penyisihan Pool 1 dengan Deuce di Set 2.',
  }),
  // 8 Besar (4 Matches: 2 Left, 2 Right)
  makeSetMatch({
    id: 101, ref: 'MCH/2026/0101', koRound: 'qf', koLabel: '8 Besar', side: 'left', pos: 1,
    nextId: 105, nextSlot: 'a', roundNum: 1, date: '2026-12-19 13:00', table: 'Meja 1',
    slotA: 'Juara Pool 1', slotB: 'Juara Pool 2', pa: P_ALAN, pb: P_DODI,
    sets: [[11, 7], [12, 10], [11, 8]],
  }),
  makeSetMatch({
    id: 102, ref: 'MCH/2026/0102', koRound: 'qf', koLabel: '8 Besar', side: 'left', pos: 2,
    nextId: 105, nextSlot: 'b', roundNum: 1, date: '2026-12-19 13:00', table: 'Meja 2',
    slotA: 'Juara Pool 3', slotB: 'Juara Pool 4', pa: P_GILANG, pb: P_JOKO,
    sets: [[11, 9], [8, 11], [11, 7], [11, 9]],
  }),
  makeSetMatch({
    id: 103, ref: 'MCH/2026/0103', koRound: 'qf', koLabel: '8 Besar', side: 'right', pos: 3,
    nextId: 106, nextSlot: 'a', roundNum: 1, date: '2026-12-19 13:00', table: 'Meja 3',
    slotA: 'Juara Pool 5', slotB: 'Juara Pool 6', pa: P_MAMAN, pb: P_PANJI,
    sets: [[9, 11], [11, 8], [13, 11], [11, 7]],
  }),
  makeSetMatch({
    id: 104, ref: 'MCH/2026/0104', koRound: 'qf', koLabel: '8 Besar', side: 'right', pos: 4,
    nextId: 106, nextSlot: 'b', roundNum: 1, date: '2026-12-19 13:45', table: 'Meja 1',
    slotA: 'Juara Pool 7', slotB: 'Juara Pool 8', pa: P_SLAMET, pb: P_WILDAN,
    sets: [[8, 11], [11, 9], [7, 11], [9, 11]],
  }),
  // Semifinal (2 Matches: 1 Left, 1 Right)
  makeSetMatch({
    id: 105, ref: 'MCH/2026/0105', koRound: 'sf', koLabel: 'Semifinal', side: 'left', pos: 1,
    nextId: 107, nextSlot: 'a', roundNum: 2, date: '2026-12-19 14:30', table: 'Meja 1',
    slotA: 'Pemenang 8 Besar #1', slotB: 'Pemenang 8 Besar #2', pa: P_ALAN, pb: P_GILANG,
    sets: [[11, 9], [9, 11], [13, 11], [8, 11], [12, 10]],
    notes: 'Semifinal sengit 5 set dengan dua kali Deuce!',
  }),
  makeSetMatch({
    id: 106, ref: 'MCH/2026/0106', koRound: 'sf', koLabel: 'Semifinal', side: 'right', pos: 2,
    nextId: 107, nextSlot: 'b', roundNum: 2, date: '2026-12-19 14:30', table: 'Meja 2',
    slotA: 'Pemenang 8 Besar #3', slotB: 'Pemenang 8 Besar #4', pa: P_MAMAN, pb: P_WILDAN,
    sets: [[11, 8], [8, 11], [9, 11], [10, 12]],
  }),
  // Final (LIVE!)
  makeSetMatch({
    id: 107, ref: 'MCH/2026/0107', koRound: 'final', koLabel: 'Final', side: 'center', pos: 1,
    roundNum: 3, date: '2026-12-19 15:15', table: 'Meja 1',
    slotA: 'Pemenang Semifinal 1', slotB: 'Pemenang Semifinal 2', pa: P_ALAN, pb: P_WILDAN,
    state: 'in_progress', sets: [[11, 8], [8, 11], [12, 10]],
    notes: 'Final Grade A+ & A sedang berlangsung di Meja Utama!',
  }),
  // Grade B & C matches
  makeSetMatch({
    id: 201, ref: 'MCH/2026/0201', divId: 2, divCode: 'B', divName: 'Grade B',
    stage: 'group', date: '2026-12-19 10:30', table: 'Meja 3',
    pa: pObj(31, 'Agung Wibowo', 'QC', 'b', 'B'),
    pb: pObj(32, 'Bagus Setiawan', 'HRGA', 'b', 'B'),
    sets: [[11, 8], [9, 11], [11, 7], [11, 8]],
  }),
  makeSetMatch({
    id: 301, ref: 'MCH/2026/0301', divId: 3, divCode: 'C', divName: 'Grade C',
    stage: 'group', date: '2026-12-19 11:15', table: 'Meja 2',
    pa: pObj(41, 'Putri Lestari', 'Finance', 'c', 'C'),
    pb: pObj(42, 'Rina Sari', 'Admin', 'c', 'C'),
    sets: [[11, 6], [11, 7], [11, 7]],
  }),
];

export const DEMO_BRACKET_RESPONSE = {
  ok: true,
  tournament: DEMO_TOURNAMENT,
  brackets: [
    {
      division: { id: 1, code: 'A_PLUS_A', name: 'Grade A+ & A' },
      pools_left: DEMO_POOLS_A.filter((p) => p.bracket_side === 'left'),
      pools_right: DEMO_POOLS_A.filter((p) => p.bracket_side === 'right'),
      knockout_rounds: {
        qf: DEMO_MATCHES.filter((m) => m.knockout_round === 'qf'),
        sf: DEMO_MATCHES.filter((m) => m.knockout_round === 'sf'),
        final: DEMO_MATCHES.filter((m) => m.knockout_round === 'final'),
      },
      has_knockout: true,
      podium: {
        champion: null,
        runner_up: null,
        third_places: [P_GILANG, P_MAMAN],
      },
    },
    {
      division: { id: 2, code: 'B', name: 'Grade B' },
      pools_left: [],
      pools_right: [],
      knockout_rounds: {},
      has_knockout: false,
      podium: { champion: null, runner_up: null, third_places: [] },
    },
    {
      division: { id: 3, code: 'C', name: 'Grade C' },
      pools_left: [],
      pools_right: [],
      knockout_rounds: {},
      has_knockout: false,
      podium: { champion: null, runner_up: null, third_places: [] },
    },
  ],
};
