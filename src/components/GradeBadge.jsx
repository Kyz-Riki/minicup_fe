import React from 'react';
import { GRADE_BADGE_CLASSES } from '../utils/formatters.js';

export default function GradeBadge({
  grade,
  gradeCode,
  partnerGrade,
  partnerGradeCode,
  prefix = '',
}) {
  if (!grade && !partnerGrade) return null;
  const cls1 = GRADE_BADGE_CLASSES[gradeCode] || GRADE_BADGE_CLASSES.other;
  const cls2 = GRADE_BADGE_CLASSES[partnerGradeCode] || GRADE_BADGE_CLASSES.other;

  if (partnerGrade) {
    return (
      <span className="inline-flex shrink-0 items-center gap-0.5">
        {grade && (
          <span
            className={`inline-flex items-center rounded-md px-1.5 py-0.5 text-[10px] font-bold leading-none tracking-wide ${cls1}`}
          >
            {prefix}
            {grade}
          </span>
        )}
        <span
          className={`inline-flex items-center rounded-md px-1.5 py-0.5 text-[10px] font-bold leading-none tracking-wide ${cls2}`}
        >
          {partnerGrade}
        </span>
      </span>
    );
  }

  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-md px-1.5 py-0.5 text-[11px] font-bold leading-none tracking-wide ${cls1}`}
    >
      {prefix}
      {grade}
    </span>
  );
}
