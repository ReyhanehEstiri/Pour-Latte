import React, { useState } from 'react';
import { Download, Play, ShoppingBag, Trash2 } from 'lucide-react';
import { DRINK_BASES, DrinkBaseId, SavedPour } from '../types/coffee';

interface PourGalleryProps {
  pours: SavedPour[];
  onReplayPour: (pour: SavedPour) => void;
  onOrderPour: (pour: SavedPour) => void;
  onDeletePour: (id: string) => void;
  onGoToStudio: () => void;
}

export default function PourGallery({
  pours,
  onReplayPour,
  onOrderPour,
  onDeletePour,
  onGoToStudio,
}: PourGalleryProps) {
  const [filterBase, setFilterBase] = useState<'all' | DrinkBaseId>('all');

  const filtered = filterBase === 'all' ? pours : pours.filter((p) => p.baseId === filterBase);

  const handleDownload = (pour: SavedPour) => {
    const link = document.createElement('a');
    link.download = `${pour.title.toLowerCase().replace(/\s+/g, '-')}.png`;
    link.href = pour.imageDataUrl;
    link.click();
  };

  return (
    <section className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-20">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[#26221E]">
        <div>
          <p className="text-xs font-medium text-[#A69E95]">
            Personal Archive · {pours.length} {pours.length === 1 ? 'Creation' : 'Creations'}
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#F5F2EE] mt-1">
            Pour Gallery &amp; Replays
          </h1>
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#181614] border border-[#2A2623] rounded-lg overflow-x-auto max-w-full">
          <button
            type="button"
            onClick={() => setFilterBase('all')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              filterBase === 'all'
                ? 'bg-[#D99B58] text-[#141210]'
                : 'text-[#A69E95] hover:text-[#F5F2EE]'
            }`}
          >
            All Bases
          </button>
          {DRINK_BASES.map((b) => (
            <button
              key={b.id}
              type="button"
              onClick={() => setFilterBase(b.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                filterBase === b.id
                  ? 'bg-[#D99B58] text-[#141210]'
                  : 'text-[#A69E95] hover:text-[#F5F2EE]'
              }`}
            >
              {b.shortName}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="mt-10 bg-[#181614] border border-[#2A2623] rounded-2xl p-12 text-center">
          <p className="font-display text-xl font-semibold text-[#F5F2EE]">No saved pours here yet</p>
          <p className="text-sm text-[#A69E95] mt-2 max-w-md mx-auto">
            Practice a heart, stacked tulip, or etched mocha in the Pour Studio and click Save to build your personal replay archive.
          </p>
          <button
            type="button"
            onClick={onGoToStudio}
            className="mt-5 px-5 py-2.5 text-sm font-semibold text-[#141210] bg-[#D99B58] rounded-lg hover:bg-[#E5AA6B] transition-colors cursor-pointer"
          >
            Open Pour Studio
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 mt-8">
          {filtered.map((pour) => {
            const base = DRINK_BASES.find((b) => b.id === pour.baseId) ?? DRINK_BASES[0];
            const dateStr = new Date(pour.createdAt).toLocaleDateString(undefined, {
              month: 'short',
              day: 'numeric',
            });

            return (
              <article
                key={pour.id}
                className="bg-[#181614] border border-[#2A2623] rounded-2xl overflow-hidden flex flex-col"
              >
                <div className="aspect-square bg-[radial-gradient(circle_at_50%_45%,#241F1B_0%,#12100E_100%)] p-6 flex items-center justify-center">
                  <img
                    src={pour.imageDataUrl}
                    alt={pour.title}
                    className="w-full h-full object-contain"
                  />
                </div>
                <div className="p-5 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center gap-2 text-xs text-[#9C948B]">
                      <span>{base.name}</span>
                      <span aria-hidden="true">·</span>
                      <span className="capitalize">{pour.vessel.style} cup</span>
                      <span aria-hidden="true">·</span>
                      <span>{dateStr}</span>
                    </div>
                    <h2 className="text-base font-semibold text-[#F5F2EE] mt-1">{pour.title}</h2>
                  </div>

                  <div className="mt-4 pt-4 border-t border-[#26221E] flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onReplayPour(pour)}
                        disabled={pour.actions.length === 0}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#F5F2EE] bg-[#221F1C] border border-[#342E29] rounded-md hover:border-[#D99B58] disabled:opacity-40 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <Play className="w-3.5 h-3.5" />
                        Replay
                      </button>
                      <button
                        type="button"
                        onClick={() => onOrderPour(pour)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#141210] bg-[#D99B58] rounded-md hover:bg-[#E5AA6B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <ShoppingBag className="w-3.5 h-3.5" />
                        Order Cup
                      </button>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleDownload(pour)}
                        className="p-1.5 text-[#9C948B] hover:text-[#F5F2EE] rounded-md hover:bg-[#221F1C] transition-colors cursor-pointer"
                        title="Download PNG"
                        aria-label={`Download ${pour.title}`}
                      >
                        <Download className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeletePour(pour.id)}
                        className="p-1.5 text-[#9C948B] hover:text-[#F87171] rounded-md hover:bg-[#221F1C] transition-colors cursor-pointer"
                        title="Remove from gallery"
                        aria-label={`Delete ${pour.title}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
