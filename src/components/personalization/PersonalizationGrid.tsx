"use client";

import React from 'react';
import { type Preferences, type Preset, type CuratedSwatch, type Density, type Emblem, type FontScale, type Spacing, type InputModality } from './ThemeProvider';
import { type ColorValidationResult } from './contrast';

// ============================================================================
// Constants
// ============================================================================

const PRESETS: Array<{ id: Preset; name: string; grade: string; description: string; emoji: string }> = [
  { id: 'explorer', name: 'Explorer', grade: 'K', description: 'Welcome, Explorer! Ask big questions, try things out, and discover how things work.', emoji: '👑' },
  { id: 'adventurer', name: 'Adventurer', grade: '4th', description: 'Question how it works. Make mistakes safely. Figure it out your way.', emoji: '⚡' },
  { id: 'challenger', name: 'Challenger', grade: '6th', description: "Don't just accept it. Figure it out. Your workspace, your pace.", emoji: '✕' },
  { id: 'studio', name: 'Studio', grade: '10th', description: 'Misfit Theory Studio — Question. Explore. Build. Learn.', emoji: '▶' },
];

const DENSITIES: Array<{ id: Density; label: string; description: string }> = [
  { id: 'spacious', label: 'Spacious', description: 'Extra room to breathe' },
  { id: 'balanced', label: 'Balanced', description: 'Comfortable default' },
  { id: 'compact', label: 'Compact', description: 'More content on screen' },
];

