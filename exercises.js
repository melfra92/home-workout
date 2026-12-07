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
  { id: 'stuhl', name: 'Stuhl / Bank' },
  { id: 'faszienrolle', name: 'Faszienrolle' },
];

const FOCUS = [
  { id: 'ganzkoerper', name: 'Ganzkörper' },
  { id: 'oberkoerper', name: 'Oberkörper' },
  { id: 'push', name: 'Push' },
  { id: 'pull', name: 'Pull' },
  { id: 'unterkoerper', name: 'Unterkörper' },
  { id: 'core', name: 'Core' },
  { id: 'cardio', name: 'Cardio / HIIT' },
  { id: 'pilates', name: 'Pilates' },
  { id: 'mobility', name: 'Mobility / Dehnen' },
];

const _F = { ok: 'oberkoerper', push: 'push', pull: 'pull', uk: 'unterkoerper', core: 'core', cardio: 'cardio', pil: 'pilates', mob: 'mobility' };
/* x(id, name, Schwerpunkte, Geräte, Stufe 1-3, Wiederholungen bei 40 s, Muskeln, Beschreibung, Optionen)
   Optionen: side (einseitig), phase, g (Bewegungsfamilie), kb (1|2 Kettlebells nötig),
             load ('l'|'m'|'h': leichtes/mittleres/schweres Gewicht), ord (Reihenfolge Pilates),
             geprueft (true = von dir inhaltlich geprüft, false = ungeprüft) */
function x(id, name, foci, equip, level, reps, muscles, desc, o = {}) {
  return Object.assign({
    id, name,
    focus: foci.split(' ').map(f => _F[f]),
    equip: equip ? equip.split(' ') : [],
    level, reps,
    muscles: muscles.split(', '),
    desc, phase: 'main', side: false, g: id, kb: 1, load: 'm', geprueft: false,
  }, o);
}

