import React, { useState } from 'react';
import { ChevronDown, Layers, RotateCw } from 'lucide-react';
import { CardHand } from './CardHand';
import { PlayingCard } from './PlayingCard';
import type { CardDeckId, PlayingCardSpec } from './types';

const DECK_TABS: readonly { id: CardDeckId; label: string; note: string }[] = [
  {
    id: 'flip7',
    label: 'Flip 7',
    note: 'Klassisch, Echt fies & 12 Days of Flipmas (Zahlen, Bonus, Geschenkpapier)',
  },
  {
    id: 'dalmuti',
    label: 'Dalmuti',
    note: 'Mittelalterliche Rang-Wappen von 1 (Große:r Dalmuti) bis 12 & Narr',
  },
  {
    id: 'wizard',
    label: 'Wizard',
    note: '4 Element-Farben, Wizard, Narr & alle 9 Jubiläums-Sonderkarten',
  },
  {
    id: 'german',
    label: 'Deutsches Blatt',
    note: 'Eichel, Grün, Herz & Schellen für Skat & Doppelkopf (inkl. Trumpf-Stern)',
  },
  {
    id: 'seven-wonders',
    label: '7 Wonders',
    note: 'Zeitalter I–III Rückseiten & alle 7 Gebäudefarben mit Kosten & Effekten',
  },
];

const SAMPLE_DECK_CARDS: Record<CardDeckId, PlayingCardSpec[]> = {
  flip7: [
    { deck: 'flip7', id: 'f7-1', variant: 'classic', kind: 'number', value: 12 },
    { deck: 'flip7', id: 'f7-2', variant: 'classic', kind: 'modifier', multiplier: 'x2' },
    { deck: 'flip7', id: 'f7-3', variant: 'flipmas', kind: 'number', value: 10, wrapped: true },
    { deck: 'flip7', id: 'f7-4', variant: 'flipmas', kind: 'action', action: 'geschenkkarte' },
    { deck: 'flip7', id: 'f7-5', variant: 'vengeance', kind: 'number', value: 13 },
  ],
  dalmuti: [
    { deck: 'dalmuti', id: 'dm-1', rank: 1 },
    { deck: 'dalmuti', id: 'dm-2', rank: 3 },
    { deck: 'dalmuti', id: 'dm-3', rank: 6 },
    { deck: 'dalmuti', id: 'dm-4', rank: 12 },
    { deck: 'dalmuti', id: 'dm-5', rank: 13 },
  ],
  wizard: [
    { deck: 'wizard', id: 'wz-1', kind: 'wizard' },
    { deck: 'wizard', id: 'wz-2', kind: 'number', suit: 'blue', value: 13 },
    { deck: 'wizard', id: 'wz-3', kind: 'special', specialId: 'drache' },
    { deck: 'wizard', id: 'wz-4', kind: 'special', specialId: 'wolke' },
    { deck: 'wizard', id: 'wz-5', kind: 'jester' },
  ],
  german: [
    { deck: 'german', id: 'de-1', suit: 'eichel', rank: 'O', isTrump: true },
    { deck: 'german', id: 'de-2', suit: 'gruen', rank: 'U', isTrump: true },
    { deck: 'german', id: 'de-3', suit: 'herz', rank: '10', isTrump: true },
    { deck: 'german', id: 'de-4', suit: 'schellen', rank: 'A' },
    { deck: 'german', id: 'de-5', suit: 'eichel', rank: 'K' },
  ],
  'seven-wonders': [
    { deck: 'seven-wonders', id: 'sw-1', age: 1, color: 'brown', name: 'Holzplatz', effectLabel: 'Holz' },
    { deck: 'seven-wonders', id: 'sw-2', age: 2, color: 'green', name: 'Schule', effectLabel: 'Steintafel', costLabels: ['Holz', 'Papyrus'] },
    { deck: 'seven-wonders', id: 'sw-3', age: 2, color: 'red', name: 'Ställe', effectLabel: '🛡️🛡️', costLabels: ['Holz', 'Ziegel', 'Erz'] },
    { deck: 'seven-wonders', id: 'sw-4', age: 3, color: 'blue', name: 'Palast', effectLabel: '8 SP', costLabels: ['4 Rohst.'] },
    { deck: 'seven-wonders', id: 'sw-5', age: 3, color: 'purple', name: 'Gilde Wiss.', effectLabel: 'Joker ✦', costLabels: ['2 Holz', '2 Erz'] },
  ],
};

export const CardDeckShowcase: React.FC = () => {
  const [expanded, setExpanded] = useState(false);
  const [deckId, setDeckId] = useState<CardDeckId>('german');
  const [showBacks, setShowBacks] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const cards = SAMPLE_DECK_CARDS[deckId];
  const activeMeta = DECK_TABS.find((t) => t.id === deckId) ?? DECK_TABS[0];

  const handleToggleCard = (cardId: string) => {
    setSelectedIds((prev) =>
      prev.includes(cardId) ? prev.filter((x) => x !== cardId) : [cardId]
    );
  };

  return (
    <div className="surface-card stack-sm">
      <button
        type="button"
        className="admin-collapse-trigger"
        onClick={() => setExpanded((v) => !v)}
      >
        <div className="player-ident" style={{ gap: 7 }}>
          <Layers size={16} />
          <div style={{ textAlign: 'left' }}>
            <strong>Kartendesigns (Vorschau)</strong>
            <span className="muted-xs block">
              5 eigene Decks inkl. Deutsches Blatt – passen sich deinem Design &amp; Hell/Dunkel an
            </span>
          </div>
        </div>
        <ChevronDown
          size={16}
          style={{
            transform: expanded ? 'rotate(180deg)' : 'none',
            transition: 'transform 0.16s ease',
          }}
        />
      </button>

      {expanded && (
        <div className="stack-sm" style={{ paddingTop: 6 }}>
          <div className="chip-row">
            {DECK_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                className={`pill-btn ${deckId === tab.id ? 'active' : ''}`}
                onClick={() => {
                  setDeckId(tab.id);
                  setSelectedIds([]);
                }}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="section-row-head">
            <span className="muted-xs">{activeMeta.note}</span>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              style={{ minHeight: 30, padding: '4px 9px', flexShrink: 0 }}
              onClick={() => setShowBacks((b) => !b)}
            >
              <RotateCw size={13} />
              <span>{showBacks ? 'Vorderseite' : 'Rückseite'}</span>
            </button>
          </div>

          {showBacks ? (
            <div className="sb-showcase-backs">
              {cards.slice(0, 3).map((c) => (
                <PlayingCard key={c.id} card={c} faceDown size="md" />
              ))}
            </div>
          ) : (
            <CardHand
              cards={cards}
              selectedIds={selectedIds}
              onToggleSelect={handleToggleCard}
              size="md"
              label={`Beispiel-Hand (${activeMeta.label})`}
            />
          )}
        </div>
      )}
    </div>
  );
};