const EMBLEMS: Array<{ id: Emblem; label: string; svg: string }> = [
  { id: 'crown', label: 'Crown', svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2L15 8.5H21L17 12.5L19 19L12 15.5L5 19L7 12.5L3 8.5H9L12 2Z"/></svg>' },
  { id: 'bolt', label: 'Energy Bolt', svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M13 2L3 14h10l-1 8 10-16h-10l1-8z"/></svg>' },
  { id: 'x', label: 'Build X', svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M18 6L6 18M6 6l12 12"/></svg>' },
  { id: 'forward', label: 'Forward >>>', svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M5 12h14M12 5l7 7-7 7"/></svg>' },
  { id: 'ring', label: 'Explore Ring', svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/></svg>' },
];

const FONT_SCALES: Array<{ value: FontScale; label: string }> = [
  { value: 100, label: '100%' },
  { value: 112, label: '112.5%' },
  { value: 125, label: '125%' },
  { value: 140, label: '140%' },
];

const SPACING_OPTIONS: Array<{ id: Spacing; label: string; description: string }> = [
  { id: 'standard', label: 'Standard', description: 'Default line height & spacing' },
  { id: 'relaxed', label: 'Relaxed', description: 'More breathing room' },
  { id: 'extra', label: 'Extra', description: 'Maximum readability' },
];

const INPUT_MODALITIES: Array<{ id: InputModality; label: string; description: string; future?: boolean }> = [
  { id: 'keyboard', label: 'Keyboard', description: 'Physical or on-screen keyboard' },
  { id: 'touch', label: 'Touch & Math Keypad', description: 'Touch-optimized with math symbols' },
  { id: 'voice', label: 'Voice-Ready', description: 'Voice input activates in a future update', future: true },
];

// ============================================================================
// Type Definitions for RadioGroup Options
// ============================================================================

interface RadioOption {
  id: string;
  label?: string;
  [key: string]: unknown;
}

interface PresetOption extends RadioOption {
  name: string;
  grade: string;
  emoji: string;
}

interface DensityOption extends RadioOption {
  label: string;
  description: string;
}

interface EmblemOption extends RadioOption {
  label: string;
  svg: string;
}

interface SpacingOption extends RadioOption {
  label: string;
  description: string;
}

interface ModalityOption extends RadioOption {
  label: string;
  description: string;
  future?: boolean;
}

// ============================================================================
// Styles (defined first to avoid forward reference issues)
// ============================================================================

const layerCardStyles: React.CSSProperties = {
  border: '1px solid var(--border-default)',
  borderRadius: 'var(--radius-card)',
  padding: 'var(--space-4)',
  backgroundColor: 'var(--bg-surface)',
};

const legendStyles: React.CSSProperties = {
  fontWeight: 600,
  fontSize: 'var(--text-lg)',
  color: 'var(--text-primary)',
  padding: '0 var(--space-2)',
  display: 'flex',
  alignItems: 'center',
  gap: 'var(--space-2)',
};

const descriptionStyles: React.CSSProperties = {
  margin: '0 0 var(--space-3) 0',
  fontSize: 'var(--text-sm)',
  color: 'var(--text-secondary)',
};

const childrenWrapperStyles: React.CSSProperties = {
  paddingLeft: 0,
};

const radioGroupStyles = (orientation: 'horizontal' | 'vertical'): React.CSSProperties => ({
  display: 'flex',
  flexDirection: orientation === 'horizontal' ? 'row' : 'column',
  gap: 'var(--space-2)',
  flexWrap: orientation === 'horizontal' ? 'wrap' : 'nowrap',
});

const labelStyles: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  cursor: 'pointer',
  transition: 'all var(--motion-fast)',
};

const radioInputStyles: React.CSSProperties = {
  position: 'absolute',
  opacity: 0,
  pointerEvents: 'none',
};

// Preview Styles
const previewContainerStyles: React.CSSProperties = {
  border: '1px solid var(--border-default)',
  borderRadius: 'var(--radius-card)',
  padding: 'var(--space-6)',
  backgroundColor: 'var(--bg-surface)',
  minHeight: 200,
  position: 'relative',
  overflow: 'hidden',
};

const paperGrainOverlayStyles: React.CSSProperties = {
  position: 'absolute',
  inset: 0,
  backgroundImage: 'var(--texture-paper-grain)',
  opacity: 0.05,
  pointerEvents: 'none',
};

const previewContentStyles: React.CSSProperties = {
  position: 'relative',
  zIndex: 1,
};

const previewHeaderStyles: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 'var(--space-3)',
  marginBottom: 'var(--space-4)',
  paddingBottom: 'var(--space-3)',
  borderBottom: '1px solid var(--border-default)',
};

const emblemContainerStyles: React.CSSProperties = {
  width: 40,
  height: 40,
  borderRadius: 'var(--radius-full)',
  backgroundColor: 'var(--accent-primary)',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  color: 'var(--text-on-accent)',
  fontSize: '1.25rem',
};

const emblemSvgStyles: React.CSSProperties = {
  width: 24,
  height: 24,
};

const previewTitleStyles: React.CSSProperties = {
  margin: 0,
  fontSize: 'var(--text-xl)',
  fontWeight: 700,
  color: 'var(--text-primary)',
};

const previewSubtitleStyles: React.CSSProperties = {
  margin: 0,
  fontSize: 'var(--text-sm)',
  color: 'var(--text-tertiary)',
};

const previewDescriptionStyles: React.CSSProperties = {
  margin: '0 0 var(--space-4)',
  color: 'var(--text-secondary)',
  lineHeight: 1.6,
};

const previewCardStyles: React.CSSProperties = {
  backgroundColor: 'var(--bg-elevated)',
  border: '1px solid var(--border-default)',
  borderRadius: 'var(--radius-card)',
  padding: 'var(--space-4)',
};

const previewCardTitleStyles: React.CSSProperties = {
  margin: '0 0 var(--space-2)',
  fontSize: 'var(--text-base)',
  fontWeight: 600,
  color: 'var(--text-primary)',
};

const previewCardTextStyles: React.CSSProperties = {
  margin: 0,
  fontSize: 'var(--text-sm)',
  color: 'var(--text-secondary)',
};

const solvingPreviewContainerStyles: React.CSSProperties = {
  border: '1px solid var(--border-default)',
  borderRadius: 'var(--radius-card)',
  padding: 'var(--space-6)',
  backgroundColor: 'var(--bg-canvas)',
  minHeight: 200,
  position: 'relative',
};

const purityBadgeStyles: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 'var(--space-2)',
  marginBottom: 'var(--space-4)',
  padding: 'var(--space-2) var(--space-3)',
  backgroundColor: 'var(--status-low-bg)',
  border: '1px solid var(--status-low-border)',
  borderRadius: 'var(--radius-md)',
  color: 'var(--status-low-fg)',
  fontSize: 'var(--text-sm)',
  fontWeight: 500,
};

const problemCardStyles: React.CSSProperties = {
  backgroundColor: 'var(--bg-surface)',
  border: '1px solid var(--border-default)',
  borderRadius: 'var(--radius-card)',
  padding: 'var(--space-4)',
  marginBottom: 'var(--space-4)',
};

const problemTextStyles: React.CSSProperties = {
  margin: '0 0 var(--space-4)',
  fontSize: 'var(--text-lg)',
  lineHeight: 1.6,
  color: 'var(--text-primary)',
  fontWeight: 500,
};

const inputGroupStyles: React.CSSProperties = {
  display: 'flex',
  gap: 'var(--space-2)',
  flexWrap: 'wrap',
};

const answerInputStyles: React.CSSProperties = {
  flex: 1,
  minWidth: 120,
  padding: 'var(--space-2) var(--space-3)',
  border: '1px solid var(--border-default)',
  borderRadius: 'var(--radius-md)',
  backgroundColor: 'var(--bg-elevated)',
  color: 'var(--text-primary)',
  fontSize: 'var(--text-base)',
  fontFamily: 'var(--font-mono)',
  minHeight: 'var(--touch-target-min)',
};

const checkButtonStyles: React.CSSProperties = {
  padding: 'var(--space-2) var(--space-4)',
  backgroundColor: 'var(--accent-primary)',
  color: 'var(--text-on-accent)',
  border: 'none',
  borderRadius: 'var(--radius-md)',
  fontSize: 'var(--text-sm)',
  fontWeight: 600,
  minHeight: 'var(--touch-target-min)',
  cursor: 'pointer',
};

const attemptInfoStyles: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 'var(--space-2)',
  fontSize: 'var(--text-sm)',
  color: 'var(--text-tertiary)',
};

const attemptBadgeStyles: React.CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: '4px',
  padding: '2px 8px',
  backgroundColor: 'var(--accent-primary)15',
  color: 'var(--accent-primary)',
  borderRadius: 'var(--radius-full)',
  fontWeight: 500,
};