const EXERCISES = [
  // ---------- Oberkörper ----------
  x('liegestuetze', 'Liegestütze', 'ok core push', '', 2, 12, 'Brust, Trizeps, Schultern', 'Hände etwas breiter als schulterbreit, Körper bildet eine gerade Linie. Brust kontrolliert zum Boden senken und kraftvoll wieder hochdrücken.', { g: 'pushup' }),
  x('knie-liegestuetze', 'Knie-Liegestütze', 'ok push', '', 1, 10, 'Brust, Trizeps', 'Wie Liegestütze, aber die Knie bleiben am Boden. Rücken und Hüfte bleiben dabei gerade.', { g: 'pushup' }),
  x('diamant-liegestuetze', 'Diamant-Liegestütze', 'ok push', '', 3, 8, 'Trizeps, Brust', 'Hände unter der Brust, Daumen und Zeigefinger bilden eine Raute. Ellbogen eng am Körper beugen und wieder strecken.', { g: 'pushup' }),
  x('pike-liegestuetze', 'Pike-Liegestütze', 'ok push', '', 2, 10, 'Schultern, Trizeps', 'Hüfte nach oben schieben (umgekehrtes V), Kopf zwischen den Armen Richtung Boden senken und wieder hochdrücken.'),
  x('dips-stuhl', 'Dips am Stuhl', 'ok push', 'stuhl', 2, 12, 'Trizeps, Schultern', 'Hände am Rand eines stabilen Stuhls hinter dem Körper. Ellbogen beugen, bis die Oberarme waagerecht sind, dann hochdrücken.'),
  x('superman', 'Superman', 'ok core pull', '', 1, 12, 'unterer Rücken, Schultern', 'In Bauchlage Arme und Beine gleichzeitig vom Boden heben, kurz halten und kontrolliert absenken.'),
  x('schulterklopfen', 'Schulterklopfen im Stütz', 'ok core push', '', 1, 0, 'Schultern, Core', 'Im hohen Stütz abwechselnd mit einer Hand die gegenüberliegende Schulter berühren. Die Hüfte bleibt ruhig.'),
  x('kb-schulterdruecken', 'Kettlebell-Schulterdrücken', 'ok push', 'kettlebell', 2, 10, 'Schultern, Trizeps', 'Kettlebell auf Schulterhöhe, Rumpf fest. Gewicht gerade über den Kopf drücken und kontrolliert zurückführen. Seitenwechsel zur Halbzeit.', { side: true, load: 'l' }),
  x('kb-rudern', 'Kettlebell-Rudern einarmig', 'ok pull', 'kettlebell', 2, 12, 'Rücken, Bizeps', 'Vorgebeugt mit geradem Rücken, eine Hand stützt sich am Oberschenkel oder Stuhl. Kettlebell zur Hüfte ziehen. Seitenwechsel zur Halbzeit.', { side: true, load: 'm' }),
  x('kb-halo', 'Kettlebell-Halo', 'ok core push', 'kettlebell', 1, 10, 'Schultern, Core', 'Kettlebell kopfüber vor der Brust halten und in engem Kreis um den Kopf führen. Rumpf angespannt, Richtung zur Halbzeit wechseln.', { load: 'l' }),
  x('tb-rudern', 'Theraband-Rudern', 'ok pull', 'theraband', 1, 15, 'Rücken, Bizeps', 'Im Sitzen, Band um die Füße. Mit geradem Rücken die Griffe zum Bauch ziehen und die Schulterblätter zusammenführen.'),
  x('tb-face-pull', 'Theraband Face Pulls', 'ok pull', 'theraband', 1, 15, 'hintere Schulter, oberer Rücken', 'Band auf Brusthöhe an Tür oder Stange befestigen. Griffe zum Gesicht ziehen, Ellbogen hoch und außen.'),
  x('tb-bizepscurl', 'Theraband-Bizepscurls', 'ok pull', 'theraband', 1, 15, 'Bizeps', 'Auf das Band stellen, Ellbogen am Körper, Griffe zur Schulter curlen und langsam zurück.'),
  x('tb-brustpresse', 'Theraband-Brustpresse', 'ok push', 'theraband', 2, 15, 'Brust, Trizeps', 'Band hinter dem Rücken um die Schulterblätter, Hände nach vorn drücken und gegen den Zug kontrolliert zurückführen.'),
  x('tb-pull-apart', 'Theraband Pull-Aparts', 'ok pull', 'theraband', 1, 15, 'hintere Schulter, oberer Rücken', 'Band mit gestreckten Armen vor der Brust halten und auseinanderziehen, bis die Arme seitlich auf Brusthöhe sind.'),

  // ---------- Unterkörper ----------
  x('kniebeugen', 'Kniebeugen', 'uk push', '', 1, 15, 'Oberschenkel, Gesäß', 'Füße schulterbreit, Hüfte nach hinten unten schieben, Brust aufrecht, Knie folgen den Zehen. Kraftvoll hochdrücken.', { g: 'squat' }),
  x('sumo-kniebeugen', 'Sumo-Kniebeugen', 'uk push', '', 1, 15, 'Innenseite Oberschenkel, Gesäß', 'Sehr breiter Stand, Fußspitzen nach außen. Tief beugen, Knie in Richtung der Zehen, Oberkörper aufrecht.', { g: 'squat' }),
  x('ausfallschritte', 'Ausfallschritte', 'uk push', '', 1, 12, 'Oberschenkel, Gesäß', 'Großer Schritt nach vorn, hinteres Knie zum Boden senken, vorderes Knie bleibt über dem Fuß. Abstoßen und Beine wechseln.', { g: 'lunge' }),
  x('seitl-ausfallschritte', 'Seitliche Ausfallschritte', 'uk push', '', 1, 12, 'Oberschenkel, Gesäß, Adduktoren', 'Großer Schritt zur Seite, Hüfte nach hinten, das Standbein beugt sich, das andere bleibt gestreckt. Zurückdrücken und Seite wechseln.', { g: 'lunge' }),
  x('bulgarische-kniebeuge', 'Bulgarische Kniebeuge', 'uk push', 'stuhl', 2, 10, 'Oberschenkel, Gesäß', 'Hinterer Fuß liegt auf dem Stuhl, das vordere Bein macht die Kniebeuge. Seitenwechsel zur Halbzeit.', { side: true, g: 'lunge' }),
  x('wandsitz', 'Wandsitz', 'uk push', '', 1, 0, 'Oberschenkel', 'Rücken an der Wand, Knie im 90-Grad-Winkel. Position halten.'),
  x('glute-bridge', 'Glute Bridge', 'uk core pull', '', 1, 15, 'Gesäß, Beinrückseite', 'In Rückenlage Füße aufstellen und die Hüfte heben, bis der Körper eine Linie bildet. Oben das Gesäß anspannen.', { g: 'bridge' }),
  x('einbeinige-bruecke', 'Einbeinige Glute Bridge', 'uk core pull', '', 2, 10, 'Gesäß, Beinrückseite', 'Wie Glute Bridge, aber ein Bein bleibt gestreckt in der Luft. Seitenwechsel zur Halbzeit.', { side: true, g: 'bridge' }),
  x('wadenheben', 'Wadenheben', 'uk push', '', 1, 20, 'Waden', 'Aufrecht stehen, auf die Zehenspitzen heben, oben kurz halten und langsam absenken. Zum Festhalten an der Wand abstützen.'),
  x('step-ups', 'Step-ups', 'uk push', 'stuhl', 1, 12, 'Oberschenkel, Gesäß', 'Mit einem Fuß auf einen stabilen Stuhl oder eine Bank steigen, aufrichten, kontrolliert absteigen. Seitenwechsel zur Halbzeit.', { side: true }),
  x('sprung-kniebeugen', 'Sprung-Kniebeugen', 'uk cardio push', '', 2, 12, 'Oberschenkel, Gesäß', 'Tief in die Kniebeuge gehen und explosiv nach oben springen. Weich landen und direkt in die nächste Wiederholung.', { g: 'squat' }),
  x('kb-goblet', 'Goblet Squat', 'uk push', 'kettlebell', 1, 12, 'Oberschenkel, Gesäß, Core', 'Kettlebell vor der Brust halten, tiefe Kniebeuge, Ellbogen drücken innen gegen die Knie.', { g: 'squat', load: 'm' }),
  x('kb-swing', 'Kettlebell-Swing', 'uk cardio pull', 'kettlebell', 2, 15, 'Gesäß, Beinrückseite, Rücken', 'Hüfte explosiv nach vorn strecken und die Kettlebell bis Brusthöhe schwingen. Die Kraft kommt aus der Hüfte, nicht aus den Armen.', { load: 'h' }),
  x('kb-kreuzheben', 'Kettlebell-Kreuzheben', 'uk pull', 'kettlebell', 1, 12, 'Beinrückseite, Gesäß, Rücken', 'Kettlebell zwischen den Füßen, Hüfte nach hinten schieben und mit geradem Rücken wieder aufrichten.', { g: 'hinge', load: 'h' }),
  x('tb-seitschritte', 'Theraband-Seitschritte', 'uk pull', 'theraband', 1, 0, 'Gesäß, Hüftabduktoren', 'Band um die Oberschenkel oder Knöchel, leicht in die Knie, kleine Schritte zur Seite und die Spannung halten.'),
  x('tb-kniebeugen', 'Kniebeugen mit Band', 'uk push', 'theraband', 1, 15, 'Oberschenkel, Gesäß', 'Band über den Knien. Beim Beugen die Knie aktiv nach außen gegen das Band drücken.', { g: 'squat' }),
  x('tb-clamshell', 'Clamshell mit Band', 'uk pull', 'theraband', 1, 15, 'Gesäß, Hüfte', 'Seitlage, Band um die Oberschenkel, Knie angewinkelt. Oberes Knie öffnen, ohne dass das Becken kippt. Seitenwechsel zur Halbzeit.', { side: true }),

  // ---------- Core ----------
  x('plank', 'Unterarmstütz (Plank)', 'core push', '', 1, 0, 'Core, Schultern', 'Unterarme unter den Schultern, Körper bildet eine gerade Linie. Bauch und Gesäß anspannen, nicht ins Hohlkreuz fallen.', { g: 'plank' }),
  x('seitstuetz', 'Seitstütz', 'core push', '', 2, 0, 'seitlicher Core', 'Auf einem Unterarm seitlich stützen, Hüfte oben halten, Körper bildet eine Linie. Seitenwechsel zur Halbzeit.', { side: true, g: 'plank' }),
  x('dead-bug', 'Dead Bug', 'core pull', '', 1, 12, 'Core', 'In Rückenlage Arme und Beine nach oben. Gegenüberliegenden Arm und Bein langsam strecken, der untere Rücken bleibt am Boden.'),
  x('bird-dog', 'Bird Dog', 'core pull', '', 1, 10, 'Core, unterer Rücken', 'Im Vierfüßlerstand gegenüberliegenden Arm und Bein strecken, kurz halten, dann wechseln.'),
  x('crunches', 'Crunches', 'core pull', '', 1, 15, 'gerade Bauchmuskeln', 'Rückenlage, Füße aufgestellt. Schultern vom Boden lösen, Bauch anspannen, ohne am Nacken zu ziehen.', { g: 'crunch' }),
  x('bicycle-crunches', 'Bicycle Crunches', 'core pull', '', 2, 20, 'Bauch, schräge Bauchmuskeln', 'Rückenlage, abwechselnd Ellbogen zum gegenüberliegenden Knie führen, das andere Bein streckt sich.', { g: 'crunch' }),
  x('beinheben', 'Beinheben liegend', 'core pull', '', 2, 12, 'untere Bauchmuskeln', 'In Rückenlage gestreckte Beine bis zur Senkrechten heben und kontrolliert absenken, ohne ins Hohlkreuz zu gehen.'),
  x('russian-twist', 'Russian Twist', 'core pull', '', 2, 20, 'schräge Bauchmuskeln', 'Im Sitz leicht zurücklehnen, Füße angehoben oder am Boden. Oberkörper abwechselnd nach links und rechts drehen.', { g: 'twist' }),
  x('kb-russian-twist', 'Russian Twist mit Kettlebell', 'core pull', 'kettlebell', 2, 16, 'schräge Bauchmuskeln', 'Wie Russian Twist, die Kettlebell vor der Brust halten und von Seite zu Seite führen.', { g: 'twist', load: 'l' }),
  x('hollow-hold', 'Hollow Hold', 'core pull', '', 3, 0, 'Core', 'In Rückenlage Schultern und gestreckte Beine leicht anheben, unterer Rücken bleibt am Boden, der Körper bildet eine Bananenform.'),
  x('pallof-press', 'Pallof Press', 'core push', 'theraband', 2, 10, 'Core, schräge Bauchmuskeln', 'Band seitlich fixiert, mit beiden Händen vor der Brust halten und gerade nach vorn drücken. Der Rumpf hält gegen die Drehung. Seitenwechsel zur Halbzeit.', { side: true }),
  x('mountain-climbers', 'Mountain Climbers', 'core cardio push', '', 1, 0, 'Core, Schultern, Beine', 'Im hohen Stütz abwechselnd die Knie schnell Richtung Brust ziehen. Hüfte bleibt tief, Rücken gerade.', { g: 'climber' }),

  // ---------- Cardio ----------
  x('hampelmann', 'Hampelmann', 'cardio push', '', 1, 0, 'Ganzkörper', 'Aus dem Stand mit gegrätschten Beinen springen und gleichzeitig die Arme über dem Kopf zusammenführen.'),
  x('kniehebelauf', 'Kniehebelauf', 'cardio pull', '', 1, 0, 'Beine, Core', 'Auf der Stelle laufen und die Knie dabei hoch bis zur Hüfthöhe ziehen. Arme laufen aktiv mit.'),
  x('anfersen', 'Anfersen', 'cardio pull', '', 1, 0, 'Beinrückseite', 'Auf der Stelle laufen und die Fersen abwechselnd zum Gesäß schnellen lassen.'),
  x('skater', 'Skater-Sprünge', 'cardio uk push', '', 2, 0, 'Beine, Gesäß', 'Seitlich von Bein zu Bein springen, das hintere Bein schwingt hinter dem Standbein vorbei. Weich landen.'),
  x('burpees', 'Burpees', 'cardio push', '', 3, 10, 'Ganzkörper', 'Aus dem Stand in den Stütz springen, Liegestütz (optional), zurück in die Hocke und explosiv nach oben springen.'),
  x('schattenboxen', 'Schattenboxen', 'cardio ok push', '', 1, 0, 'Schultern, Arme, Core', 'Leicht federnd stehen und schnelle Schläge abwechselnd mit beiden Armen in die Luft schlagen.'),
  x('plank-jacks', 'Plank Jacks', 'cardio core push', '', 2, 0, 'Core, Schultern, Beine', 'Im Unterarm- oder hohen Stütz die Füße wie beim Hampelmann auseinander und wieder zusammen springen.', { g: 'climber' }),
  x('baerenkriechen', 'Bärenkriechen', 'cardio ok core push', '', 2, 0, 'Schultern, Core, Beine', 'Auf Händen und Füßen mit knapp angehobenen Knien vor und zurück krabbeln. Rücken bleibt flach.'),
  x('sprung-ausfallschritte', 'Sprung-Ausfallschritte', 'cardio uk push', '', 3, 12, 'Oberschenkel, Gesäß', 'Aus dem Ausfallschritt explosiv hochspringen, in der Luft die Beine wechseln und weich landen.', { g: 'lunge' }),

  // ---------- Ergänzungen: Kettlebell und Körpergewicht ----------
  x('kb-curl', 'Kettlebell-Curl', 'ok pull', 'kettlebell', 1, 12, 'Bizeps', 'Kettlebell am Henkel halten, Ellbogen am Körper, zur Schulter curlen und langsam absenken. Seitenwechsel zur Halbzeit.', { side: true, load: 'l' }),
  x('kb-trizeps', 'Kettlebell-Trizepsdrücken über Kopf', 'ok push', 'kettlebell', 1, 12, 'Trizeps', 'Kettlebell mit beiden Händen am Henkel über dem Kopf halten, Ellbogen zeigen nach vorn. Hinter den Kopf absenken und wieder strecken.', { load: 'l' }),
  x('kb-bodenpresse', 'Kettlebell-Bodenpresse', 'ok push', 'kettlebell', 2, 10, 'Brust, Trizeps', 'In Rückenlage die Kettlebell einarmig über der Brust nach oben drücken, der Oberarm berührt unten kurz den Boden. Seitenwechsel zur Halbzeit.', { side: true, load: 'm' }),
  x('kb-high-pull', 'Kettlebell High Pull', 'ok pull', 'kettlebell', 2, 12, 'Schultern, oberer Rücken, Gesäß', 'Aus einem Hüftschwung die Kettlebell mit hohem Ellbogen bis zur Brust ziehen. Die Kraft kommt zuerst aus der Hüfte. Seitenwechsel zur Halbzeit.', { side: true, load: 'm' }),
  x('kb-ausfallschritte', 'Ausfallschritte mit Kettlebell', 'uk push', 'kettlebell', 2, 10, 'Oberschenkel, Gesäß', 'Kettlebell wie beim Goblet Squat vor der Brust halten, großer Schritt nach vorn, hinteres Knie zum Boden, Beine wechseln.', { g: 'lunge', load: 'm' }),
  x('kb-sumo-kreuzheben', 'Sumo-Kreuzheben mit Kettlebell', 'uk pull', 'kettlebell', 1, 12, 'Gesäß, Innenseite Oberschenkel, Rücken', 'Breiter Stand, Kettlebell mit beiden Händen zwischen den Füßen. Mit geradem Rücken aus Beinen und Hüfte aufrichten.', { g: 'hinge', load: 'h' }),
  x('kb-front-squat-doppel', 'Front Squat mit zwei Kettlebells', 'uk push', 'kettlebell', 3, 10, 'Oberschenkel, Gesäß, Core', 'Zwei Kettlebells in der Rack-Position an den Schultern, Ellbogen nah am Körper. Tief beugen, Rumpf aufrecht, kraftvoll hochdrücken.', { kb: 2, g: 'squat', load: 'm' }),
  x('kb-press-doppel', 'Schulterdrücken mit zwei Kettlebells', 'ok push', 'kettlebell', 3, 8, 'Schultern, Trizeps, Core', 'Beide Kettlebells in der Rack-Position, Rumpf fest. Beide gleichzeitig über den Kopf drücken und kontrolliert zurückführen.', { kb: 2, g: 'kb-press', load: 'm' }),
  x('kb-rudern-doppel', 'Vorgebeugtes Rudern mit zwei Kettlebells', 'ok pull', 'kettlebell', 2, 12, 'Rücken, Bizeps', 'Mit geradem Rücken vorgebeugt, in jeder Hand eine Kettlebell. Beide abwechselnd oder gleichzeitig zur Hüfte ziehen.', { kb: 2, g: 'kb-row', load: 'm' }),
  x('reverse-snow-angel', 'Schneeengel in Bauchlage', 'ok pull', '', 1, 12, 'oberer Rücken, hintere Schulter', 'In Bauchlage Arme und Brust leicht anheben und die gestreckten Arme in einem Bogen von der Hüfte bis über den Kopf führen und zurück.'),
  x('ytw', 'Y-T-W-Heben', 'ok pull', '', 1, 8, 'oberer Rücken, hintere Schulter', 'In Bauchlage die Arme nacheinander in Y-, T- und W-Form anheben und kurz halten. Stirn bleibt nahe am Boden.'),
  x('handtuch-zug', 'Handtuch-Zug (isometrisch)', 'ok pull', '', 1, 0, 'oberer Rücken, hintere Schulter', 'Ein Handtuch auf Brusthöhe mit gestreckten Armen halten und mit aller Kraft auseinanderziehen. Schulterblätter zusammen, Spannung halten.'),
  x('seilspringen-imitat', 'Seilspringen ohne Seil', 'cardio push', '', 1, 0, 'Waden, Ausdauer', 'Mit kleinen, lockeren Sprüngen hüpfen und die Handgelenke kreisen lassen, als würdest du ein Seil schwingen.'),

  // ---------- Pilates (klassische Matten-Übungen, Reihenfolge nach Joseph Pilates / fitbook-Übersicht) ----------
  // Alle Beschreibungen sind eigene Kurzfassungen. Bei Nacken-, Rücken- oder Schulterbeschwerden Übungen mit Hinweis auslassen.
  x('pil-hundred', 'The Hundred', 'pil', 'matte', 2, 0, 'Core, Atmung', 'In Rückenlage Kopf, Schultern und die gestreckten Beine anheben (höher = leichter). Arme pumpen kurz über dem Boden, dabei fünf Zähler ein- und fünf Zähler ausatmen.', { ord: 1 }),
  x('pil-roll-up', 'The Roll-up', 'pil', 'matte', 2, 8, 'Bauch, Rücken', 'Aus der Rückenlage mit Armen über dem Kopf Wirbel für Wirbel aufrollen, über die Beine nach vorn strecken und genauso kontrolliert zurückrollen.', { ord: 2 }),
  x('pil-roll-over', 'Roll-over', 'pil', 'matte', 3, 6, 'Bauch, Rücken, Beinrückseite', 'Aus der Rückenlage die gestreckten Beine über den Kopf führen und Wirbel für Wirbel wieder abrollen. Nur auf dem oberen Rücken, nie auf dem Nacken. Bei Nackenproblemen auslassen.', { ord: 3 }),
  x('pil-single-leg-circles', 'Single Leg Circles', 'pil', 'matte', 1, 8, 'Hüfte, Core', 'Ein Bein zur Decke strecken und mit dem ganzen Bein kleine Kreise zeichnen. Becken und Rumpf bleiben ruhig. Richtung und Seite zur Halbzeit wechseln.', { ord: 4, side: true }),
  x('pil-rolling-like-a-ball', 'Rolling Like a Ball', 'pil', 'matte', 2, 8, 'Core, Balance', 'Im runden Sitz die Schienbeine umfassen, Füße vom Boden lösen und auf dem Steißbein balancieren. Rund vor und zurück rollen, ohne den Kopf abzulegen.', { ord: 5 }),
  x('pil-single-leg-stretch', 'Single Leg Stretch', 'pil', 'matte', 1, 16, 'Bauch, Hüftbeuger', 'Oberkörper angehoben, ein Knie zur Brust ziehen, das andere Bein lang strecken. Beine im Wechsel, Bauch bleibt fest.', { ord: 6 }),
  x('pil-double-leg-stretch', 'Double Leg Stretch', 'pil', 'matte', 2, 10, 'Bauch, Core', 'Oberkörper angehoben, Knie zur Brust. Arme und Beine gleichzeitig lang strecken und in einem großen Bogen wieder einsammeln.', { ord: 7 }),
  x('pil-spine-stretch-forward', 'Spine Stretch Forward', 'pil', 'matte', 1, 8, 'Rücken, Beinrückseite', 'Im aufrechten Sitz mit hüftbreit gegrätschten Beinen rund nach vorn über die Beine abrollen und die Wirbelsäule wieder Wirbel für Wirbel aufrichten.', { ord: 8 }),
  x('pil-open-leg-rocker', 'Open Leg Rocker', 'pil', 'matte', 3, 8, 'Core, Balance, Beinrückseite', 'Im Sitz die Beine zu einem V strecken und an den Knöcheln halten. Auf dem Steißbein balancieren und kontrolliert vor und zurück rollen.', { ord: 9 }),
  x('pil-corkscrew', 'Corkscrew', 'pil', 'matte', 3, 6, 'schräge Bauchmuskeln, Hüfte', 'In Rückenlage die gestreckten, geschlossenen Beine senkrecht heben und in einem kleinen Kreis führen. Die Schultern bleiben am Boden. Kreisrichtung zur Halbzeit wechseln.', { ord: 10 }),
  x('pil-saw', 'Saw', 'pil', 'matte', 2, 8, 'schräge Bauchmuskeln, Beinrückseite', 'Im Grätschsitz die Arme seitlich ausstrecken, den Oberkörper eindrehen und mit einer Hand am gegenüberliegenden Fuß vorbei „sägen“. Zur Mitte aufrichten und wechseln.', { ord: 11 }),
  x('pil-swan', 'Swan', 'pil', 'matte', 2, 6, 'Rückenstrecker, Schultern', 'In Bauchlage die Hände unter die Schultern, den Brustkorb lang und kontrolliert aufrichten, ohne ins Hohlkreuz zu fallen. Danach wieder abrollen.', { ord: 12 }),
  x('pil-single-leg-kick', 'Single Leg Kicks', 'pil', 'matte', 2, 12, 'Beinrückseite, Rücken', 'In Sphinx-Haltung auf den Unterarmen die Fersen abwechselnd mit zwei kurzen Impulsen zum Gesäß federn lassen. Oberkörper bleibt aufgerichtet.', { ord: 13 }),
  x('pil-double-leg-kick', 'Double Leg Kicks', 'pil', 'matte', 2, 8, 'Rücken, Beinrückseite, Gesäß', 'In Bauchlage die Hände auf dem unteren Rücken verschränken, beide Fersen dreimal zum Gesäß federn, dann Beine und Oberkörper lang heben und die Arme nach hinten strecken.', { ord: 14 }),
  x('pil-neck-pull', 'Neck Pull', 'pil', 'matte', 3, 6, 'Bauch, Rücken', 'Wie das Roll-up, aber mit Händen locker hinter dem Kopf. Nicht am Nacken ziehen, der Bauch führt die Bewegung. Bei Nackenproblemen auslassen.', { ord: 15 }),
  x('pil-high-scissors', 'High Scissors', 'pil', 'matte', 2, 12, 'Beinrückseite, Bauch', 'In Rückenlage Oberkörper leicht angehoben, beide Beine gestreckt nach oben. Abwechselnd ein Bein zum Körper ziehen und dabei zweimal nachfedern.', { ord: 16 }),
  x('pil-high-bicycle', 'High Bicycle', 'pil', 'matte', 3, 8, 'Bauch, Hüftbeuger, Koordination', 'Mit den Händen an der Hüfte abgestützt die Beine nach oben strecken und in großen Pedalbewegungen kreisen lassen. Auf dem oberen Rücken bleiben, nicht auf dem Nacken. Bei Nackenproblemen auslassen.', { ord: 17 }),
  x('pil-shoulder-bridge', 'The Shoulder Bridge', 'pil', 'matte', 2, 8, 'Gesäß, Beinrückseite, Rücken', 'Hüfte wirbelweise zur Brücke heben, ein Bein zur Decke strecken und kontrolliert senken, ohne das Becken zu verkippen. Seitenwechsel zur Halbzeit.', { ord: 18, side: true }),
  x('pil-spine-twist', 'Spine Twist', 'pil', 'matte', 1, 8, 'Rumpfrotation, Core', 'Im aufrechten Sitz mit gestreckten Beinen die Arme seitlich halten, sich groß machen und den Oberkörper aus der Mitte heraus nach links und rechts drehen.', { ord: 19 }),
  x('pil-jack-knife', 'Jack Knife', 'pil', 'matte', 3, 5, 'Bauch, Rücken, Core', 'Aus der Rückenlage die gestreckten Beine senkrecht anheben, Hüfte kontrolliert nach oben schieben und die Füße zur Decke strecken. Wirbel für Wirbel wieder abrollen. Nicht auf dem Nacken. Bei Nackenproblemen auslassen.', { ord: 20 }),
  x('pil-side-kick-series', 'Side Kick Series', 'pil', 'matte', 2, 10, 'Gesäß, Hüfte, seitlicher Core', 'In Seitenlage das obere Bein hüfthoch halten und kontrolliert vor- und zurückschwingen, dann heben, senken und kreisen. Rumpf stabil. Seitenwechsel zur Halbzeit.', { ord: 21, side: true }),
  x('pil-teaser', 'Teaser', 'pil', 'matte', 3, 6, 'Bauch, Balance', 'Aus der Rückenlage Oberkörper und gestreckte Beine gleichzeitig zu einem V anheben, die Balance halten und kontrolliert wieder zurückrollen.', { ord: 22 }),
  x('pil-hip-twist', 'Hip Twist', 'pil', 'matte', 3, 6, 'schräge Bauchmuskeln, Schultern', 'Hinter dem Körper abgestützt die geschlossenen, gestreckten Beine anheben und kontrolliert in einem Bogen zu beiden Seiten schwingen, Oberkörper möglichst ruhig.', { ord: 23 }),
  x('pil-swimming', 'Swimming', 'pil', 'matte', 1, 0, 'Rücken, Gesäß', 'In Bauchlage Arme und Beine leicht anheben und gegengleich auf und ab flattern, ruhig atmen. Blick bleibt nach unten.', { ord: 24 }),
  x('pil-leg-pull-front', 'Leg Pull Front', 'pil', 'matte', 2, 6, 'Schultern, Core, Beine', 'Im hohen Stütz ein Bein lang vom Boden heben, kurz halten und absetzen, Hüfte bleibt ruhig und der Körper eine Linie. Seitenwechsel zur Halbzeit.', { ord: 25, side: true }),
  x('pil-leg-pull-back', 'Leg Pull Back', 'pil', 'matte', 2, 6, 'Gesäß, Beinrückseite, Schultern', 'Im Rückwärtsstütz mit den Händen hinter dem Körper die Hüfte heben, ein Bein zur Decke strecken und wieder senken. Seitenwechsel zur Halbzeit.', { ord: 26, side: true }),
  x('pil-side-kick-kneeling', 'Side Kick Kneeling', 'pil', 'matte', 2, 10, 'Gesäß, Hüfte, seitlicher Core', 'Im Kniestand mit einer Hand am Boden das freie Bein seitlich strecken und kontrolliert vor- und zurückführen. Rumpf bleibt stabil. Seitenwechsel zur Halbzeit.', { ord: 27, side: true }),
  x('pil-side-bend', 'Side Bend', 'pil', 'matte', 2, 6, 'seitlicher Core, Schultern', 'Aus dem Seitstütz auf einer Hand die Hüfte kontrolliert senken und wieder heben. Seitenwechsel zur Halbzeit.', { ord: 28, side: true }),
  x('pil-boomerang', 'Boomerang', 'pil', 'matte', 3, 5, 'Core, Koordination', 'Fortgeschritten: kombiniert Rollen über die Schultern, Beinwechsel und eine Vorbeuge im Sitz in einem fließenden Ablauf. Nur ausführen, wenn Roll-over und Teaser sicher klappen.', { ord: 29 }),
  x('pil-seal', 'Seal', 'pil', 'matte', 2, 8, 'Core, Rücken', 'Im runden Sitz die Füße mit den Händen innen umfassen, balancieren, nach hinten rollen, die Fersen dreimal zusammenklatschen und wieder zurück ins Gleichgewicht rollen.', { ord: 30 }),
  x('pil-crab', 'Crab', 'pil', 'matte', 3, 6, 'Core, Wirbelsäulenbeweglichkeit', 'Im Sitz die Beine kreuzen und mit den Händen die Füße fassen. Nach hinten rollen, die Beine übereinander wechseln und wieder aufrollen.', { ord: 31 }),
  x('pil-rocking', 'The Rocking', 'pil', 'matte', 3, 6, 'Rücken, Brust, Hüftbeuger', 'In Bauchlage mit den Händen die Knöchel greifen, Brust und Beine anheben und wie ein Schaukelstuhl sanft vor und zurück wippen.', { ord: 32 }),
  x('pil-control-balance', 'The Control Balance', 'pil', 'matte', 3, 6, 'Core, Balance, Beinrückseite', 'Aus dem Schulterstand abwechselnd ein Bein lang nach vorn über den Kopf senken, das andere bleibt senkrecht. Nur auf dem oberen Rücken und mit viel Körperkontrolle. Bei Nackenproblemen auslassen.', { ord: 33 }),
  x('pil-push-up', 'Push-up (Pilates)', 'pil', 'matte', 2, 6, 'Brust, Trizeps, Core', 'Aus dem Stand Wirbel für Wirbel nach vorn abrollen, in den Stütz laufen, drei Liegestütze mit eng geführten Ellbogen und wieder zurück in den Stand rollen.', { ord: 34 }),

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
