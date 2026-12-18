import type {
  ActivityCustomWord,
  ActivityDifficulty,
  ActivityWordEntry,
  ActivityWordPoolFilter,
} from './types';

const CUSTOM_WORDS_KEY = 'spieleblock_activity_custom_words_v1';
const RECENT_WORDS_KEY = 'spieleblock_activity_recent_words_v1';
const MAX_RECENT_ACTIVITY_WORDS = 180;

const CLASSIC_LEVEL_3: readonly string[] = [
  'Elefant', 'Giraffe', 'Pinguin', 'Känguru', 'Schmetterling', 'Schildkröte', 'Krokodil', 'Eichhörnchen',
  'Fledermaus', 'Marienkäfer', 'Regenwurm', 'Seestern', 'Tintenfisch', 'Flamingo', 'Stachelschwein', 'Nilpferd',
  'Waschbär', 'Faultier', 'Schneemann', 'Regenbogen', 'Wasserfall', 'Sonnenblume', 'Kaktus', 'Tannenbaum',
  'Pilz', 'Vulkan', 'Lagerfeuer', 'Sternschnuppe', 'Eiszapfen', 'Gewitter', 'Sandburg', 'Strandkorb',
  'Zahnbürste', 'Regenschirm', 'Staubsauger', 'Waschmaschine', 'Kühlschrank', 'Mikrowelle', 'Toaster', 'Kaffeemaschine',
  'Bügeleisen', 'Wecker', 'Taschenlampe', 'Rucksack', 'Koffer', 'Schlüsselbund', 'Briefkasten', 'Mülleimer',
  'Gießkanne', 'Rasenmäher', 'Schubkarre', 'Leiter', 'Hammer', 'Schraubenzieher', 'Schere', 'Klebestift',
  'Spaghetti', 'Pfannkuchen', 'Brezel', 'Spiegelei', 'Wassermelone', 'Erdbeere', 'Ananas', 'Popcorn',
  'Geburtstagstorte', 'Zuckerwatte', 'Eiswaffel', 'Käsereibe', 'Nudelholz', 'Pfannenwender', 'Kochlöffel', 'Suppenkelle',
  'Fahrrad', 'Feuerwehrauto', 'Krankenwagen', 'Hubschrauber', 'Heißluftballon', 'U-Boot', 'Segelboot', 'Traktor',
  'Bagger', 'Achterbahn', 'Riesenrad', 'Karussell', 'Trampolin', 'Schaukel', 'Rutsche', 'Zeltplatz',
  'Leuchtturm', 'Ritterburg', 'Pyramide', 'Bauernhof', 'Schwimmbad', 'Spielplatz', 'Bibliothek', 'Bäckerei',
  'Kino', 'Zirkus', 'Gitarre', 'Klavier', 'Trompete', 'Schlagzeug', 'Geige', 'Fernglas',
  'Feuerwehr', 'Polizei', 'Zahnarzt', 'Bäcker', 'Clown', 'Pirat', 'Astronaut', 'Zauberer',
  'Gummistiefel', 'Sonnenbrille', 'Wintermütze', 'Handschuh', 'Badehose', 'Schlafanzug', 'Krone', 'Rettungsring',
  'Schwimmen', 'Klettern', 'Tanzen', 'Singen', 'Kochen', 'Angeln', 'Schlafen', 'Niesen',
  'Gähnen', 'Klatschen', 'Hüpfen', 'Radfahren', 'Skifahren', 'Schlittschuhlaufen', 'Seilspringen', 'Jonglieren',
  'Bügeln', 'Föhnen', 'Zähneputzen', 'Staubsaugen', 'Fensterputzen', 'Rasenmähen', 'Blumenstrauß', 'Schneeballschlacht',
  'Luftballon', 'Drachensteigen', 'Hängematte', 'Liegestuhl', 'Sonnencreme', 'Schwimmflügel', 'Taucherbrille',
];

