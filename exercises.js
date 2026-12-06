'use strict';
/* Geräte und Übungsbestand (Deutsch, nur Text).
   equip = harte Voraussetzungen (alle müssen vorhanden sein).
   reps  = Richtwert Wiederholungen bei 40 s Arbeitszeit (0 = zeitbasiert/Halten).
   side  = einseitige Übung: Seitenwechsel zur Halbzeit.
   phase = main | warmup | cooldown | both (nur Mobility: warmup+cooldown). */

const EQUIPMENT = [
  { id: 'matte', name: 'Yogamatte' },
  { id: 'kettlebell', name: 'Kettlebell' },
  { id: 'theraband', name: 'Theraband' },
  { id: 'kurzhanteln', name: 'Kurzhanteln' },
  { id: 'klimmzugstange', name: 'Klimmzugstange' },
  { id: 'stuhl', name: 'Stuhl / Bank' },
  { id: 'springseil', name: 'Springseil' },
  { id: 'faszienrolle', name: 'Faszienrolle' },
];

const FOCUS = [
  { id: 'ganzkoerper', name: 'Ganzkörper' },
  { id: 'oberkoerper', name: 'Oberkörper' },
  { id: 'unterkoerper', name: 'Unterkörper' },
  { id: 'core', name: 'Core' },
  { id: 'cardio', name: 'Cardio / HIIT' },
  { id: 'mobility', name: 'Mobility / Dehnen' },
];

const _F = { ok: 'oberkoerper', uk: 'unterkoerper', core: 'core', cardio: 'cardio', mob: 'mobility' };
function x(id, name, foci, equip, level, reps, muscles, desc, o = {}) {
  return Object.assign({
    id, name,
    focus: foci.split(' ').map(f => _F[f]),
    equip: equip ? equip.split(' ') : [],
    level, reps,
    muscles: muscles.split(', '),
    desc, phase: 'main', side: false, g: id,
  }, o);
}

