import React from 'react';

export type ConfidenceLevel = 'high' | 'medium' | 'low' | 'conflict';

export interface ConfidenceBadgeProps {
  level: ConfidenceLevel;
  label?: string;
  size?: 'sm' | 'md' | 'lg';
  showIcon?: boolean;
}

const CONFIDENCE_CONFIG: Record<ConfidenceLevel, { 
  icon: string; 
  text: string; 
  bgColor: string; 
  fgColor: string;
  borderColor: string;
}> = {
  high: {
    icon: '✓',
    text: 'High',
    bgColor: 'var(--status-high-bg, #DCFCE7)',
    fgColor: 'var(--status-high-fg, #166534)',
    borderColor: 'var(--status-high-fg, #166534)',
  },
  medium: {
    icon: '◐',
    text: 'Medium',
    bgColor: 'var(--status-med-bg, #FEF3C7)',
    fgColor: 'var(--status-med-fg, #92400E)',
    borderColor: 'var(--status-med-fg, #92400E)',
  },
  low: {
    icon: '▲',
    text: 'Low',
    bgColor: 'var(--status-low-bg, #FEE2E2)',
    fgColor: 'var(--status-low-fg, #991B1B)',
    borderColor: 'var(--status-low-fg, #991B1B)',
  },
  conflict: {
    icon: '!',
    text: 'Math Check Conflict',
    bgColor: 'var(--status-low-bg, #FEE2E2)',
    fgColor: 'var(--status-low-fg, #991B1B)',
    borderColor: 'var(--status-low-fg, #991B1B)',
  },
};

const SIZE_CLASSES = {
  sm: 'px-2 py-0.5 text-xs gap-1',
  md: 'px-3 py-1 text-sm gap-1.5',
  lg: 'px-4 py-1.5 text-base gap-2',
};

export function ConfidenceBadge({ 
  level, 
  label, 
  size = 'md', 
  showIcon = true 
}: ConfidenceBadgeProps) {
  const config = CONFIDENCE_CONFIG[level];
  const displayLabel = label || config.text;
  
  return (
    <span
      className={`inline-flex items-center ${SIZE_CLASSES[size]} rounded-full border font-medium`}
      style={{
        backgroundColor: config.bgColor,
        color: config.fgColor,
        borderColor: config.borderColor,
        borderWidth: '2px',
      }}
      role="status"
      aria-label={`${displayLabel} confidence`}
    >
      {showIcon && (
        <span aria-hidden="true" style={{ fontWeight: 'bold' }}>
          {config.icon}
        </span>
      )}
      <span>{displayLabel}</span>
    </span>
  );
}

export interface ElementConfidenceChipProps {
  element: 'problem_number' | 'printed_equation' | 'handwritten_work' | 'critical_symbols' | 'diagram_labels';
  level: ConfidenceLevel;
  onClick?: () => void;
}

const ELEMENT_LABELS: Record<ElementConfidenceChipProps['element'], string> = {
  problem_number: 'Problem #',
  printed_equation: 'Printed Eq',
  handwritten_work: 'Handwritten',
  critical_symbols: 'Critical Symbols',
  diagram_labels: 'Diagram Labels',
};

export function ElementConfidenceChip({ element, level, onClick }: ElementConfidenceChipProps) {
  const config = CONFIDENCE_CONFIG[level];
  const label = ELEMENT_LABELS[element];
  const isFlagged = level === 'low' || level === 'conflict' || level === 'medium';
  
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex items-center gap-1.5 px-3 py-2 rounded-lg border-2 transition-all focus:outline-none focus:ring-2 focus:ring-offset-2"
      style={{
        backgroundColor: isFlagged ? config.bgColor : 'var(--bg-surface)',
        color: isFlagged ? config.fgColor : 'var(--text-primary)',
        borderColor: isFlagged ? config.borderColor : 'var(--border-default)',
        minWidth: '44px',
        minHeight: '44px',
      }}
      aria-label={`${label}: ${config.text} confidence${isFlagged ? ', needs review' : ''}`}
    >
      <span className="font-medium">{label}</span>
      <ConfidenceBadge level={level} size="sm" showIcon={true} />
    </button>
  );
}