const CLASSIC_LEVEL_4: readonly string[] = [
  'Kuckucksuhr', 'Zahnarztstuhl', 'Ampelmännchen', 'Zebrastreifen', 'Parkscheinautomat', 'Drehtür', 'Rolltreppe', 'Fahrstuhl',
  'Feuerlöscher', 'Notausgang', 'Rettungsweste', 'Schwimmweste', 'Klettergerüst', 'Tischtennisplatte', 'Fußballtor', 'Basketballkorb',
  'Schachbrett', 'Würfelbecher', 'Kartenspiel', 'Sparschwein', 'Sanduhr', 'Kompass', 'Lupe', 'Mikroskop',
  'Teleskop', 'Schreibmaschine', 'Plattenspieler', 'Kassettenrekorder', 'Kopfhörer', 'Megafon', 'Wetterfahne', 'Windmühle',
  'Vogelscheuche', 'Gartenzwerg', 'Gewächshaus', 'Baumhaus', 'Hochsitz', 'Hängebrücke', 'Zugbrücke', 'Wasserturm',
  'Schornsteinfeger', 'Briefträger', 'Busfahrer', 'Kapitän', 'Dirigent', 'Detektiv', 'Archäologe', 'Tierarzt',
  'Tierpfleger', 'Gärtner', 'Tischler', 'Schmied', 'Uhrmacher', 'Konditor', 'Kellner', 'Reiseführer',
  'Schlafwandeln', 'Seiltanzen', 'Bauchreden', 'Münzwurf', 'Armdrücken', 'Tauziehen', 'Versteckspiel', 'Sackhüpfen',
  'Topfschlagen', 'Kissenschlacht', 'Schnitzeljagd', 'Schatzsuche', 'Flaschenpost', 'Lagerkoller', 'Heimweh', 'Fernweh',
  'Lampenfieber', 'Muskelkater', 'Schluckauf', 'Gänsehaut', 'Ohrwurm', 'Sonnenbrand', 'Frostbeule', 'Bauchschmerzen',
  'Kopfstand', 'Purzelbaum', 'Handstand', 'Radschlag', 'Spagat', 'Liegestütz', 'Kniebeuge', 'Hampelmann',
  'Seifenblase', 'Pusteblume', 'Kleeblatt', 'Tannenzapfen', 'Kastanie', 'Vogelnest', 'Spinnennetz', 'Bienenstock',
  'Ameisenhaufen', 'Maulwurfshügel', 'Igel', 'Chamäleon', 'Kolibri', 'Glühwürmchen', 'Libelle', 'Seepferdchen',
  'Walross', 'Schnabeltier', 'Erdmännchen', 'Nasenbär', 'Kugelfisch', 'Schwertwal', 'Schneeleopard', 'Steinbock',
  'Mausefalle', 'Fliegenklatsche', 'Nussknacker', 'Korkenzieher', 'Dosenöffner', 'Eierschneider', 'Knoblauchpresse', 'Schneebesen',
  'Wäscheklammer', 'Wäscheständer', 'Bügelbrett', 'Nähmaschine', 'Steckdose', 'Verlängerungskabel', 'Glühbirne', 'Kerzenständer',
  'Lesezeichen', 'Radiergummi', 'Anspitzer', 'Zirkel', 'Geodreieck', 'Tafelkreide', 'Schulranzen', 'Pausenbrot',
  'Flugbegleiter', 'Gepäckband', 'Passkontrolle', 'Wartezimmer', 'Umkleidekabine', 'Kassenbon', 'Einkaufswagen', 'Pfandflasche',
];

const CLASSIC_LEVEL_5: readonly string[] = [
  'Schadenfreude', 'Fremdschämen', 'Torschlusspanik', 'Gedankenlesen', 'Zeitlupe', 'Zeitreise', 'Schwerelosigkeit', 'Gleichgewicht',
  'Gerechtigkeit', 'Eifersucht', 'Neugierde', 'Ungeduld', 'Vorfreude', 'Nostalgie', 'Geborgenheit', 'Einsamkeit',
  'Hoffnung', 'Vertrauen', 'Zweifel', 'Mutprobe', 'Notlüge', 'Geheimnis', 'Gerücht', 'Missverständnis',
  'Überraschung', 'Zufall', 'Schicksal', 'Abenteuer', 'Fantasie', 'Erinnerung', 'Traumdeutung', 'Albtraum',
  'Tagtraum', 'Schlaflosigkeit', 'Geistesblitz', 'Denkpause', 'Wissenslücke', 'Zungenbrecher', 'Wortspiel', 'Sprichwort',
  'Bauchgefühl', 'Menschenkenntnis', 'Teamgeist', 'Fairplay', 'Ehrgeiz', 'Perfektionismus', 'Prokrastination', 'Langeweile',
  'Alltagsstress', 'Feierabend', 'Brückentag', 'Zeitumstellung', 'Schaltjahr', 'Sonnenfinsternis', 'Mondfinsternis', 'Polarlicht',
  'Sternbild', 'Milchstraße', 'Horizont', 'Fata-Morgana', 'Treibsand', 'Sackgasse', 'Umleitung', 'Stauende',
  'Rettungsgasse', 'Geschwindigkeitsbegrenzung', 'Führerscheinprüfung', 'Lampenwechsel', 'Stromausfall', 'Rohrbruch', 'Dachschaden', 'Erdbeben',
  'Vulkanausbruch', 'Lawinengefahr', 'Hochwasser', 'Trockenheit', 'Naturschutz', 'Artenvielfalt', 'Jahreszeit', 'Klimawandel',
  'Schwerkraft', 'Magnetismus', 'Kettenreaktion', 'Tarnkappe', 'Zaubertrank', 'Kristallkugel', 'Schatzkarte', 'Labyrinth',
  'Geisterbahn', 'Spiegelkabinett', 'Seifenoper', 'Krimidinner', 'Stegreiftheater', 'Pantomime', 'Bauchredner', 'Entfesselungskünstler',
  'Zirkusdirektor', 'Stuntman', 'Doppelgänger', 'Hochstapler', 'Schwarzfahrer', 'Morgenmuffel', 'Nachteule', 'Bücherwurm',
  'Stubenhocker', 'Weltenbummler', 'Glückspilz', 'Pechvogel', 'Angsthase', 'Schlafmütze', 'Quasselstrippe', 'Besserwisser',
  'Sparfuchs', 'Nasenbluten', 'Platzangst', 'Höhenangst', 'Seekrankheit', 'Jetlag', 'Reisefieber', 'Frühlingsgefühle',
  'Winterschlaf', 'Zugvogel', 'Schatztruhe', 'Sanduhrprinzip', 'Dominoeffekt', 'Schneeballeffekt', 'Teufelskreis', 'Zwickmühle',
];

