# MyDog / MyCat – Gesprächs- und Projektkontext für zukünftige KI-Sitzungen

**Archivdatum:** 2026-10-10  
**Repository:** [`manuelpicard/manualai.org`](https://github.com/manuelpicard/manualai.org)  
**Archivpfad:** `docs/ai-context/mydog/2026-10-10-conversation.md`  
**Repository-Stand beim Export:** `12e35df` (`docs: archive pwnd conversation context`)

> Dieses Dokument ist ein bereinigter, öffentlich teilbarer Wiederaufnahme-Kontext. Es bewahrt die sichtbaren Nutzerentscheidungen, die technischen Ergebnisse und die offenen Punkte dieser Gesprächsreihe. Interne System-/Developer-Anweisungen, Tool-Protokolle, Zugangsdaten, Tokens, private Schlüssel, Passphrasen, private Sandbox-Pfade und nicht notwendige Laufzeitdaten sind bewusst ausgeschlossen.

## 1. Zweck und wichtigste Projektgrenze

MyDog ist ein mobiles Hunde-Persönlichkeits- und Rassenprofil-Projekt von manualAI. MyCat ist die entsprechende Katzen-App. `pwnd` ist ein getrenntes Projekt und darf bei MyDog-/MyCat-Arbeiten nicht verändert werden, außer der Nutzer fordert eine gemeinsame Repository-Struktur ausdrücklich an.

Die ursprüngliche MyDog-Version war eine mobile-first Vanilla-HTML/CSS/JS-PWA mit 30 Fragen, lokalen Ergebnissen, Favoriten, 18 Hunderassen, lokalen Fotos, Chat aus Datenprofilen, Teilen und Android-TWA-Vorbereitung.

**Wichtiger aktueller Strukturhinweis:** Der aktuelle `main`-Stand enthält inzwischen den neuen Einstiegspunkt `apps/mydog/index.html`. Die frühere umfangreiche PWA-Struktur unter dem historischen Pfad `apps/mydog/` ist im aktuellen `main` nicht mehr vollständig vorhanden; dort liegen aktuell nur noch einzelne Test-/Preflight-Dateien. Eine zukünftige KI muss deshalb zuerst den aktuellen `main`-Tree und offene Pull Requests prüfen, bevor sie alte Pfade oder frühere Releases weiterverwendet.

## 2. Nutzerentscheidungen und Produktvision

### MyDog

- MyDog soll mobile-first, ruhig, übersichtlich und für eine spätere Android-TWA geeignet sein.
- Die App soll 30 kurze Persönlichkeitstest-Fragen verwenden.
- Die Ergebnisse sind spielerische Orientierung, keine tiermedizinische, verhaltensbiologische oder sonstige fachliche Beratung.
- Die Nutzerin bzw. der Nutzer soll Hunde nacheinander entdecken können, Favoriten speichern und den Test später fortsetzen oder erneut machen können.
- Nach allen verfügbaren Rassen soll ein klarer Abschluss erscheinen; die Formulierung „Vielleicht doch ein Katzentyp?“ wurde als gewünschtes MyDog-Ende etabliert.
- Der Designstil soll ruhig, hochwertig und editorial wirken: Forest-/Sand-/Coral-Akzente, gute mobile Lesbarkeit, Safe-Area-Unterstützung und kein unnötiger Dark-Mode.
- Bilder sollen zum jeweils angezeigten Hund gehören, lokal bzw. zuverlässig geladen werden und beim Wechsel nicht veraltet beim falschen Hund stehen bleiben.
- Die Sterne müssen verständlich als Eignungsbewertung erklärt werden; rote bzw. alarmierende Favoritenfarben wurden mehrfach vermieden.
- Die Startseiten-Plakette soll mit der MyCat-Plakette visuell zusammenpassen. In der früheren PWA-Plakette wurde das echte MyDog-App-Icon statt einer separaten Inline-Hundegrafik als sinnvoller Angleichungspunkt identifiziert.

### MyCat und gemeinsamer Dating-Übergang

- MyCat ist die Katzen-Entsprechung zu MyDog und wurde als bereit bezeichnet.
- Am MyCat-Endscreen soll der Satz **„Oder willst du eigentlich nur liebe?“** erscheinen.
- Darunter soll der Link **„Zur Dating-App“** zur Dating-App unter `/mycat/cats&dogs/` führen.
- MyDog erhielt später einen eigenen Übergang zu `cats&dogs`: Nach allen Hunderassen zeigt der Endscreen eine Dating-CTA und kann ein aggregiertes Persönlichkeitsprofil lokal weitergeben.
- Rohantworten des MyDog-Fragebogens sollen bei diesem Übergang nicht übertragen werden.

## 3. Ursprünglicher MyDog-Funktionsumfang

Die umfangreiche historische PWA enthielt bzw. sollte enthalten:

- 30 Fragen mit fünfstufiger Likert-Auswahl und OCEAN-/Big-Five-Auswertung.
- Lokales Speichern von Antworten, Fortschritt, Ergebnis und Favoriten.
- Wiederaufnahme eines unterbrochenen Tests.
- „Test neu machen“, ohne gespeicherte Ergebnisse ungewollt zu verlieren.
- 18 gerankte Hunderassen.
- Nach jedem Vorschlag „Nächster Hund“ und Favoriten-Speicherung.
- Favoriten-Übersicht.
- Alle Rassen anzeigen, danach Abschlussbildschirm.
- Rassespezifische Profilinformationen und spielerische, unterscheidbare Gesprächsstimmen.
- Kein Live-Generative-AI-Chat: Antworten kommen lokal aus strukturierten Rasseprofilen; bei Gesundheitsfragen neutral und sicher formulieren und bei Dringlichkeit an Tierärztinnen/Tierärzte verweisen.
- Selbst gehostete, optimierte WebP-Fotos statt unzuverlässiger externer Hotlinks.
- Fotoquellen-/Lizenznachweise in einer separaten Informationsseite.
- Teilen eines Ergebnisses und Erzeugen eines anpassbaren PNG-Share-Bildes.
- PWA-Service-Worker mit App-Shell- und begrenztem Fotocaching sowie Offline-Verhalten.

## 4. Wichtige Korrekturen aus dem sichtbaren Verlauf

- Veraltete bzw. falsche Hundefotos wurden durch ein versioniertes Set lokaler WebP-Bilder ersetzt.
- Beim Hundwechsel musste verhindert werden, dass kurz das Bild des vorherigen Hundes sichtbar bleibt.
- Die Share-PNG-Erzeugung wurde unter der Produktions-CSP korrigiert.
- Die Textantworten im Rasse-Chat wurden auf konkrete Fragen verbessert; generische Antworten wie „Ich bin ein toller Hund“ bei Toilettenfragen sollten nicht mehr vorkommen.
- Die Chatstimmen sollten stärker zur jeweiligen Persönlichkeit passen.
- Der Zusatztext unter dem Katzentyp-Ende wurde entfernt bzw. die Abschlussansicht bewusst kurz gehalten; spätere gemeinsame Dating-Übergänge sind davon getrennt zu beurteilen.
- Dark Mode wurde in der historischen PWA entfernt, weil der Kontrast und die Lesbarkeit nicht ausreichend waren.
- Die Startseite sollte keine großen Hundebilder zeigen; die rassespezifischen Bilder gehören zu den Ergebnissen.
- Der Begriff „perfekter Match“ wurde vermieden, weil mehrere Vorschläge möglich sind.

## 5. Datenschutz, Impressum und PICARD

Der Nutzer stellte klar, dass MyDog über die PICARD-Lederwaren-Zentrale betrieben werden soll.

Für die historische MyDog-PWA wurde deshalb eine company-spezifische Datenschutz- und Impressumsseite erstellt. Als verifizierte offizielle Angaben wurden aus dem PICARD-Impressum verwendet:

- **PICARD Lederwaren GmbH & Co. KG**
- **Friedensstraße 22, D-63179 Obertshausen, Deutschland**
- allgemeiner Kontakt über die im offiziellen Impressum veröffentlichte PICARD-Adresse
- Datenschutzkontakt/DPO gemäß dem zum Zeitpunkt der Erstellung geprüften offiziellen PICARD-Impressum

Die offiziellen PICARD-Seiten enthielten teilweise abweichende E-Mail-Varianten. Eine zukünftige KI darf die Kontaktangaben nicht eigenmächtig ändern, sondern muss vor einer neuen rechtlichen Veröffentlichung die aktuell offizielle PICARD-Quelle bzw. die Freigabe der PICARD-Rechts-/Datenschutzstelle prüfen.

Die Datenschutzinformation sollte realistisch nur tatsächliche Verarbeitung beschreiben:

- lokale Speicherung von Antworten, Fortschritt, Ergebnis und Favoriten im Browser;
- technische Zugriffs- und Hostingdaten beim Abruf über Vercel;
- keine Nutzerkonten, kein serverseitiges Ergebnisarchiv, keine Kontakte-Uploads und keine behauptete Live-KI, wenn die konkrete App das nicht implementiert;
- optionale externe Teilen-Aktionen nur nach ausdrücklicher Nutzeraktion;
- PWA-/Service-Worker-Caching und Löschmöglichkeit durch Browser-/App-Datenlöschung;
- Betroffenenrechte nach DSGVO und Beschwerderecht bei der zuständigen Aufsicht;
- Hinweis, dass die Seite vor offizieller Veröffentlichung durch PICARD Legal/Datenschutz freigegeben werden muss.

## 6. Android-/Google-Play-Stand der historischen PWA

Für die historische PWA wurde ein Android-TWA-Release vorbereitet:

- Package: `org.manualai.mydog`
- target SDK: 36
- min SDK: 23
- signiertes AAB/APK wurde privat gebaut und unabhängig geprüft;
- private Keystores, Passphrasen und Zertifikatsmaterial gehören nicht in dieses Archiv und dürfen nicht committed oder geteilt werden;
- Digital Asset Links benötigen den Play-App-Signing-Fingerprint, nicht nur den Upload-Key-Fingerprint;
- ein echter Android-Gerätetest war im damaligen Arbeitsstand noch offen;
- Google-Play-Closed-Test, Data-Safety-Erklärung und weitere Play-Console-Angaben waren externe Release-Gates.

Ein bestandener statischer Android-Preflight ist **nicht** gleichbedeutend mit einer vollständigen Play-Veröffentlichungsfreigabe.

## 7. Aktueller GitHub-Stand am 2026-10-10

Der aktuelle `main`-Stand wurde vor diesem Export frisch von GitHub synchronisiert. Relevante Beobachtungen:

- `apps/mydog/index.html` ist der aktuell sichtbare neue MyDog-App-Einstiegspunkt.
- Dieser neue Einstiegspunkt ist eine kompakte eigenständige HTML-App mit eingebettetem CSS/JavaScript, 30 Fragen, DE/EN-Schalter, Sound-Schalter und Ergebnisliste.
- Die historische umfangreiche PWA-Dateistruktur ist im aktuellen `main` nicht vollständig unter `apps/mydog/` vorhanden. Nicht annehmen, dass frühere Pfade wie `apps/mydog/script.js`, `apps/mydog/data.js` oder die früheren 108 Fotodateien aktuell noch im `main` liegen.
- Die historische MyDog- und MyCat-Entwicklung wurde über mehrere Pull Requests geführt. Vor weiterer Arbeit PR- und Branch-Status über GitHub prüfen.
- Die vorhandene allgemeine Chronik liegt unter [`docs/ai-context/conversation-2026-10.md`](../conversation-2026-10.md).
- Dieser dedizierte MyDog/MyCat-Handoff liegt unter `docs/ai-context/mydog/`.

## 8. Arbeitsregeln für zukünftige KI-Sitzungen

1. Zuerst `git fetch --all --prune` und den aktuellen `origin/main` prüfen.
2. Die aktuelle Struktur unter `apps/` einschließlich `apps/mydog/`, `apps/mycat/` und offene Pull Requests vergleichen.
3. Niemals private Schlüssel, Passphrasen, API-Schlüssel, Tokens oder private Laufzeitpfade in das Repository schreiben.
4. `pwnd` und MyDog/MyCat als getrennte Produktbereiche behandeln.
5. Bei Änderungen am aktuellen `apps/mydog` nicht automatisch alte historische PWA-Dateien zurückkopieren.
6. Vor rechtlichen Änderungen die aktuellen PICARD-Quellen und die tatsächliche Implementierung prüfen; rechtliche Texte von PICARD Legal/Datenschutz freigeben lassen.
7. Nach Codeänderungen relevante Tests aus dem aktuellen Repository ausführen und nur tatsächlich geprüfte Ergebnisse behaupten.
8. Eine Produktionsveröffentlichung nicht mit einem lokalen Test, Preview, GitHub-Commit oder Vercel-Konfigurationsstand verwechseln.
9. Bei widersprüchlichen historischen Anforderungen den aktuellen Nutzerwunsch und den aktuellen Code höher gewichten als alte Gesprächsnotizen.

## 9. Kurz-Wiedereinstieg

Wenn eine zukünftige KI die Arbeit fortsetzen soll:

```text
Lies zuerst docs/ai-context/README.md, docs/ai-context/conversation-2026-10.md und dieses Dokument. Prüfe danach den aktuellen origin/main-Tree. Der aktuelle MyDog-Einstiegspunkt liegt unter apps/mydog/index.html; die umfangreiche frühere PWA unter mydog/ ist historisch und möglicherweise nicht mehr vollständig im main. Prüfe offene PRs, bevor du Dateien änderst. Bewahre die Trennung von MyDog, MyCat und pwnd, schreibe keine Secrets ins Repository und teste jede Änderung.
```

## Nachtrag 22.12.2026: MyDog und MyCat als Haustier-Matching

### Entscheidung des Nutzers (22.12.2026)

> „Das mit mydog, mycat sollen erstmal so Haustier Matching Apps sein, die sich dann aber auch als Dating app zusammenführen“

### Stand vor der Änderung (gelesen auf `main`, `3265a89`)

- `apps/mydog/index.html` warb mit 30 Fragen, stellte aber nur 5. Das Ergebnis war immer gleich: dieselben 3 Rassen mit festen Prozentzahlen. Die Antworten spielten keine Rolle.
- `apps/mycat/index.html` hatte 18 Profile zum Blättern, aber keinen Test.
- Die Seite `/mycat/cats&dogs/` gab es auf `main` nicht.

### Vorläufige Entscheidungen (Claude, 22.12.2026)

Sie gelten, bis der Nutzer sie ändert.

| Thema | Entscheidung | Grund |
|---|---|---|
| Lesart | „Haustier-Matching“ heißt: Mensch findet passenden Hunde- oder Katzentyp. Nicht Tier trifft Tier. | Passt zum bisherigen Produkt und zum späteren Übergang ins Dating. |
| Fragen | 30 Fragen: 14 zum Alltag, 16 zur Persönlichkeit (Big Five). | Alltag entscheidet, ob ein Tier gut lebt. |
| Rechenweg | Zwei Seiten: „passt zu dir“ und „du passt zu ihm/ihr“. | Dieselbe Idee trägt später das Dating. |
| Übernahme | Wer die Persönlichkeit aus der anderen App mitnimmt, beantwortet nur noch 14 Fragen. | Kürzer, ohne Rohantworten weiterzugeben. |
| Bilder | 36 eigene SVG-Zeichnungen statt Fotos. | Die Lizenz der früheren Hundefotos war nicht geklärt. |
| Faltohrkatze | Scottish Fold ist raus, dafür Amerikanisch Kurzhaar. | Qualzucht. |
| Abzug | Französische Bulldogge 10 %, Perser 8 %, Cavalier 5 %. | Bekannte Zuchtprobleme. Die Höhe ist geschätzt. |
| „Hypoallergen“ | Aussage gestrichen. | Keine Rasse ist frei von Allergenen. |
| Cats & Dogs | Eine gemeinsame Seite unter `/mycat/cats&dogs/`, MyDog verlinkt dorthin. Sichtbar „Im Aufbau“, `noindex`. | Früherer Wunschpfad. Nichts versprechen, was es nicht gibt. |
| Big Five im Dating | Nur für spielerische Sätze, nicht für die Auswahl von Menschen. | Frühere Nutzerentscheidung, übernommen. |

Die Sätze am Ende stammen aus früheren Entscheidungen: „Vielleicht doch ein Katzentyp?“, „Oder suchst du eigentlich nach Liebe?“ (MyDog) und „Oder willst du eigentlich nur Liebe?“ (MyCat).

### Rechenweg

- Jede Eigenschaft bekommt einen Wert von 0 (passt nicht) bis 1 (passt). Die Regeln stehen in `RULES`.
- Gesamt = Mittel aus der schwächeren Seite und dem Durchschnitt beider Seiten, danach der Abzug.
- Fehlt etwas Wichtiges deutlich (zum Beispiel Bewegung oder Zeit), verliert die Seite 20 %.
- Der Code steht zwischen `ENGINE:START` und `ENGINE:END` und greift nicht auf die Seite zu. `apps/test/pet-matching.test.mjs` führt ihn direkt aus.

### Gespeicherte Daten (nur `localStorage`)

| Schlüssel | Inhalt |
|---|---|
| `manualai_mydog_v1`, `manualai_mycat_v1` | Antworten, Ergebnis, Position, gemerkte Tiere |
| `manualai_catsdogs_v1` | Fünf Persönlichkeitswerte und je ein bester Treffer. Entsteht erst nach Klick auf „Mitnehmen und weiter“. Keine Rohantworten. |

### Quellen (geöffnet am 22.12.2026)

- Hunde (Bewegung, Fell, Lebenserwartung): Rasseseiten des Royal Kennel Club; Berger Picard: Purina UK.
- Qualzucht: TVT-Merkblatt 141 (Dezember 2023), Landestierschutzbeauftragte Berlin (17.08.2023).
- Katzen: Rasseliste der Cat Fanciers' Association, Broschüre des Deutschen Tierschutzbunds.
- Hunde- und Katzenmenschen: University of Texas, 2010, 4.565 Befragte.
- Allergene: Smithsonian, 2018.
- Die Links stehen in den Apps unter „Info“ und auf der Seite Cats & Dogs. Der Smithsonian-Artikel ist dort nicht verlinkt, weil die Aussage zu Allergenen ganz gestrichen ist. Alle übrigen Werte zu Wesen und Alltag sind eigene Einschätzungen.

### Nicht geprüft

- Ob die geschätzten Eigenschaften der 36 Tiere fachlich stimmen. Eine Tierärztin, ein Tierarzt oder ein Tierheim hat sie nicht gesehen.
- Bedienung auf echten Handys. Getestet wurde Chrome mit Handy- und Desktop-Größe.
- Bedienung mit einem Screenreader.
- Rechtstexte: Es gibt weiterhin keine eigenen Rechtstexte für MyDog und MyCat. Sie brauchen die Freigabe von PICARD Legal/Datenschutz.
- Die alten Skripte unter `apps/mydog/test/` und `apps/mycat/test/` gehören zur früheren PWA und wurden nicht angefasst.

### Nächste Schritte

1. **PICARD Legal/Datenschutz:** Rechtstexte prüfen und freigeben.
2. **Nutzer:** Entscheiden, ob die echte Dating-App gebaut wird. Sie braucht Konten, einen Server mit Datenbank, eine Altersprüfung, Melden und Blockieren sowie einen geprüften Datenschutz.
3. **Claude:** Danach das Konzept für die Dating-App schreiben. Offen ist die frühere Idee, nach Genotyp auszuwählen. Genetische Daten und Angaben zur sexuellen Orientierung sind nach [Art. 9 DSGVO](https://dejure.org/gesetze/DSGVO/9.html) besonders geschützt. Die aktuelle Version fragt beides nicht ab. Keine Rechtsberatung.

## Nachtrag 22.12.2026, Stufe 2: zu zweit suchen, vergleichen, ausprobieren

### Entscheidungen des Nutzers (22.12.2026)

- Die Dating-App ist nur über MyDog oder MyCat erreichbar („Also die Dating App soll quasi nur über mydog bzw mycat erreichbar sein“).
- Alle Apps werden Handy-Apps. Alle Apps werden laufend getestet und verbessert.

### Umsetzung (Claude, 22.12.2026, vorläufig)

- **Cats & Dogs** hat keinen Eintrag im Hub. Ohne Ergebnis aus einem der Tests zeigt die Seite nur den Weg zu MyDog und MyCat. Die Apps verlinken sie nur noch über „Mitnehmen und weiter“.
- **Zu zweit suchen:** Die zweite Person macht den Test auf demselben Handy oder über einen Link. Zeit, Erfahrung und Platz gelten für den gemeinsamen Haushalt (`household`), Wünsche zählen für jede Person einzeln (`rankTwo`). Die App zeigt auch, wo sich beide einig sind und worüber sie reden sollten.
- **Der Link** enthält die Testwerte hinter dem `#` und keine Namen. Browser senden diesen Teil nicht an den Server. Ein Prüfzeichen erkennt beschädigte Links. Von der zweiten Person speichert die App nur Testwerte, keine Antworten.
- **Vergleichen:** bis zu drei gemerkte Tiere nebeneinander.
- **Was wäre, wenn …?:** einzelne Alltagsantworten ändern und die neue Reihenfolge sofort sehen.
- **Handy:** Navigation, Antworten und wichtige Knöpfe liegen unten im Daumenbereich.
- **Zwergpudel:** Werte angepasst, weil er bei zufälligen Antworten zu oft vorne lag (vorher rund 28 %, jetzt rund 13 %).
- **Deploy:** Der Dateiname des Pakets enthält jetzt die Nummer des Versuchs. Vorher scheiterte ein erneuter Start an zwei gleichnamigen Paketen.

### Nicht geprüft

- Der Weg „Link teilen“ über das Teilen-Menü eines echten Handys. Getestet wurde das Kopieren des Links und das Öffnen in einem zweiten Browser.

### Nächste Schritte

1. **Claude:** weiter testen und verbessern.
2. **Nutzer:** klären, welche Gesellschaft Anbieter der Apps ist, siehe Rechtstexte.

## Nachtrag 22.12.2026, Stufe 3: Spannung im Test

- **Halbzeit** (Claude, vorläufig): Nach den 14 Alltagsfragen zeigt die App drei Umrisse. Das sind die echten Zwischenstände, gerechnet ohne den Persönlichkeitsteil.
- **Auftritt:** Der erste Treffer erscheint als Umriss und zeigt sich dann. Bei „Bewegung reduzieren“ entfällt das.
- **Erster Satz:** Jedes Tier begrüßt dich mit einem fest geschriebenen Satz (`HELLO`). Es gibt keine erzeugten Antworten.
- **Prüfung:** Kontrast, Tippflächen (mindestens 44 px) und Überlauf auf 320, 360, 390 und 844 px Breite geprüft. Ein zu schwacher Kontrast ist behoben. Quer gehaltene Handys zeigen die Antworten in zwei Spalten.

### Nicht geprüft

- Bildschirme mit Screenreader und echte Handys.

### Nächste Schritte

1. **Claude:** nächster Durchgang.

## Nachtrag 22.12.2026, Stufe 4: Cats & Dogs mit jemandem ausprobieren

- **Neu** (Claude, vorläufig): Auf Cats & Dogs kann man einen Link an jemanden schicken, den man kennt. Hat die andere Person einen der Tests gemacht, bekommen beide dieselben drei Fragen für ein Gespräch: zwei zu den größten Unterschieden und eine zur deutlichsten Gemeinsamkeit.
- Es gibt bewusst **keine Prozentzahl** für Menschen. Das folgt der früheren Entscheidung, dass die Big Five nicht über die Partnerwahl bestimmen.
- Der Link enthält fünf Persönlichkeitswerte und das Tier, keinen Namen. Gespeichert wird er unter `manualai_catsdogs_v1` im Feld `guest`. Allein öffnet er die Seite nicht: Ohne eigenes Ergebnis führt sie zu MyDog oder MyCat.
- **Deploy:** GitHub meldet das Paket manchmal erst kurz nach dem Hochladen. Zweimal brach die Auslieferung deshalb ab. Der Ablauf wartet jetzt, bis das Paket gelistet ist.

### Nicht geprüft

- Das Teilen-Menü auf echten Handys.

### Nächste Schritte

1. **Claude:** nächster Durchgang.
2. **Nutzer:** Anbieter für das Impressum nennen.

## Nachtrag 22.12.2026, Rechtstexte und Abschluss

- **Entscheidung Nutzer, 22.12.2026:** Anbieter von MyDog, MyCat und Cats & Dogs ist die **PICARD Leathergoods GmbH**. Impressum und Datenschutz werden damit veröffentlicht. Vorher hatte er gemeldet: PICARD hat freigegeben.
- **Warum neue Texte:** Freigegeben hatte PICARD laut Repo am 02.10.2026 die Texte für die frühere PWA (Branch `chore/mydog-preflight-picard-approved`). Dort stehen die PICARD Lederwaren GmbH & Co. KG und Vercel. Das [PICARD-Impressum](https://picard-fashion.com/pages/impressum) nennt am 22.12.2026 die PICARD Leathergoods GmbH, die den Geschäftsbetrieb seit dem 01.10.2026 führt ([FashionUnited](https://fashionunited.de/nachrichten/business/investorenlosung-gefunden-picard-bleibt-in-familienhand/2026100268786)). Die Apps liegen jetzt bei GitHub Pages.
- **Neu** (Wortlaut: Claude): `apps/mydog/legal/` und `apps/mycat/legal/`, jeweils `privacy.html` und `impressum.html`. Sie beschreiben nur, was die Apps heute tun, auch die Kopie für den Start ohne Netz und den Link in Cats & Dogs. Tests prüfen, dass jeder Speicherschlüssel dort genannt ist.
- Die Seiten sind auch ohne Netz lesbar (`mobile/apps.json`, Feld `offline`).
- **Lücke geschlossen:** Wer einen Cats-&-Dogs-Link geöffnet, aber noch keinen Test gemacht hat, kann die Werte der anderen Person jetzt ebenfalls löschen.
- Die Texte gibt es nur auf Deutsch. Eine Übersetzung bräuchte eine eigene Freigabe.
- **Entscheidung Nutzer, 22.12.2026:** Begonnenes fertig machen, dann stoppen. Die Verbesserungsrunden sind damit beendet.

### Gefunden, aber nicht mehr geändert

- Im Test fehlt ein Knopf für eine Pause. Der Stand wird zwar gespeichert, der Weg hinaus führt aber nur über „Zurück“ oder den Hub.
- Wer bei „Was wäre, wenn …?“ ein Tier öffnet, verliert die geänderten Antworten.
- Die Farbe der Statusleiste folgt dem dunklen Design nicht.

### Nicht geprüft

- Ob PICARD den neuen Wortlaut gelesen hat. Keine Rechtsberatung.
- Echte Handys und Screenreader.

### Nächste Schritte

1. **Nutzer:** PICARD die beiden veröffentlichten Seiten zeigen. Änderungswünsche setzt Claude um.
2. **Claude:** die Punkte oben, sobald der Nutzer weitermachen will.