const EXERCISES = [
  // ---------- Oberkörper ----------
  x('liegestuetze', 'Liegestütze', 'ok core', '', 2, 12, 'Brust, Trizeps, Schultern', 'Hände etwas breiter als schulterbreit, Körper bildet eine gerade Linie. Brust kontrolliert zum Boden senken und kraftvoll wieder hochdrücken.', { g: 'pushup' }),
  x('knie-liegestuetze', 'Knie-Liegestütze', 'ok', '', 1, 10, 'Brust, Trizeps', 'Wie Liegestütze, aber die Knie bleiben am Boden. Rücken und Hüfte bleiben dabei gerade.', { g: 'pushup' }),
  x('diamant-liegestuetze', 'Diamant-Liegestütze', 'ok', '', 3, 8, 'Trizeps, Brust', 'Hände unter der Brust, Daumen und Zeigefinger bilden eine Raute. Ellbogen eng am Körper beugen und wieder strecken.', { g: 'pushup' }),
  x('pike-liegestuetze', 'Pike-Liegestütze', 'ok', '', 2, 10, 'Schultern, Trizeps', 'Hüfte nach oben schieben (umgekehrtes V), Kopf zwischen den Armen Richtung Boden senken und wieder hochdrücken.'),
  x('dips-stuhl', 'Dips am Stuhl', 'ok', 'stuhl', 2, 12, 'Trizeps, Schultern', 'Hände am Rand eines stabilen Stuhls hinter dem Körper. Ellbogen beugen, bis die Oberarme waagerecht sind, dann hochdrücken.'),
  x('superman', 'Superman', 'ok core', '', 1, 12, 'unterer Rücken, Schultern', 'In Bauchlage Arme und Beine gleichzeitig vom Boden heben, kurz halten und kontrolliert absenken.'),
  x('schulterklopfen', 'Schulterklopfen im Stütz', 'ok core', '', 1, 0, 'Schultern, Core', 'Im hohen Stütz abwechselnd mit einer Hand die gegenüberliegende Schulter berühren. Die Hüfte bleibt ruhig.'),
  x('kb-schulterdruecken', 'Kettlebell-Schulterdrücken', 'ok', 'kettlebell', 2, 10, 'Schultern, Trizeps', 'Kettlebell auf Schulterhöhe, Rumpf fest. Gewicht gerade über den Kopf drücken und kontrolliert zurückführen. Seitenwechsel zur Halbzeit.', { side: true }),
  x('kb-rudern', 'Kettlebell-Rudern einarmig', 'ok', 'kettlebell', 2, 12, 'Rücken, Bizeps', 'Vorgebeugt mit geradem Rücken, eine Hand stützt sich am Oberschenkel oder Stuhl. Kettlebell zur Hüfte ziehen. Seitenwechsel zur Halbzeit.', { side: true }),
  x('kb-halo', 'Kettlebell-Halo', 'ok core', 'kettlebell', 1, 10, 'Schultern, Core', 'Kettlebell kopfüber vor der Brust halten und in engem Kreis um den Kopf führen. Rumpf angespannt, Richtung zur Halbzeit wechseln.'),
  x('kh-schulterdruecken', 'Kurzhantel-Schulterdrücken', 'ok', 'kurzhanteln', 2, 12, 'Schultern, Trizeps', 'Hanteln auf Schulterhöhe, Rumpf fest. Beide Hanteln über den Kopf drücken und kontrolliert absenken.'),
  x('kh-rudern', 'Kurzhantel-Rudern einarmig', 'ok', 'kurzhanteln', 2, 12, 'Rücken, Bizeps', 'Vorgebeugt, eine Hand stützt sich ab. Hantel zur Hüfte ziehen, Schulterblatt zusammenziehen. Seitenwechsel zur Halbzeit.', { side: true }),
  x('kh-bizepscurl', 'Bizepscurls', 'ok', 'kurzhanteln', 1, 12, 'Bizeps', 'Ellbogen am Körper, Hanteln kontrolliert zur Schulter curlen und langsam absenken.'),
  x('kh-trizeps', 'Trizepsdrücken über Kopf', 'ok', 'kurzhanteln', 1, 12, 'Trizeps', 'Eine Hantel mit beiden Händen über dem Kopf, Ellbogen zeigen nach vorn. Hantel hinter den Kopf absenken und wieder strecken.'),
  x('kh-seitheben', 'Seitheben', 'ok', 'kurzhanteln', 1, 12, 'Schultern', 'Arme leicht gebeugt seitlich bis Schulterhöhe heben und langsam absenken. Nicht schwingen.'),
  x('kh-brustpresse', 'Brustpressen am Boden', 'ok', 'kurzhanteln', 2, 12, 'Brust, Trizeps', 'In Rückenlage Hanteln über der Brust nach oben drücken, die Oberarme berühren unten kurz den Boden.'),
  x('tb-rudern', 'Theraband-Rudern', 'ok', 'theraband', 1, 15, 'Rücken, Bizeps', 'Im Sitzen, Band um die Füße. Mit geradem Rücken die Griffe zum Bauch ziehen und die Schulterblätter zusammenführen.'),
  x('tb-face-pull', 'Theraband Face Pulls', 'ok', 'theraband', 1, 15, 'hintere Schulter, oberer Rücken', 'Band auf Brusthöhe an Tür oder Stange befestigen. Griffe zum Gesicht ziehen, Ellbogen hoch und außen.'),
  x('tb-bizepscurl', 'Theraband-Bizepscurls', 'ok', 'theraband', 1, 15, 'Bizeps', 'Auf das Band stellen, Ellbogen am Körper, Griffe zur Schulter curlen und langsam zurück.'),
  x('tb-brustpresse', 'Theraband-Brustpresse', 'ok', 'theraband', 2, 15, 'Brust, Trizeps', 'Band hinter dem Rücken um die Schulterblätter, Hände nach vorn drücken und gegen den Zug kontrolliert zurückführen.'),
  x('tb-pull-apart', 'Theraband Pull-Aparts', 'ok', 'theraband', 1, 15, 'hintere Schulter, oberer Rücken', 'Band mit gestreckten Armen vor der Brust halten und auseinanderziehen, bis die Arme seitlich auf Brusthöhe sind.'),
  x('klimmzuege', 'Klimmzüge', 'ok', 'klimmzugstange', 3, 6, 'Rücken, Bizeps', 'Schulterbreit greifen, aus dem Hang das Kinn über die Stange ziehen und kontrolliert wieder ablassen.'),
  x('toter-hang', 'Toter Hang', 'ok', 'klimmzugstange', 1, 0, 'Unterarme, Schultern, Rücken', 'An der Stange hängen, Schultern leicht aktiv nach unten ziehen und die Position halten.'),

  // ---------- Unterkörper ----------
  x('kniebeugen', 'Kniebeugen', 'uk', '', 1, 15, 'Oberschenkel, Gesäß', 'Füße schulterbreit, Hüfte nach hinten unten schieben, Brust aufrecht, Knie folgen den Zehen. Kraftvoll hochdrücken.', { g: 'squat' }),
  x('sumo-kniebeugen', 'Sumo-Kniebeugen', 'uk', '', 1, 15, 'Innenseite Oberschenkel, Gesäß', 'Sehr breiter Stand, Fußspitzen nach außen. Tief beugen, Knie in Richtung der Zehen, Oberkörper aufrecht.', { g: 'squat' }),
  x('ausfallschritte', 'Ausfallschritte', 'uk', '', 1, 12, 'Oberschenkel, Gesäß', 'Großer Schritt nach vorn, hinteres Knie zum Boden senken, vorderes Knie bleibt über dem Fuß. Abstoßen und Beine wechseln.', { g: 'lunge' }),
  x('seitl-ausfallschritte', 'Seitliche Ausfallschritte', 'uk', '', 1, 12, 'Oberschenkel, Gesäß, Adduktoren', 'Großer Schritt zur Seite, Hüfte nach hinten, das Standbein beugt sich, das andere bleibt gestreckt. Zurückdrücken und Seite wechseln.', { g: 'lunge' }),
  x('bulgarische-kniebeuge', 'Bulgarische Kniebeuge', 'uk', 'stuhl', 2, 10, 'Oberschenkel, Gesäß', 'Hinterer Fuß liegt auf dem Stuhl, das vordere Bein macht die Kniebeuge. Seitenwechsel zur Halbzeit.', { side: true, g: 'lunge' }),
  x('wandsitz', 'Wandsitz', 'uk', '', 1, 0, 'Oberschenkel', 'Rücken an der Wand, Knie im 90-Grad-Winkel. Position halten.'),
  x('glute-bridge', 'Glute Bridge', 'uk core', '', 1, 15, 'Gesäß, Beinrückseite', 'In Rückenlage Füße aufstellen und die Hüfte heben, bis der Körper eine Linie bildet. Oben das Gesäß anspannen.', { g: 'bridge' }),
  x('einbeinige-bruecke', 'Einbeinige Glute Bridge', 'uk core', '', 2, 10, 'Gesäß, Beinrückseite', 'Wie Glute Bridge, aber ein Bein bleibt gestreckt in der Luft. Seitenwechsel zur Halbzeit.', { side: true, g: 'bridge' }),
  x('wadenheben', 'Wadenheben', 'uk', '', 1, 20, 'Waden', 'Aufrecht stehen, auf die Zehenspitzen heben, oben kurz halten und langsam absenken. Zum Festhalten an der Wand abstützen.'),
  x('step-ups', 'Step-ups', 'uk', 'stuhl', 1, 12, 'Oberschenkel, Gesäß', 'Mit einem Fuß auf einen stabilen Stuhl oder eine Bank steigen, aufrichten, kontrolliert absteigen. Seitenwechsel zur Halbzeit.', { side: true }),
  x('sprung-kniebeugen', 'Sprung-Kniebeugen', 'uk cardio', '', 2, 12, 'Oberschenkel, Gesäß', 'Tief in die Kniebeuge gehen und explosiv nach oben springen. Weich landen und direkt in die nächste Wiederholung.', { g: 'squat' }),
  x('kb-goblet', 'Goblet Squat', 'uk', 'kettlebell', 1, 12, 'Oberschenkel, Gesäß, Core', 'Kettlebell vor der Brust halten, tiefe Kniebeuge, Ellbogen drücken innen gegen die Knie.', { g: 'squat' }),
  x('kb-swing', 'Kettlebell-Swing', 'uk cardio', 'kettlebell', 2, 15, 'Gesäß, Beinrückseite, Rücken', 'Hüfte explosiv nach vorn strecken und die Kettlebell bis Brusthöhe schwingen. Die Kraft kommt aus der Hüfte, nicht aus den Armen.'),
  x('kb-kreuzheben', 'Kettlebell-Kreuzheben', 'uk', 'kettlebell', 1, 12, 'Beinrückseite, Gesäß, Rücken', 'Kettlebell zwischen den Füßen, Hüfte nach hinten schieben und mit geradem Rücken wieder aufrichten.', { g: 'hinge' }),
  x('kh-rdl', 'Rumänisches Kreuzheben', 'uk', 'kurzhanteln', 2, 12, 'Beinrückseite, Gesäß', 'Hanteln vor den Oberschenkeln, Hüfte weit nach hinten schieben, Rücken gerade. Spannung in der Beinrückseite spüren, dann aufrichten.', { g: 'hinge' }),
  x('kh-ausfallschritte', 'Ausfallschritte mit Hanteln', 'uk', 'kurzhanteln', 2, 10, 'Oberschenkel, Gesäß', 'Hanteln seitlich halten, großer Schritt nach vorn, hinteres Knie zum Boden, Beine wechseln.', { g: 'lunge' }),
  x('tb-seitschritte', 'Theraband-Seitschritte', 'uk', 'theraband', 1, 0, 'Gesäß, Hüftabduktoren', 'Band um die Oberschenkel oder Knöchel, leicht in die Knie, kleine Schritte zur Seite und die Spannung halten.'),
  x('tb-kniebeugen', 'Kniebeugen mit Band', 'uk', 'theraband', 1, 15, 'Oberschenkel, Gesäß', 'Band über den Knien. Beim Beugen die Knie aktiv nach außen gegen das Band drücken.', { g: 'squat' }),
  x('tb-clamshell', 'Clamshell mit Band', 'uk', 'theraband', 1, 15, 'Gesäß, Hüfte', 'Seitlage, Band um die Oberschenkel, Knie angewinkelt. Oberes Knie öffnen, ohne dass das Becken kippt. Seitenwechsel zur Halbzeit.', { side: true }),

  // ---------- Core ----------
  x('plank', 'Unterarmstütz (Plank)', 'core', '', 1, 0, 'Core, Schultern', 'Unterarme unter den Schultern, Körper bildet eine gerade Linie. Bauch und Gesäß anspannen, nicht ins Hohlkreuz fallen.', { g: 'plank' }),
  x('seitstuetz', 'Seitstütz', 'core', '', 2, 0, 'seitlicher Core', 'Auf einem Unterarm seitlich stützen, Hüfte oben halten, Körper bildet eine Linie. Seitenwechsel zur Halbzeit.', { side: true, g: 'plank' }),
  x('dead-bug', 'Dead Bug', 'core', '', 1, 12, 'Core', 'In Rückenlage Arme und Beine nach oben. Gegenüberliegenden Arm und Bein langsam strecken, der untere Rücken bleibt am Boden.'),
  x('bird-dog', 'Bird Dog', 'core', '', 1, 10, 'Core, unterer Rücken', 'Im Vierfüßlerstand gegenüberliegenden Arm und Bein strecken, kurz halten, dann wechseln.'),
  x('crunches', 'Crunches', 'core', '', 1, 15, 'gerade Bauchmuskeln', 'Rückenlage, Füße aufgestellt. Schultern vom Boden lösen, Bauch anspannen, ohne am Nacken zu ziehen.', { g: 'crunch' }),
  x('bicycle-crunches', 'Bicycle Crunches', 'core', '', 2, 20, 'Bauch, schräge Bauchmuskeln', 'Rückenlage, abwechselnd Ellbogen zum gegenüberliegenden Knie führen, das andere Bein streckt sich.', { g: 'crunch' }),
  x('beinheben', 'Beinheben liegend', 'core', '', 2, 12, 'untere Bauchmuskeln', 'In Rückenlage gestreckte Beine bis zur Senkrechten heben und kontrolliert absenken, ohne ins Hohlkreuz zu gehen.'),
  x('russian-twist', 'Russian Twist', 'core', '', 2, 20, 'schräge Bauchmuskeln', 'Im Sitz leicht zurücklehnen, Füße angehoben oder am Boden. Oberkörper abwechselnd nach links und rechts drehen.', { g: 'twist' }),
  x('kb-russian-twist', 'Russian Twist mit Kettlebell', 'core', 'kettlebell', 2, 16, 'schräge Bauchmuskeln', 'Wie Russian Twist, die Kettlebell vor der Brust halten und von Seite zu Seite führen.', { g: 'twist' }),
  x('hollow-hold', 'Hollow Hold', 'core', '', 3, 0, 'Core', 'In Rückenlage Schultern und gestreckte Beine leicht anheben, unterer Rücken bleibt am Boden, der Körper bildet eine Bananenform.'),
  x('haengendes-knieheben', 'Hängendes Knieheben', 'core', 'klimmzugstange', 3, 10, 'untere Bauchmuskeln, Unterarme', 'An der Stange hängen und die Knie kontrolliert zur Brust ziehen, ohne zu schwingen.'),
  x('pallof-press', 'Pallof Press', 'core', 'theraband', 2, 10, 'Core, schräge Bauchmuskeln', 'Band seitlich fixiert, mit beiden Händen vor der Brust halten und gerade nach vorn drücken. Der Rumpf hält gegen die Drehung. Seitenwechsel zur Halbzeit.', { side: true }),
  x('mountain-climbers', 'Mountain Climbers', 'core cardio', '', 1, 0, 'Core, Schultern, Beine', 'Im hohen Stütz abwechselnd die Knie schnell Richtung Brust ziehen. Hüfte bleibt tief, Rücken gerade.', { g: 'climber' }),

  // ---------- Cardio ----------
  x('hampelmann', 'Hampelmann', 'cardio', '', 1, 0, 'Ganzkörper', 'Aus dem Stand mit gegrätschten Beinen springen und gleichzeitig die Arme über dem Kopf zusammenführen.'),
  x('kniehebelauf', 'Kniehebelauf', 'cardio', '', 1, 0, 'Beine, Core', 'Auf der Stelle laufen und die Knie dabei hoch bis zur Hüfthöhe ziehen. Arme laufen aktiv mit.'),
  x('anfersen', 'Anfersen', 'cardio', '', 1, 0, 'Beinrückseite', 'Auf der Stelle laufen und die Fersen abwechselnd zum Gesäß schnellen lassen.'),
  x('skater', 'Skater-Sprünge', 'cardio uk', '', 2, 0, 'Beine, Gesäß', 'Seitlich von Bein zu Bein springen, das hintere Bein schwingt hinter dem Standbein vorbei. Weich landen.'),
  x('burpees', 'Burpees', 'cardio', '', 3, 10, 'Ganzkörper', 'Aus dem Stand in den Stütz springen, Liegestütz (optional), zurück in die Hocke und explosiv nach oben springen.'),
  x('schattenboxen', 'Schattenboxen', 'cardio ok', '', 1, 0, 'Schultern, Arme, Core', 'Leicht federnd stehen und schnelle Schläge abwechselnd mit beiden Armen in die Luft schlagen.'),
  x('seilspringen', 'Seilspringen', 'cardio', 'springseil', 1, 0, 'Waden, Ausdauer', 'Mit kleinen, lockeren Sprüngen über das Seil springen. Handgelenke drehen, nicht die Arme.'),
  x('plank-jacks', 'Plank Jacks', 'cardio core', '', 2, 0, 'Core, Schultern, Beine', 'Im Unterarm- oder hohen Stütz die Füße wie beim Hampelmann auseinander und wieder zusammen springen.', { g: 'climber' }),
  x('baerenkriechen', 'Bärenkriechen', 'cardio ok core', '', 2, 0, 'Schultern, Core, Beine', 'Auf Händen und Füßen mit knapp angehobenen Knien vor und zurück krabbeln. Rücken bleibt flach.'),
  x('sprung-ausfallschritte', 'Sprung-Ausfallschritte', 'cardio uk', '', 3, 12, 'Oberschenkel, Gesäß', 'Aus dem Ausfallschritt explosiv hochspringen, in der Luft die Beine wechseln und weich landen.', { g: 'lunge' }),

  // ---------- Mobility: Aufwärmen ----------
  x('armkreisen', 'Armkreisen', 'mob', '', 1, 0, 'Schultern', 'Arme seitlich ausstrecken, erst kleine, dann große Kreise, jeweils vorwärts und rückwärts.', { phase: 'warmup' }),
  x('hueftkreisen', 'Hüftkreisen', 'mob', '', 1, 0, 'Hüfte', 'Hände an die Hüfte, große kreisende Bewegung mit dem Becken. Zur Halbzeit die Richtung wechseln.', { phase: 'warmup' }),
  x('weltbeste-dehnung', 'Weltbeste Dehnung', 'mob', '', 1, 0, 'Hüfte, Rücken, Beine', 'Tiefer Ausfallschritt, Hand neben den Fuß, Oberkörper zum vorderen Bein öffnen und den Arm zur Decke strecken. Seitenwechsel zur Halbzeit.', { phase: 'warmup', side: true }),
  x('inchworm', 'Inchworm', 'mob', '', 1, 0, 'Beinrückseite, Schultern, Core', 'Aus dem Stand vorbeugen, mit den Händen in den Stütz laufen und wieder zu den Füßen zurückgehen.', { phase: 'warmup' }),
  x('beinpendel', 'Beinpendel', 'mob', '', 1, 0, 'Hüfte, Beinrückseite', 'Seitlich an der Wand abstützen und ein Bein locker vor und zurück schwingen. Seitenwechsel zur Halbzeit.', { phase: 'warmup', side: true }),
  x('thorax-rotation', 'Brustwirbelsäulen-Rotation', 'mob', '', 1, 0, 'oberer Rücken, Schultern', 'Im Vierfüßlerstand eine Hand hinter den Kopf legen, den Ellbogen zur Decke öffnen und wieder einrollen. Seitenwechsel zur Halbzeit.', { phase: 'warmup', side: true }),
  x('tb-pass-through', 'Schulter-Pass-Through mit Band', 'mob', 'theraband', 1, 0, 'Schultern, Brust', 'Band mit breitem Griff vor dem Körper, mit gestreckten Armen über den Kopf nach hinten führen und zurück.', { phase: 'warmup' }),
  x('katze-kuh', 'Katze-Kuh', 'mob', 'matte', 1, 0, 'Rücken, Core', 'Im Vierfüßlerstand den Rücken abwechselnd rund machen und durchhängen lassen, im Atemrhythmus.', { phase: 'both' }),
  x('tiefe-hocke', 'Tiefe Hocke halten', 'mob', '', 1, 0, 'Hüfte, Sprunggelenke, Rücken', 'Tief in die Hocke gehen, die Ellbogen drücken die Knie leicht auseinander, Rücken aufrecht. Position halten.', { phase: 'both' }),
  x('herabschauender-hund', 'Herabschauender Hund', 'mob', 'matte', 1, 0, 'Beinrückseite, Rücken, Schultern', 'Hände und Füße am Boden, Hüfte weit nach oben schieben, Fersen Richtung Boden. Dehnt Rücken und Beinrückseite.', { phase: 'both' }),

  // ---------- Mobility: Cool-down ----------
  x('kindhaltung', 'Kindhaltung', 'mob', 'matte', 1, 0, 'Rücken, Hüfte', 'Auf die Fersen setzen, den Oberkörper nach vorn ablegen und die Arme lang ausstrecken. Ruhig atmen.', { phase: 'cooldown' }),
  x('taube', 'Taube', 'mob', 'matte', 2, 0, 'Gesäß, Hüfte', 'Ein Knie vorn am Boden, das andere Bein nach hinten gestreckt, Oberkörper nach vorn ablegen. Seitenwechsel zur Halbzeit.', { phase: 'cooldown', side: true }),
  x('hueftbeuger-dehnung', 'Hüftbeuger-Dehnung', 'mob', '', 1, 0, 'Hüftbeuger, Oberschenkel', 'Tiefer Ausfallschritt, hinteres Knie am Boden, Hüfte sanft nach vorn schieben. Seitenwechsel zur Halbzeit.', { phase: 'cooldown', side: true }),
  x('quadrizeps-dehnung', 'Oberschenkel-Dehnung (vorn)', 'mob', '', 1, 0, 'Oberschenkelvorderseite', 'Im Stand die Ferse zum Gesäß ziehen, Knie zeigen nach unten. Seitenwechsel zur Halbzeit.', { phase: 'cooldown', side: true }),
  x('beinrueckseite-dehnung', 'Beinrückseite dehnen', 'mob', '', 1, 0, 'Beinrückseite', 'Ein Bein ausgestreckt auf der Ferse, den Oberkörper mit geradem Rücken nach vorn neigen. Seitenwechsel zur Halbzeit.', { phase: 'cooldown', side: true }),
  x('brust-dehnung', 'Brustdehnung', 'mob', '', 1, 0, 'Brust, vordere Schulter', 'Hände hinter dem Rücken verschränken, Arme nach hinten oben ziehen und die Brust öffnen.', { phase: 'cooldown' }),
  x('schulter-dehnung', 'Schulterdehnung', 'mob', '', 1, 0, 'Schultern', 'Einen Arm quer vor die Brust legen und mit dem anderen Arm heranziehen. Seitenwechsel zur Halbzeit.', { phase: 'cooldown', side: true }),
  x('rueckendrehung', 'Rückendrehung liegend', 'mob', '', 1, 0, 'unterer Rücken, Hüfte', 'In Rückenlage ein Knie über den Körper zur Gegenseite ablegen, die Schultern bleiben am Boden. Seitenwechsel zur Halbzeit.', { phase: 'cooldown', side: true }),
  x('nacken-dehnung', 'Nackendehnung', 'mob', '', 1, 0, 'Nacken', 'Kopf zur Seite neigen, die gegenüberliegende Schulter bleibt entspannt unten. Seitenwechsel zur Halbzeit.', { phase: 'cooldown', side: true }),
  x('faszien-ruecken', 'Faszienrolle Rücken', 'mob', 'faszienrolle', 1, 0, 'oberer Rücken', 'Rolle unter den oberen Rücken legen, Hüfte anheben und langsam hoch und runter rollen. Nicht auf den Lendenbereich.', { phase: 'both' }),
  x('faszien-oberschenkel', 'Faszienrolle Oberschenkel', 'mob', 'faszienrolle', 1, 0, 'Oberschenkel', 'Rolle unter den Oberschenkel, langsam von der Hüfte bis zum Knie rollen und an harten Stellen kurz verweilen.', { phase: 'both' }),
];

// Übungen, die zusätzlich zum Mobility-Pool beim Aufwärmen vorkommen dürfen
const WARMUP_EXTRA = ['hampelmann', 'kniehebelauf', 'anfersen'];