const MODERN_LEVEL_3: readonly string[] = [
  'Smartphone', 'Ladekabel', 'Powerbank', 'Bluetooth', 'Smartwatch', 'Tablet', 'Laptop', 'Tastatur',
  'Computermaus', 'Bildschirm', 'Webcam', 'Mikrofon', 'Lautsprecher', 'Fernbedienung', 'Spielekonsole', 'Controller',
  'Joystick', 'Roboter', 'Drohne', 'E-Bike', 'E-Scooter', 'Lastenrad', 'E-Auto', 'Ladestation',
  'Solaranlage', 'Windrad', 'Trinkflasche', 'Thermoskanne', 'Brotdose', 'Stoffbeutel', 'Pfandautomat', 'Kaffeebecher',
  'Hafermilch', 'Avocado', 'Smoothie', 'Sushi', 'Ramen', 'Tofu', 'Falafel', 'Pizzaofen',
  'Heißluftfritteuse', 'Saugroboter', 'Mähroboter', 'Lichterkette', 'Duftkerze', 'Yogamatte', 'Hantel', 'Kletterhalle',
  'Boulderwand', 'Skateboard', 'Longboard', 'Stand-up-Paddle', 'Campingkocher', 'Stirnlampe', 'Isomatte', 'Schlafsack',
  'Wanderrucksack', 'Selfie', 'Emoji', 'Sticker', 'Hashtag', 'Livestream', 'Podcast', 'Playlist',
  'Hörbuch', 'E-Book', 'QR-Code', 'Barcode', 'Passwort', 'Flugmodus', 'Lautlos', 'Vibration',
  'Bildschirmfoto', 'Sprachnachricht', 'Videoanruf', 'Gruppenchat', 'Klingelton', 'Weckton', 'Kalender', 'Wetterapp',
  'Navi', 'Fahrkarte', 'Deutschlandticket', 'Bahnsteig', 'Verspätung', 'Sitzplatzreservierung', 'Bordbistro', 'Kinoabend',
  'Spieleabend', 'WG-Küche', 'Putzplan', 'Einkaufsliste', 'Lieferdienst', 'Paketstation', 'Klingelschild',
];