// Section Styles
const sectionStyles: React.CSSProperties = {
  marginBottom: 'var(--space-4)',
};

const modeOptionStyles: React.CSSProperties = {
  padding: 'var(--space-2) var(--space-4)',
  border: '1px solid',
  borderRadius: 'var(--radius-md)',
  fontSize: 'var(--text-sm)',
  fontWeight: 500,
  color: 'var(--text-primary)',
  cursor: 'pointer',
  transition: 'all var(--motion-fast)',
};

const swatchGridStyles: React.CSSProperties = {
  display: 'flex',
  gap: 'var(--space-2)',
  flexWrap: 'wrap',
};

const swatchButtonStyles: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: '2px',
  padding: 'var(--space-2) var(--space-3)',
  border: '2px solid',
  borderRadius: 'var(--radius-md)',
  cursor: 'pointer',
  transition: 'all var(--motion-fast)',
  minWidth: 80,
};

const swatchLabelStyles: React.CSSProperties = {
  fontWeight: 600,
  fontSize: 'var(--text-sm)',
  color: 'white',
  textShadow: '0 1px 2px rgba(0,0,0,0.3)',
};

const swatchRatioStyles: React.CSSProperties = {
  fontSize: 'var(--text-xs)',
  color: 'rgba(255,255,255,0.9)',
};

const customColorStyles: React.CSSProperties = {
  display: 'flex',
  gap: 'var(--space-2)',
  alignItems: 'center',
  flexWrap: 'wrap',
};

const customColorInputStyles: React.CSSProperties = {
  padding: 'var(--space-2) var(--space-3)',
  border: '1px solid var(--border-default)',
  borderRadius: 'var(--radius-md)',
  backgroundColor: 'var(--bg-elevated)',
  color: 'var(--text-primary)',
  fontSize: 'var(--text-base)',
  fontFamily: 'var(--font-mono)',
  minWidth: 100,
};

const validationMessageStyles: React.CSSProperties = {
  marginTop: 'var(--space-2)',
  padding: 'var(--space-2) var(--space-3)',
  border: '1px solid',
  borderRadius: 'var(--radius-md)',
  fontSize: 'var(--text-sm)',
  display: 'flex',
  alignItems: 'center',
  gap: 'var(--space-2)',
  flexWrap: 'wrap',
};

const adjustedColorButtonStyles: React.CSSProperties = {
  padding: 'var(--space-1) var(--space-3)',
  backgroundColor: 'var(--accent-primary)',
  color: 'var(--text-on-accent)',
  border: 'none',
  borderRadius: 'var(--radius-md)',
  fontSize: 'var(--text-sm)',
  fontWeight: 500,
  cursor: 'pointer',
};

// Density Styles
const densityOptionStyles: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'flex-start',
  gap: '2px',
  padding: 'var(--space-3)',
  border: '1px solid',
  borderRadius: 'var(--radius-md)',
  cursor: 'pointer',
  transition: 'all var(--motion-fast)',
  width: '100%',
};

const densityOptionLabelStyles: React.CSSProperties = {
  fontWeight: 600,
  fontSize: 'var(--text-base)',
  color: 'var(--text-primary)',
};

const densityOptionDescStyles: React.CSSProperties = {
  fontSize: 'var(--text-sm)',
  color: 'var(--text-tertiary)',
};

// Emblem Styles
const emblemOptionStyles: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 'var(--space-2)',
  padding: 'var(--space-2) var(--space-3)',
  border: '1px solid',
  borderRadius: 'var(--radius-md)',
  cursor: 'pointer',
  transition: 'all var(--motion-fast)',
};

const emblemOptionSvgStyles: React.CSSProperties = {
  width: 20,
  height: 20,
  color: 'var(--text-primary)',
};

const emblemOptionLabelStyles: React.CSSProperties = {
  fontSize: 'var(--text-sm)',
  fontWeight: 500,
  color: 'var(--text-primary)',
};

const textureOptionStyles: React.CSSProperties = {
  padding: 'var(--space-2) var(--space-4)',
  border: '1px solid',
  borderRadius: 'var(--radius-md)',
  fontSize: 'var(--text-sm)',
  fontWeight: 500,
  color: 'var(--text-primary)',
  cursor: 'pointer',
  transition: 'all var(--motion-fast)',
};

const engagementNoteStyles: React.CSSProperties = {
  marginTop: 'var(--space-3)',
  fontSize: 'var(--text-sm)',
  color: 'var(--text-tertiary)',
  fontStyle: 'italic',
};

// Font Scale Styles
const fontScaleOptionStyles: React.CSSProperties = {
  padding: 'var(--space-2) var(--space-4)',
  border: '1px solid',
  borderRadius: 'var(--radius-md)',
  fontSize: 'var(--text-sm)',
  fontWeight: 500,
  color: 'var(--text-primary)',
  cursor: 'pointer',
  transition: 'all var(--motion-fast)',
  minWidth: 80,
};

