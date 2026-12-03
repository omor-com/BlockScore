import React from 'react';
import { MapPin } from 'lucide-react';

export type WorkspaceTab = 'map' | 'compare' | 'weights';

interface TopBarProps {
  activeTab: WorkspaceTab;
  onSelectTab: (tab: WorkspaceTab) => void;
  showTransitLayer: boolean;
  onToggleTransitLayer: () => void;
  pinMode: 'none' | 'apartment' | 'work';
  onTogglePinApartment: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  activeTab,
  onSelectTab,
  showTransitLayer,
  onToggleTransitLayer,
  pinMode,
  onTogglePinApartment,
}) => {
  return (
    <header className="flex h-14 shrink-0 items-center justify-between gap-8 border-b border-slate-200 bg-white px-4 lg:px-6">
      {/* Zone 1: Single-line brand wordmark */}
      <a
        href="#top"
        onClick={(e) => {
          e.preventDefault();
          onSelectTab('map');
        }}
        className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
      >
        BlockScore
      </a>

      {/* Zone 2: Clean text navigation links */}
      <nav
        aria-label="Workspace navigation"
        className="hidden md:flex items-center gap-6 text-sm font-medium"
      >
        <button
          type="button"
          onClick={() => onSelectTab('map')}
          className={`py-1 transition-colors whitespace-nowrap shrink-0 border-b-2 ${
            activeTab === 'map'
              ? 'border-emerald-600 text-slate-900'
              : 'border-transparent text-slate-600 hover:text-slate-900'
          }`}
        >
          Explore Map
        </button>
        <button
          type="button"
          onClick={() => onSelectTab('compare')}
          className={`py-1 transition-colors whitespace-nowrap shrink-0 border-b-2 ${
            activeTab === 'compare'
              ? 'border-emerald-600 text-slate-900'
              : 'border-transparent text-slate-600 hover:text-slate-900'
          }`}
        >
          Compare Matrix
        </button>
        <button
          type="button"
          onClick={() => onSelectTab('weights')}
          className={`py-1 transition-colors whitespace-nowrap shrink-0 border-b-2 ${
            activeTab === 'weights'
              ? 'border-emerald-600 text-slate-900'
              : 'border-transparent text-slate-600 hover:text-slate-900'
          }`}
        >
          Scoring Weights
        </button>
        <button
          type="button"
          onClick={onToggleTransitLayer}
          aria-pressed={showTransitLayer}
          className={`py-1 transition-colors whitespace-nowrap shrink-0 border-b-2 ${
            showTransitLayer
              ? 'border-blue-600 text-blue-700'
              : 'border-transparent text-slate-600 hover:text-slate-900'
          }`}
        >
          Transit Lines
        </button>
      </nav>

      {/* Zone 3: Single primary action */}
      <div className="flex items-center shrink-0">
        <button
          type="button"
          onClick={onTogglePinApartment}
          aria-pressed={pinMode === 'apartment'}
          className={`inline-flex h-9 items-center gap-2 rounded-lg px-4 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 ${
            pinMode === 'apartment'
              ? 'bg-amber-600 text-white hover:bg-amber-700'
              : 'bg-slate-900 text-white hover:bg-slate-800'
          }`}
        >
          <MapPin className="h-3.5 w-3.5" />
          <span>{pinMode === 'apartment' ? 'Cancel Pinning' : 'Pin Listing'}</span>
        </button>
      </div>
    </header>
  );
};