const MODERN_LEVEL_4: readonly string[] = [
  'WLAN-Passwort', 'Akkuwarnung', 'Funkloch', 'Datenvolumen', 'App-Update', 'Systemabsturz', 'Ladebalken', 'Fehlermeldung',
  'Spamordner', 'Newsletter', 'Warenkorb', 'Bezahlkarte', 'Kontaktlos', 'Self-Checkout', 'Kassensturz', 'Rabattcode',
  'Gutschein', 'Flohmarkt', 'Secondhand', 'Upcycling', 'Mülltrennung', 'Biomüll', 'Komposthaufen', 'Balkonkraftwerk',
  'Wärmepumpe', 'Fahrgemeinschaft', 'Carsharing', 'Nachtzug', 'Interrail', 'Städtetrip', 'Rucksackreise', 'Wildcampen',
  'Binge-Watching', 'Serienmarathon', 'Cliffhanger', 'Spoiler', 'Plottwist', 'Soundtrack', 'Fanclub', 'Cosplay',
  'Escaperoom', 'Lasertag', 'Minigolf', 'Kegelbahn', 'Karaoke', 'Pubquiz', 'Brettspielcafé', 'Bosskampf',
  'Speedrun', 'Highscore', 'Speicherpunkt', 'Ladebildschirm', 'Lag', 'Respawn', 'Pixelgrafik', 'Multiplayer',
  'Koop-Modus', 'Lootbox', 'Spielstand', 'Cheatcode', 'Tutorial', 'Endgegner', 'Levelaufstieg', 'Homeoffice',
  'Videokonferenz', 'Stummschalten', 'Bildschirmteilen', 'Kaffeepause', 'Mittagstief', 'Feierabendrunde', 'Lernzettel', 'Karteikarte',
  'Klausurenphase', 'Gruppenarbeit', 'Präsentation', 'Beamer', 'Whiteboard', 'Textmarker', 'Mensaessen', 'Barista',
  'Matcha', 'Bubbletea', 'Veggieburger', 'Sauerteig', 'Mealprep', 'Wochenmarkt', 'Unverpacktladen', 'Foodsharing',
  'Rettertüte', 'Bücherschrank', 'Reparaturcafé', 'Tauschbörse', 'Nachbarschaftshilfe', 'Balkongarten', 'Hochbeet', 'Zimmerpflanze',
  'Ableger', 'Umtopfen', 'Gießplan', 'Schreibtischlampe', 'Kabelsalat', 'Mehrfachstecker', 'Adapter', 'Dunkelmodus',
  'Nachtlicht', 'Lesemodus', 'Blaulichtfilter', 'Fingerabdruck', 'Gesichtserkennung', 'Pincode', 'Entsperrmuster',
];

const MODERN_LEVEL_5: readonly string[] = [
  'Algorithmus', 'Filterblase', 'Echokammer', 'Klickköder', 'Falschmeldung', 'Faktencheck', 'Quellenangabe', 'Datenschutz',
  'Cookie-Banner', 'Privatsphäre', 'Verschlüsselung', 'Zwei-Faktor-Login', 'Phishing', 'Firewall', 'Cloudspeicher', 'Synchronisation',
  'Open-Source', 'KI-Prompt', 'Sprachmodell', 'Halluzination', 'Deepfake', 'Wasserzeichen', 'Urheberrecht', 'Barrierefreiheit',
  'Benutzerfreundlichkeit', 'Dauerschleife', 'Endlosscrollen', 'Bildschirmzeit', 'Digitaldetox', 'Erreichbarkeit', 'Reizüberflutung', 'Multitasking',
  'Aufschieberitis', 'Fokusmodus', 'Lernblockade', 'Impostorsyndrom', 'Gruppenzwang', 'Bestätigungsfehler', 'Wahrnehmung', 'Ghosting',
  'Breadcrumbing', 'Situationship', 'Freundeskreis', 'Wahlfamilie', 'WG-Casting', 'Mietpreisbremse', 'Nebenkosten', 'Nachhaltigkeit',
  'Klimaneutralität', 'Kreislaufwirtschaft', 'Pfandsystem', 'Mikroplastik', 'Fastfashion', 'Greenwashing', 'Artenschutz', 'Verkehrswende',
  'Energiewende', 'Schienenersatzverkehr', 'Anschlusszug', 'Zugbindung', 'Fahrgastrechte', 'Stoßzeit', 'Pendelstrecke', 'Work-Life-Balance',
  'Teilzeit', 'Ehrenamt', 'Vereinsleben', 'Schwarmintelligenz', 'Crowdfunding', 'Start-up', 'Pitchdeck', 'Trendsetter',
  'Nischenhobby', 'Insiderwitz', 'Runninggag', 'Meme-Kultur', 'Viralität', 'Reichweite', 'Kommentarspalte', 'Liveticker',
  'Eilmeldung', 'Rückblende', 'Zukunftsmusik', 'Zeitzonenwechsel', 'Kulturschock', 'Fernbeziehung', 'Vertrauensfrage',
];