// Spacing Styles
const spacingOptionStyles: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'flex-start',
  gap: '2px',
  padding: 'var(--space-3)',
  border: '1px solid',
  borderRadius: 'var(--radius-md)',
  cursor: 'pointer',
  transition: 'all var(--motion-fast)',
  width: '100%',
};

const spacingOptionLabelStyles: React.CSSProperties = {
  fontWeight: 600,
  fontSize: 'var(--text-base)',
  color: 'var(--text-primary)',
};

const spacingOptionDescStyles: React.CSSProperties = {
  fontSize: 'var(--text-sm)',
  color: 'var(--text-tertiary)',
};

// Toggle Styles
const toggleGroupStyles: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 'var(--space-2)',
  marginTop: 'var(--space-3)',
};

const toggleLabelStyles: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 'var(--space-2)',
  cursor: 'pointer',
  fontSize: 'var(--text-sm)',
  color: 'var(--text-primary)',
};

const toggleInputStyles: React.CSSProperties = {
  width: 18,
  height: 18,
  accentColor: 'var(--accent-primary)',
};

const toggleTextStyles: React.CSSProperties = {
  fontWeight: 500,
};

// Modality Styles
const modalityOptionStyles: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'flex-start',
  gap: '2px',
  padding: 'var(--space-3)',
  border: '1px solid',
  borderRadius: 'var(--radius-md)',
  cursor: 'pointer',
  transition: 'all var(--motion-fast)',
  width: '100%',
};

const modalityOptionLabelStyles: React.CSSProperties = {
  fontWeight: 600,
  fontSize: 'var(--text-base)',
  color: 'var(--text-primary)',
};

const modalityOptionDescStyles: React.CSSProperties = {
  fontSize: 'var(--text-sm)',
  color: 'var(--text-tertiary)',
};

const voiceNoteStyles: React.CSSProperties = {
  marginTop: 'var(--space-3)',
  fontSize: 'var(--text-sm)',
  color: 'var(--text-tertiary)',
  fontStyle: 'italic',
};

// Preset Card Styles
const presetCardStyles: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 'var(--space-3)',
  padding: 'var(--space-3)',
  border: '2px solid',
  borderRadius: 'var(--radius-md)',
  backgroundColor: 'var(--bg-elevated)',
  cursor: 'pointer',
  transition: 'all var(--motion-fast)',
  minWidth: 160,
};

const presetEmojiStyles: React.CSSProperties = {
  fontSize: '1.5rem',
};

const presetNameStyles: React.CSSProperties = {
  fontWeight: 600,
  fontSize: 'var(--text-base)',
  color: 'var(--text-primary)',
};

const presetGradeStyles: React.CSSProperties = {
  fontSize: 'var(--text-xs)',
  color: 'var(--text-tertiary)',
};

// Grid Layout Styles
const gridContainerStyles: React.CSSProperties = {
  display: 'grid',
  gridTemplateColumns: '1fr',
  gap: 'var(--space-6)',
};

const controlsColumnStyles: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 'var(--space-4)',
};

const previewColumnStyles: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 'var(--space-4)',
};

const previewTabsStyles: React.CSSProperties = {
  display: 'flex',
  gap: 'var(--space-2)',
  borderBottom: '1px solid var(--border-default)',
  paddingBottom: 'var(--space-2)',
};

const previewTabStyles: React.CSSProperties = {
  padding: 'var(--space-2) var(--space-4)',
  border: '1px solid',
  borderBottom: 'none',
  borderRadius: 'var(--radius-md) var(--radius-md) 0 0',
  fontSize: 'var(--text-sm)',
  fontWeight: 500,
  cursor: 'pointer',
  transition: 'all var(--motion-fast)',
};

const previewPanelStyles: React.CSSProperties = {
  flex: 1,
  minHeight: 300,
};

const preservedDataStyles: React.CSSProperties = {
  padding: 'var(--space-4)',
  backgroundColor: 'var(--bg-elevated)',
  border: '1px solid var(--border-default)',
  borderRadius: 'var(--radius-card)',
};

const preservedDataTitleStyles: React.CSSProperties = {
  margin: '0 0 var(--space-2)',
  fontSize: 'var(--text-sm)',
  fontWeight: 600,
  color: 'var(--text-primary)',
};

const preservedDataTextStyles: React.CSSProperties = {
  margin: 0,
  fontSize: 'var(--text-sm)',
  color: 'var(--text-secondary)',
};

const resetButtonStyles: React.CSSProperties = {
  marginTop: 'var(--space-4)',
  paddingTop: 'var(--space-4)',
  borderTop: '1px solid var(--border-default)',
};

const resetButtonStyle: React.CSSProperties = {
  padding: 'var(--space-2) var(--space-4)',
  backgroundColor: 'var(--bg-surface)',
  border: '1px solid var(--border-default)',
  borderRadius: 'var(--radius-md)',
  color: 'var(--text-secondary)',
  fontSize: 'var(--text-sm)',
  fontWeight: 500,
  cursor: 'pointer',
  transition: 'all var(--motion-fast)',
};

