import React from 'react';
import { GRADE_BADGE_CLASSES } from '../utils/formatters.js';

export default function GradeBadge({ grade, gradeCode, prefix = '' }) {
  if (!grade) return null;
  const cls = GRADE_BADGE_CLASSES[gradeCode] || GRADE_BADGE_CLASSES.other;
  return (
    <span
      className={`inline-flex items-center rounded-md px-1.5 py-0.5 text-[11px] font-bold leading-none tracking-wide ${cls}`}
    >
      {prefix}
      {grade}
    </span>
  );
}