export const ACTIVITY_WORD_POOL: readonly ActivityWordEntry[] = [
  ...CLASSIC_LEVEL_3.map((word): ActivityWordEntry => ({ word, difficulty: 3, era: 'classic' })),
  ...CLASSIC_LEVEL_4.map((word): ActivityWordEntry => ({ word, difficulty: 4, era: 'classic' })),
  ...CLASSIC_LEVEL_5.map((word): ActivityWordEntry => ({ word, difficulty: 5, era: 'classic' })),
  ...MODERN_LEVEL_3.map((word): ActivityWordEntry => ({ word, difficulty: 3, era: 'modern' })),
  ...MODERN_LEVEL_4.map((word): ActivityWordEntry => ({ word, difficulty: 4, era: 'modern' })),
  ...MODERN_LEVEL_5.map((word): ActivityWordEntry => ({ word, difficulty: 5, era: 'modern' })),
];

export const ACTIVITY_CLASSIC_COUNT =
  CLASSIC_LEVEL_3.length + CLASSIC_LEVEL_4.length + CLASSIC_LEVEL_5.length;

export const ACTIVITY_MODERN_COUNT =
  MODERN_LEVEL_3.length + MODERN_LEVEL_4.length + MODERN_LEVEL_5.length;

/** Enforces strictly single-word terms (no spaces) just like the original Activity */
export function normalizeSingleActivityWord(raw: string): string {
  const trimmed = raw.trim().replace(/\s+/g, '');
  return trimmed.slice(0, 28);
}

export function loadSavedCustomActivityWords(): ActivityCustomWord[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(CUSTOM_WORDS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is ActivityCustomWord =>
        Boolean(
          item &&
            typeof item.id === 'string' &&
            typeof item.word === 'string' &&
            (item.difficulty === 3 || item.difficulty === 4 || item.difficulty === 5)
        )
    );
  } catch {
    return [];
  }
}

export function saveCustomActivityWords(words: ActivityCustomWord[]): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(CUSTOM_WORDS_KEY, JSON.stringify(words));
}

export function loadRecentActivityWords(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(RECENT_WORDS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((w): w is string => typeof w === 'string')
      : [];
  } catch {
    return [];
  }
}

export function recordRecentActivityWord(word: string): void {
  if (typeof window === 'undefined' || !word) return;
  const prev = loadRecentActivityWords();
  const next = [word, ...prev.filter((w) => w !== word)].slice(
    0,
    MAX_RECENT_ACTIVITY_WORDS
  );
  localStorage.setItem(RECENT_WORDS_KEY, JSON.stringify(next));
}

/**
 * Draws a fresh single-word Activity card matching the selected difficulty & pool filter,
 * avoiding both words already used in this match and recently played words across matches.
 */
export function drawActivityWord(
  difficulty: ActivityDifficulty,
  poolFilter: ActivityWordPoolFilter,
  customWords: ActivityCustomWord[],
  usedInMatch: string[]
): { word: string; era: 'classic' | 'modern' | 'custom' } {
  const usedSet = new Set(usedInMatch.map((w) => w.toLowerCase()));
  const recentSet = new Set(loadRecentActivityWords().map((w) => w.toLowerCase()));

  const baseCandidates: { word: string; era: 'classic' | 'modern' | 'custom' }[] =
    ACTIVITY_WORD_POOL.filter((entry) => {
      if (entry.difficulty !== difficulty) return false;
      if (poolFilter === 'classic' && entry.era !== 'classic') return false;
      if (poolFilter === 'modern' && entry.era !== 'modern') return false;
      return true;
    }).map((entry) => ({ word: entry.word, era: entry.era }));

  const customCandidates: { word: string; era: 'classic' | 'modern' | 'custom' }[] =
    customWords
      .filter((cw) => cw.difficulty === difficulty)
      .map((cw) => ({ word: cw.word, era: 'custom' as const }));

  // Give custom group words a fun boost when available & unused!
  const unusedCustom = customCandidates.filter(
    (c) => !usedSet.has(c.word.toLowerCase())
  );
  if (unusedCustom.length > 0 && Math.random() < 0.28) {
    const picked = unusedCustom[Math.floor(Math.random() * unusedCustom.length)];
    recordRecentActivityWord(picked.word);
    return picked;
  }

  const all = [...customCandidates, ...baseCandidates];
  const fresh = all.filter(
    (c) =>
      !usedSet.has(c.word.toLowerCase()) && !recentSet.has(c.word.toLowerCase())
  );
  const pool =
    fresh.length > 0
      ? fresh
      : all.filter((c) => !usedSet.has(c.word.toLowerCase()));
  const finalPool = pool.length > 0 ? pool : all;

  const picked = finalPool[Math.floor(Math.random() * finalPool.length)] ?? {
    word: 'Lagerfeuer',
    era: 'classic' as const,
  };
  recordRecentActivityWord(picked.word);
  return picked;
}