// ============================================================================
// Shared UI Components
// ============================================================================

function LayerCard({ title, description, children, icon }: { title: string; description?: string; children: React.ReactNode; icon?: React.ReactNode }) {
  return (
    <fieldset className="layer-card" style={layerCardStyles}>
      <legend style={legendStyles}>
        {icon && <span style={{ fontSize: '1.25em' }}>{icon}</span>}
        {title}
      </legend>
      {description && (
        <p style={descriptionStyles}>
          {description}
        </p>
      )}
      <div style={childrenWrapperStyles}>
        {children}
      </div>
    </fieldset>
  );
}

function RadioGroup<TOption extends RadioOption>({
  name,
  value,
  onChange,
  options,
  renderOption,
  orientation = 'horizontal',
}: {
  name: string;
  value: string;
  onChange: (v: string) => void;
  options: TOption[];
  renderOption: (opt: TOption, selected: boolean) => React.ReactNode;
  orientation?: 'horizontal' | 'vertical';
}) {
  return (
    <div role="radiogroup" aria-label={name} style={radioGroupStyles(orientation)}>
      {options.map(opt => (
        <label key={opt.id} style={labelStyles}>
          <input
            type="radio"
            name={name}
            value={opt.id}
            checked={value === opt.id}
            onChange={() => onChange(opt.id)}
            style={radioInputStyles}
            aria-label={String(opt.label ?? opt.id)}
          />
          {renderOption(opt, value === opt.id)}
        </label>
      ))}
    </div>
  );
}

// ============================================================================
// Preview Components
// ============================================================================

function EngagementPreview({ preferences }: { preferences: Preferences }) {
  const preset = PRESETS.find(p => p.id === preferences.preset)!;
  const emblem = EMBLEMS.find(e => e.id === preferences.emblem)!;

  return (
    <div style={previewContainerStyles}>
      {preferences.texture === 'paper-grain' && (
        <div style={paperGrainOverlayStyles} />
      )}

      <div style={previewContentStyles}>
        <div style={previewHeaderStyles}>
          <div style={emblemContainerStyles}>
            <span dangerouslySetInnerHTML={{ __html: emblem.svg }} style={emblemSvgStyles} />
          </div>
          <div>
            <h3 style={previewTitleStyles}>MISFIT THEORY</h3>
            <p style={previewSubtitleStyles}>QUESTION / EXPLORE / BUILD / LEARN</p>
          </div>
        </div>

        <p style={previewDescriptionStyles}>
          {preset.description}
        </p>

        <div style={previewCardStyles}>
          <h4 style={previewCardTitleStyles}>Your Learning Journey</h4>
          <p style={previewCardTextStyles}>
            This is how your dashboard and progress screens will look. Engagement art stays tucked away while you solve problems so your workspace stays calm.
          </p>
        </div>
      </div>
    </div>
  );
}

function ActiveSolvingPreview({ preferences: _preferences }: { preferences: Preferences }) {
  return (
    <div style={solvingPreviewContainerStyles}>
      <div style={purityBadgeStyles}>
        <span>✓</span>
        <span>ACTIVE_SOLVING purity enforced — zero engagement textures, emblems, animations, or timers</span>
      </div>

      <div style={problemCardStyles}>
        <p style={problemTextStyles}>
          Solve: 2x − 7 = 15
        </p>
        <div style={inputGroupStyles}>
          <input
            type="text"
            placeholder="Your answer"
            style={answerInputStyles}
            aria-label="Answer input"
          />
          <button style={checkButtonStyles}>
            Check
          </button>
        </div>
      </div>

      <div style={attemptInfoStyles}>
        <span style={attemptBadgeStyles}>INDEPENDENT_ATTEMPT</span>
        <span>Hints used: 0</span>
      </div>
    </div>
  );
}

// ============================================================================
// Layer Components (each layer as its own component for parser stability)
// ============================================================================

interface Layer1Props {
  preferences: Preferences;
  handlePresetChange: (preset: Preset) => void;
}

function Layer1PresetSelector({ preferences, handlePresetChange }: Layer1Props) {
  return (
    <LayerCard
      title="1. Pick a Starting Preset"
      description="Choose a preset that matches your grade level — you can customize every layer after."
      icon="🎨"
    >
      <RadioGroup<PresetOption>
        name="preset"
        value={preferences.preset}
        onChange={(v) => handlePresetChange(v as Preset)}
        options={PRESETS as PresetOption[]}
        renderOption={(opt, selected) => (
          <div
            style={{
              ...presetCardStyles,
              borderColor: selected ? 'var(--accent-primary)' : 'var(--border-default)',
              boxShadow: selected ? '0 0 0 2px var(--accent-primary)33' : 'none',
            }}
          >
            <span style={presetEmojiStyles}>{opt.emoji}</span>
            <div>
              <div style={presetNameStyles}>{opt.name}</div>
              <div style={presetGradeStyles}>{opt.grade}</div>
            </div>
          </div>
        )}
      />
    </LayerCard>
  );
}

