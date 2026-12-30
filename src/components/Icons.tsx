import React from 'react';

interface IconProps {
  size?: number;
}

/**
 * Original hand-drawn SVG icons for ChemSketcher Lab (GPL-3.0-only).
 * No third-party icon packs or ChemDraw artwork are used.
 */

export const LogoMark: React.FC<IconProps> = ({ size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <rect x="1.5" y="1.5" width="21" height="21" rx="5" fill="#0f766e" />
    <polygon
      points="12,5 18,8.5 18,15.5 12,19 6,15.5 6,8.5"
      stroke="#f8fafc"
      strokeWidth="1.6"
      fill="none"
    />
    <line x1="12" y1="7.2" x2="16.1" y2="9.6" stroke="#f8fafc" strokeWidth="1.2" />
    <line x1="16.1" y1="14.4" x2="12" y2="16.8" stroke="#f8fafc" strokeWidth="1.2" />
    <line x1="7.9" y1="14.4" x2="7.9" y2="9.6" stroke="#f8fafc" strokeWidth="1.2" />
    <circle cx="12" cy="12" r="1.8" fill="#f4b942" />
  </svg>
);

export const IconNew: React.FC<IconProps> = ({ size = 15 }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3">
    <path d="M3.5 1.8h6l3 3v9.4h-9z" strokeLinejoin="round" />
    <path d="M9.5 1.8v3h3" strokeLinejoin="round" />
  </svg>
);

export const IconOpen: React.FC<IconProps> = ({ size = 15 }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3">
    <path d="M1.8 4.2h4l1.3 1.5h7.1v7.1H1.8z" strokeLinejoin="round" />
  </svg>
);

export const IconSave: React.FC<IconProps> = ({ size = 15 }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3">
    <path d="M2.2 2h9.3l2.3 2.3V14H2.2z" strokeLinejoin="round" />
    <rect x="4.8" y="2" width="5.2" height="3.5" />
    <rect x="4.2" y="8.8" width="7.6" height="5.2" />
  </svg>
);

export const IconUndo: React.FC<IconProps> = ({ size = 15 }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.35">
    <path d="M5.5 3.5L2.5 6.5l3 3" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M2.5 6.5h6.7a4 4 0 0 1 0 8H7" strokeLinecap="round" />
  </svg>
);

export const IconRedo: React.FC<IconProps> = ({ size = 15 }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.35">
    <path d="M10.5 3.5l3 3-3 3" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M13.5 6.5H6.8a4 4 0 0 0 0 8H9" strokeLinecap="round" />
  </svg>
);

export const IconRuler: React.FC<IconProps> = ({ size = 15 }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.25">
    <rect x="1.8" y="4.5" width="12.4" height="7" rx="1" />
    <line x1="4.5" y1="4.5" x2="4.5" y2="7.5" />
    <line x1="7" y1="4.5" x2="7" y2="6.5" />
    <line x1="9.5" y1="4.5" x2="9.5" y2="7.5" />
    <line x1="12" y1="4.5" x2="12" y2="6.5" />
  </svg>
);

export const IconGrid: React.FC<IconProps> = ({ size = 15 }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.2">
    <rect x="2" y="2" width="12" height="12" rx="1" />
    <line x1="6" y1="2" x2="6" y2="14" />
    <line x1="10" y1="2" x2="10" y2="14" />
    <line x1="2" y1="6" x2="14" y2="6" />
    <line x1="2" y1="10" x2="14" y2="10" />
  </svg>
);

export const IconCrosshair: React.FC<IconProps> = ({ size = 15 }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.25">
    <circle cx="8" cy="8" r="4.5" />
    <line x1="8" y1="1.2" x2="8" y2="4.2" />
    <line x1="8" y1="11.8" x2="8" y2="14.8" />
    <line x1="1.2" y1="8" x2="4.2" y2="8" />
    <line x1="11.8" y1="8" x2="14.8" y2="8" />
  </svg>
);

export const IconPanel: React.FC<IconProps> = ({ size = 15 }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.25">
    <rect x="1.8" y="2.4" width="12.4" height="11.2" rx="1.2" />
    <line x1="9.8" y1="2.4" x2="9.8" y2="13.6" />
    <line x1="11.3" y1="5.5" x2="12.8" y2="5.5" />
    <line x1="11.3" y1="8" x2="12.8" y2="8" />
  </svg>
);

export const IconZoomIn: React.FC<IconProps> = ({ size = 15 }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3">
    <circle cx="7" cy="7" r="4.5" />
    <line x1="10.4" y1="10.4" x2="14" y2="14" strokeLinecap="round" />
    <line x1="5" y1="7" x2="9" y2="7" strokeLinecap="round" />
    <line x1="7" y1="5" x2="7" y2="9" strokeLinecap="round" />
  </svg>
);

export const IconZoomOut: React.FC<IconProps> = ({ size = 15 }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3">
    <circle cx="7" cy="7" r="4.5" />
    <line x1="10.4" y1="10.4" x2="14" y2="14" strokeLinecap="round" />
    <line x1="5" y1="7" x2="9" y2="7" strokeLinecap="round" />
  </svg>
);

export const IconInfo: React.FC<IconProps> = ({ size = 15 }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.25">
    <circle cx="8" cy="8" r="6" />
    <line x1="8" y1="7.2" x2="8" y2="11.2" strokeLinecap="round" />
    <circle cx="8" cy="4.9" r="0.6" fill="currentColor" stroke="none" />
  </svg>
);

export const IconClose: React.FC<IconProps> = ({ size = 14 }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
    <line x1="3.5" y1="3.5" x2="12.5" y2="12.5" strokeLinecap="round" />
    <line x1="12.5" y1="3.5" x2="3.5" y2="12.5" strokeLinecap="round" />
  </svg>
);
