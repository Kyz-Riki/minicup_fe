export const FORMAT_META = {
  league: {
    label: 'Liga (Full Round Robin)',
    shortLabel: 'Round Robin',
    badgeClass: 'bg-sky-500/20 text-sky-200 border-sky-400/30',
    desc: 'Semua peserta dalam 1 kelas saling bertemu menentukan klasemen tertinggi.',
  },
  pool_knockout: {
    label: 'Penyisihan Pool + Knockout',
    shortLabel: 'Pool + Knockout',
    badgeClass: 'bg-teal-400/20 text-teal-200 border-teal-300/30',
    desc: 'Penyisihan grup kecil (Pool), lalu peserta lolos bertanding di bagan sistem gugur.',
  },
  knockout_only: {
    label: 'Knockout Langsung',
    shortLabel: 'Knockout',
    badgeClass: 'bg-amber-400/20 text-amber-200 border-amber-300/30',
    desc: 'Langsung sistem gugur hingga Final dan Podium Juara.',
  },
};

export const TOURNAMENT_STATE_META = {
  draft: {
    label: 'Persiapan',
    pillClass: 'bg-slate-200 text-slate-700',
    dotClass: 'bg-slate-400',
  },
  ongoing: {
    label: 'Sedang Berlangsung',
    pillClass: 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/30',
    dotClass: 'bg-emerald-400 animate-pulse',
  },
  done: {
    label: 'Selesai',
    pillClass: 'bg-indigo-500/20 text-indigo-200 border border-indigo-400/30',
    dotClass: 'bg-indigo-400',
  },
  cancelled: {
    label: 'Dibatalkan',
    pillClass: 'bg-rose-500/20 text-rose-200 border border-rose-400/30',
    dotClass: 'bg-rose-400',
  },
};

export const MATCH_STATE_META = {
  draft: { label: 'Terjadwal', badgeClass: 'bg-slate-100 text-slate-600 border border-slate-200' },
  in_progress: {
    label: 'LIVE',
    badgeClass: 'bg-rose-50 text-rose-600 border border-rose-200 font-bold',
  },
  done: { label: 'Selesai', badgeClass: 'bg-emerald-50 text-emerald-700 border border-emerald-200' },
  cancelled: { label: 'Batal', badgeClass: 'bg-slate-100 text-slate-400 line-through' },
};

export const GRADE_BADGE_CLASSES = {
  a_plus: 'bg-rose-100 text-rose-700 border border-rose-200',
  a: 'bg-orange-100 text-orange-700 border border-orange-200',
  b_plus: 'bg-indigo-100 text-indigo-700 border border-indigo-200',
  b: 'bg-sky-100 text-sky-700 border border-sky-200',
  c: 'bg-emerald-100 text-emerald-700 border border-emerald-200',
  other: 'bg-slate-100 text-slate-600 border border-slate-200',
};

export const KO_ROUND_LABELS = {
  r32: '32 Besar',
  r16: '16 Besar',
  qf: '8 Besar',
  sf: 'Semifinal',
  third_place: 'Perebutan Juara 3',
  final: 'Final',
};

export function formatSigned(num) {
  const n = Number(num || 0);
  if (n > 0) return `+${n}`;
  return String(n);
}

export function getParticipantLabel(participant, slotLabel, isBye) {
  if (participant?.name) return participant.name;
  if (slotLabel) return slotLabel;
  return isBye ? 'BYE' : 'TBD';
}

export function formatDateTimeLabel(dtStr) {
  if (!dtStr) return '';
  // Input from API: "YYYY-MM-DD HH:MM"
  const parts = dtStr.split(' ');
  if (parts.length !== 2) return dtStr;
  const [datePart, timePart] = parts;
  const [y, m, d] = datePart.split('-').map(Number);
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  if (!y || !m || !d) return dtStr;
  return `${String(d).padStart(2, '0')} ${months[m - 1] || m} ${y}, ${timePart} WIB`;
}
