import React, { useState } from 'react';
import { ChevronDown, Layers, RotateCw } from 'lucide-react';
import { CardHand } from './CardHand';
import { PlayingCard } from './PlayingCard';
import type { CardDeckId, PlayingCardSpec } from './types';

const DECK_TABS: readonly { id: CardDeckId; label: string; note: string }[] = [
  {
    id: 'german',
    label: 'Altenburger Blatt',
    note: 'Sächsisches Bild: Eichel, Grün, Herz & Schellen mit Zahlen-Pips, Ass & Hof-Figuren',
  },
  {
    id: 'flip7',
    label: 'Flip 7',
    note: 'Klassisch, 12 Days of Flipmas (mit Art-déco-Fächern & Motiven) & Echt fies',
  },
  {
    id: 'wizard',
    label: 'Wizard',
    note: 'Charakterkarten mit Namen (Menschen, Zwerge, Elfen, Riesen), Wizard, Narr & 9 Sonderkarten',
  },
  {
    id: 'seven-wonders',
    label: '7 Wonders',
    note: 'Griechischer Mäander-Fries, Gebäudesilhouetten, Kostenleiste & Zeitalter-Rückseiten',
  },
  {
    id: 'dalmuti',
    label: 'Dalmuti',
    note: 'Mittelalterliche Holzschnitt-Wappen mit eigenem Zunftmotiv von 1 bis 12 & Narr',
  },
];

const SAMPLE_DECK_CARDS: Record<CardDeckId, PlayingCardSpec[]> = {
  german: [
    { deck: 'german', id: 'de-1', suit: 'eichel', rank: 'O', isTrump: true },
    { deck: 'german', id: 'de-2', suit: 'gruen', rank: 'U', isTrump: true },
    { deck: 'german', id: 'de-3', suit: 'herz', rank: 'K' },
    { deck: 'german', id: 'de-4', suit: 'schellen', rank: 'A' },
    { deck: 'german', id: 'de-5', suit: 'eichel', rank: '10' },
    { deck: 'german', id: 'de-6', suit: 'herz', rank: '8' },
  ],
  flip7: [
    { deck: 'flip7', id: 'f7-1', variant: 'classic', kind: 'number', value: 12 },
    { deck: 'flip7', id: 'f7-2', variant: 'classic', kind: 'action', action: 'freeze' },
    { deck: 'flip7', id: 'f7-3', variant: 'flipmas', kind: 'number', value: 10, wrapped: true },
    { deck: 'flip7', id: 'f7-4', variant: 'flipmas', kind: 'number', value: 12 },
    { deck: 'flip7', id: 'f7-5', variant: 'flipmas', kind: 'action', action: 'geschenkkarte' },
    { deck: 'flip7', id: 'f7-6', variant: 'vengeance', kind: 'number', value: 13 },
  ],
  wizard: [
    { deck: 'wizard', id: 'wz-1', kind: 'number', suit: 'blue', value: 7 },
    { deck: 'wizard', id: 'wz-2', kind: 'number', suit: 'red', value: 6 },
    { deck: 'wizard', id: 'wz-3', kind: 'number', suit: 'green', value: 11 },
    { deck: 'wizard', id: 'wz-4', kind: 'number', suit: 'yellow', value: 4 },
    { deck: 'wizard', id: 'wz-5', kind: 'wizard' },
    { deck: 'wizard', id: 'wz-6', kind: 'special', specialId: 'drache' },
  ],
  'seven-wonders': [
    { deck: 'seven-wonders', id: 'sw-1', age: 1, color: 'brown', name: 'Holzplatz', effectLabel: 'Holz' },
    { deck: 'seven-wonders', id: 'sw-2', age: 2, color: 'green', name: 'Schule', effectLabel: 'Tafel', costLabels: ['Holz', 'Papyrus'], chainLabel: 'Akademie' },
    { deck: 'seven-wonders', id: 'sw-3', age: 2, color: 'red', name: 'Ställe', effectLabel: '🛡️🛡️', costLabels: ['Holz', 'Ziegel', 'Erz'] },
    { deck: 'seven-wonders', id: 'sw-4', age: 3, color: 'blue', name: 'Palast', effectLabel: '8 SP', costLabels: ['4 Rohst.'] },
    { deck: 'seven-wonders', id: 'sw-5', age: 3, color: 'purple', name: 'Gilde Wiss.', effectLabel: 'Joker ✦', costLabels: ['2 Holz', '2 Erz'] },
  ],
  dalmuti: [
    { deck: 'dalmuti', id: 'dm-1', rank: 1 },
    { deck: 'dalmuti', id: 'dm-2', rank: 2 },
    { deck: 'dalmuti', id: 'dm-3', rank: 6 },
    { deck: 'dalmuti', id: 'dm-4', rank: 9 },
    { deck: 'dalmuti', id: 'dm-5', rank: 12 },
    { deck: 'dalmuti', id: 'dm-6', rank: 13 },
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
              Originalnahe Illustrationen (inkl. Altenburger Blatt &amp; Flipmas) mit Theme-Rahmen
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