interface Layer2Props {
  preferences: Preferences;
  curatedSwatches: CuratedSwatch[];
  colorValidation: ColorValidationResult | null;
  customAccent: string;
  handleAccentSelect: (swatch: CuratedSwatch) => void;
  handleCustomAccentChange: (hex: string) => void;
  handleUpdate: (patch: Partial<Preferences>) => void;
}

function Layer2ThemeColors({ preferences, curatedSwatches, colorValidation, customAccent, handleAccentSelect, handleCustomAccentChange, handleUpdate }: Layer2Props) {
  return (
    <LayerCard
      title="2. Theme & Colors"
      description="Toggle light/dark mode and pick an accent color. WCAG AA contrast (4.5:1) is enforced automatically."
      icon="🎨"
    >
      <div style={sectionStyles}>
        <div style={labelStyles}>Mode</div>
        <RadioGroup<RadioOption>
          name="mode"
          value={preferences.mode}
          onChange={(v) => handleUpdate({ mode: v as 'light' | 'dark' })}
          options={[
            { id: 'light', label: '☀️ Light' },
            { id: 'dark', label: '🌙 Dark' },
          ] as RadioOption[]}
          renderOption={(opt, selected) => (
            <div style={{ ...modeOptionStyles, backgroundColor: selected ? 'var(--accent-primary)15' : 'var(--bg-elevated)', borderColor: selected ? 'var(--accent-primary)' : 'var(--border-default)' }}>
              {opt.label}
            </div>
          )}
        />
      </div>

      <div style={sectionStyles}>
        <div style={labelStyles}>Curated Accent Swatches (AA-verified)</div>
        <div style={swatchGridStyles}>
          {curatedSwatches.map(swatch => (
            <button
              key={swatch.name}
              type="button"
              onClick={() => handleAccentSelect(swatch)}
              style={{
                ...swatchButtonStyles,
                backgroundColor: swatch.hex,
                borderColor: preferences.accent === swatch.hex ? 'var(--accent-primary)' : 'transparent',
                boxShadow: preferences.accent === swatch.hex ? '0 0 0 2px var(--accent-primary)' : 'none',
              }}
              aria-pressed={preferences.accent === swatch.hex}
              aria-label={`${swatch.name} (${swatch.ratio.toFixed(2)}:1)`}
            >
              <span style={swatchLabelStyles}>{swatch.name}</span>
              <span style={swatchRatioStyles}>{swatch.ratio.toFixed(2)}:1</span>
            </button>
          ))}
        </div>
      </div>

      <div style={sectionStyles}>
        <div style={labelStyles}>Custom Accent Color</div>
        <div style={customColorStyles}>
          <input
            type="text"
            value={customAccent}
            onChange={(e) => handleCustomAccentChange(e.target.value)}
            placeholder="#RRGGBB"
            style={customColorInputStyles}
            aria-label="Custom accent color in hex format"
          />
          {colorValidation && (
            <div style={{
              ...validationMessageStyles,
              color: colorValidation.valid ? 'var(--status-low-fg)' : 'var(--status-high-fg)',
              backgroundColor: colorValidation.valid ? 'var(--status-low-bg)' : 'var(--status-high-bg)',
              borderColor: colorValidation.valid ? 'var(--status-low-border)' : 'var(--status-high-border)',
            }}>
              {colorValidation.message}
              {colorValidation.adjustedColor && (
                <button
                  type="button"
                  onClick={() => handleUpdate({ accent: colorValidation.adjustedColor! })}
                  style={adjustedColorButtonStyles}
                >
                  Use AA-Safe Shade
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </LayerCard>
  );
}

interface Layer3Props {
  preferences: Preferences;
  handleUpdate: (patch: Partial<Preferences>) => void;
}

function Layer3LayoutDensity({ preferences, handleUpdate }: Layer3Props) {
  return (
    <LayerCard
      title="3. Workspace Layout & Density"
      description="Adjust how much space surrounds your content."
      icon="📐"
    >
      <RadioGroup<DensityOption>
        name="density"
        value={preferences.density}
        onChange={(v) => handleUpdate({ density: v as Density })}
        options={DENSITIES as DensityOption[]}
        orientation="vertical"
        renderOption={(opt, selected) => (
          <div
            style={{
              ...densityOptionStyles,
              backgroundColor: selected ? 'var(--accent-primary)15' : 'var(--bg-elevated)',
              borderColor: selected ? 'var(--accent-primary)' : 'var(--border-default)',
            }}
          >
            <div style={densityOptionLabelStyles}>{opt.label}</div>
            <div style={densityOptionDescStyles}>{opt.description}</div>
          </div>
        )}
      />
    </LayerCard>
  );
}

interface Layer4Props {
  preferences: Preferences;
  handleUpdate: (patch: Partial<Preferences>) => void;
}

function Layer4EngagementStyle({ preferences, handleUpdate }: Layer4Props) {
  return (
    <LayerCard
      title="4. Engagement Style"
      description="Choose your header emblem and background texture. These only appear outside active problem solving."
      icon="✨"
    >
      <div style={sectionStyles}>
        <div style={labelStyles}>Emblem</div>
        <RadioGroup<EmblemOption>
          name="emblem"
          value={preferences.emblem}
          onChange={(v) => handleUpdate({ emblem: v as Emblem })}
          options={EMBLEMS as EmblemOption[]}
          renderOption={(opt, selected) => (
            <div
              style={{
                ...emblemOptionStyles,
                backgroundColor: selected ? 'var(--accent-primary)15' : 'var(--bg-elevated)',
                borderColor: selected ? 'var(--accent-primary)' : 'var(--border-default)',
              }}
            >
              <span dangerouslySetInnerHTML={{ __html: opt.svg }} style={emblemOptionSvgStyles} />
              <span style={emblemOptionLabelStyles}>{opt.label}</span>
            </div>
          )}
        />
      </div>

      <div style={sectionStyles}>
        <div style={labelStyles}>Background Texture</div>
        <RadioGroup<RadioOption>
          name="texture"
          value={preferences.texture}
          onChange={(v) => handleUpdate({ texture: v as 'clean' | 'paper-grain' })}
          options={[
            { id: 'clean', label: 'Clean' },
            { id: 'paper-grain', label: 'Subtle Paper Grain' },
          ] as RadioOption[]}
          renderOption={(opt, selected) => (
            <div
              style={{
                ...textureOptionStyles,
                backgroundColor: selected ? 'var(--accent-primary)15' : 'var(--bg-elevated)',
                borderColor: selected ? 'var(--accent-primary)' : 'var(--border-default)',
              }}
            >
              {opt.label}
            </div>
          )}
        />
      </div>

      <p style={engagementNoteStyles}>
        Engagement art stays tucked away while you solve problems so your workspace stays calm.
      </p>
    </LayerCard>
  );
}

interface Layer5Props {
  preferences: Preferences;
  handleUpdate: (patch: Partial<Preferences>) => void;
}

function Layer5Accessibility({ preferences, handleUpdate }: Layer5Props) {
  return (
    <LayerCard
      title="5. Accessibility"
      description="Adjust text size, spacing, and motion preferences for comfortable reading."
      icon="♿"
    >
      <div style={sectionStyles}>
        <div style={labelStyles}>Font Size</div>
        <RadioGroup<RadioOption>
          name="fontScale"
          value={String(preferences.fontScale)}
          onChange={(v) => handleUpdate({ fontScale: parseInt(v, 10) as FontScale })}
          options={FONT_SCALES.map(f => ({ id: String(f.value), label: f.label })) as RadioOption[]}
          renderOption={(opt, selected) => (
            <div
              style={{
                ...fontScaleOptionStyles,
                backgroundColor: selected ? 'var(--accent-primary)15' : 'var(--bg-elevated)',
                borderColor: selected ? 'var(--accent-primary)' : 'var(--border-default)',
              }}
            >
              {opt.label}
            </div>
          )}
        />
      </div>

      <div style={sectionStyles}>
        <div style={labelStyles}>Line & Letter Spacing</div>
        <RadioGroup<SpacingOption>
          name="spacing"
          value={preferences.spacing}
          onChange={(v) => handleUpdate({ spacing: v as Spacing })}
          options={SPACING_OPTIONS as SpacingOption[]}
          orientation="vertical"
          renderOption={(opt, selected) => (
            <div
              style={{
                ...spacingOptionStyles,
                backgroundColor: selected ? 'var(--accent-primary)15' : 'var(--bg-elevated)',
                borderColor: selected ? 'var(--accent-primary)' : 'var(--border-default)',
              }}
            >
              <div style={spacingOptionLabelStyles}>{opt.label}</div>
              <div style={spacingOptionDescStyles}>{opt.description}</div>
            </div>
          )}
        />
      </div>

      <div style={toggleGroupStyles}>
        <label style={toggleLabelStyles}>
          <input
            type="checkbox"
            checked={preferences.reducedMotion}
            onChange={(e) => handleUpdate({ reducedMotion: e.target.checked })}
            style={toggleInputStyles}
          />
          <span style={toggleTextStyles}>Reduced Motion (disables all animations)</span>
        </label>

        <label style={toggleLabelStyles}>
          <input
            type="checkbox"
            checked={preferences.soundEffects}
            onChange={(e) => handleUpdate({ soundEffects: e.target.checked })}
            style={toggleInputStyles}
          />
          <span style={toggleTextStyles}>Sound Effects (Subtle)</span>
        </label>
      </div>
    </LayerCard>
  );
}

interface Layer6Props {
  preferences: Preferences;
  handleUpdate: (patch: Partial<Preferences>) => void;
}

function Layer6InputModality({ preferences, handleUpdate }: Layer6Props) {
  return (
    <LayerCard
      title="6. Input Preference"
      description="Select your preferred starting input method. All methods remain available regardless of choice."
      icon="⌨️"
    >
      <RadioGroup<ModalityOption>
        name="inputModality"
        value={preferences.inputModality}
        onChange={(v) => handleUpdate({ inputModality: v as InputModality })}
        options={INPUT_MODALITIES as ModalityOption[]}
        orientation="vertical"
        renderOption={(opt, selected) => (
          <div
            style={{
              ...modalityOptionStyles,
              backgroundColor: selected ? 'var(--accent-primary)15' : 'var(--bg-elevated)',
              borderColor: selected ? 'var(--accent-primary)' : 'var(--border-default)',
              opacity: opt.future ? 0.7 : 1,
            }}
          >
            <div style={modalityOptionLabelStyles}>{opt.label}</div>
            <div style={modalityOptionDescStyles}>{opt.description}</div>
          </div>
        )}
      />
      {preferences.inputModality === 'voice' && (
        <p style={voiceNoteStyles}>
          Voice input activates in a future update — keyboard and touch are always ready.
        </p>
      )}
    </LayerCard>
  );
}

// ============================================================================
// Main PersonalizationGrid Component
// ============================================================================

interface PersonalizationGridProps {
  preferences: Preferences;
  curatedSwatches: CuratedSwatch[];
  colorValidation: ColorValidationResult | null;
  customAccent: string;
  activePreview: 'engagement' | 'solving';
  setActivePreview: (v: 'engagement' | 'solving') => void;
  handleUpdate: (patch: Partial<Preferences>) => void;
  handlePresetChange: (preset: Preset) => void;
  handleAccentSelect: (swatch: CuratedSwatch) => void;
  handleCustomAccentChange: (hex: string) => void;
  setShowResetConfirm: (v: boolean) => void;
  preservedDataSummary: {
    masteryRecords: number;
    points: number;
    coins: number;
    trophies: number;
  };
}

export function PersonalizationGrid({
  preferences,
  curatedSwatches,
  colorValidation,
  customAccent,
  activePreview,
  setActivePreview,
  handleUpdate,
  handlePresetChange,
  handleAccentSelect,
  handleCustomAccentChange,
  setShowResetConfirm,
  preservedDataSummary,
}: PersonalizationGridProps) {
  return (
    <div style={gridContainerStyles}>
      <div style={controlsColumnStyles}>
        <Layer1PresetSelector preferences={preferences} handlePresetChange={handlePresetChange} />
        <Layer2ThemeColors
          preferences={preferences}
          curatedSwatches={curatedSwatches}
          colorValidation={colorValidation}
          customAccent={customAccent}
          handleAccentSelect={handleAccentSelect}
          handleCustomAccentChange={handleCustomAccentChange}
          handleUpdate={handleUpdate}
        />
        <Layer3LayoutDensity preferences={preferences} handleUpdate={handleUpdate} />
        <Layer4EngagementStyle preferences={preferences} handleUpdate={handleUpdate} />
        <Layer5Accessibility preferences={preferences} handleUpdate={handleUpdate} />
        <Layer6InputModality preferences={preferences} handleUpdate={handleUpdate} />

        <div style={resetButtonStyles}>
          <button
            type="button"
            onClick={() => setShowResetConfirm(true)}
            style={resetButtonStyle}
          >
            Reset to Grade Default
          </button>
        </div>
      </div>

      <div style={previewColumnStyles}>
        <div style={previewTabsStyles} role="tablist" aria-label="Preview mode">
          <button
            role="tab"
            aria-selected={activePreview === 'engagement'}
            onClick={() => setActivePreview('engagement')}
            style={{
              ...previewTabStyles,
              backgroundColor: activePreview === 'engagement' ? 'var(--accent-primary)' : 'var(--bg-surface)',
              color: activePreview === 'engagement' ? 'var(--text-on-accent)' : 'var(--text-primary)',
              borderColor: activePreview === 'engagement' ? 'var(--accent-primary)' : 'var(--border-default)',
            }}
          >
            Engagement Preview
          </button>
          <button
            role="tab"
            aria-selected={activePreview === 'solving'}
            onClick={() => setActivePreview('solving')}
            style={{
              ...previewTabStyles,
              backgroundColor: activePreview === 'solving' ? 'var(--accent-primary)' : 'var(--bg-surface)',
              color: activePreview === 'solving' ? 'var(--text-on-accent)' : 'var(--text-primary)',
              borderColor: activePreview === 'solving' ? 'var(--accent-primary)' : 'var(--border-default)',
            }}
          >
            Active Solving Preview
          </button>
        </div>

        <div style={previewPanelStyles} role="tabpanel">
          {activePreview === 'engagement' ? (
            <EngagementPreview preferences={preferences} />
          ) : (
            <ActiveSolvingPreview preferences={preferences} />
          )}
        </div>

        <div style={preservedDataStyles}>
          <h4 style={preservedDataTitleStyles}>Preserved Data Summary (Read-Only)</h4>
          <p style={preservedDataTextStyles}>
            Mastery Records: {preservedDataSummary.masteryRecords} · Points: {preservedDataSummary.points} · Coins: {preservedDataSummary.coins} · Trophies: {preservedDataSummary.trophies} (never reset by themes)
          </p>
        </div>
      </div>
    </div>
  );
}
