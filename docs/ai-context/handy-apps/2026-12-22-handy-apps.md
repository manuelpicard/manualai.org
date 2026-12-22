# Handy-Apps: Weg, Stand, Store-Regeln

Stand: 22.12.2026. Technik im Einzelnen: [`mobile/README.md`](../../../mobile/README.md).

## Entscheidungen des Nutzers (22.12.2026)

- „Also es sollen alles hamdyapps werden“
- „Also die Dating App soll quasi nur über mydog bzw mycat erreichbar sein.“
- „ok mach alles was gestartet wurde fertig, stoppe dann aber“: Die Android-Pakete werden noch fertig, danach beginnt keine neue Stufe ohne Auftrag.
- „das mit dem legal zeugs kann warten. erstmal entwickeln“: Rechtliche Punkte in diesem Dokument sind geparkt. Sie werden erst vor einer Store-Einreichung wieder wichtig.

## Gewählter Weg (Claude, vorläufig)

| Stufe | Was | Stand |
|---|---|---|
| 1 | Installierbar aus dem Browser, mit eigenem Symbol und Offline-Betrieb | live seit PR 87 |
| 2 | Google Play: Die App öffnet die Seite im Vollbild (Trusted Web Activity, also Chrome ohne Adressleiste) | Pakete werden gebaut, nicht eingereicht |
| 3 | App Store: eigene Hülle mit eingebauten Dateien | nicht begonnen |

Warum so: Eine Codebasis für alles. Neue Versionen sind sofort in jeder installierten App, ohne Store-Update. Für Stufe 1 braucht es kein Konto und kein Geld.

## Vorläufige Entscheidungen (Claude, 22.12.2026)

| Thema | Entscheidung | Grund |
|---|---|---|
| Cats & Dogs | Keine elfte App. Die Seite wird unter `/mycat/cats&dogs/` und `/mydog/cats&dogs/` ausgeliefert. | Vorgabe des Nutzers. Jede App bleibt in ihrem Bereich. |
| Hub | Kein eigenes Manifest. | Eine App über der ganzen Adresse würde die Installation der zehn Apps stören ([web.dev](https://web.dev/articles/building-multiple-pwas-on-the-same-domain)). |
| Eine Adresse | Alle zehn bleiben unter app.manualai.org. | web.dev empfiehlt getrennte Adressen. Gemeinsame Sprache, Ton und Spielstände von MyDog und MyCat brauchen aber dieselbe. |
| Paketname Fish Royale | `org.manualai.fishduel` | Paketnamen sind nach der Veröffentlichung endgültig, der App-Name nicht. |
| Android ab | Version 8 (API 26), Ziel Android 16 (API 36) | Vorgabe von Google Play für neue Apps seit 31.08.2026. |
| Anbieter in den Stores | PICARD Leathergoods GmbH, also Firmenkonten | So steht es im Impressum von MyDog und MyCat. Firmenkonten sind von der Pflicht zum Test mit 12 Personen nicht betroffen, sie gilt nur für neue Privatkonten. |
| Ausrichtung | Nicht festgelegt | Einige Spiele sind noch im Umbau. |

## Was die Stores verlangen (offizielle Quellen, abgerufen am 22.12.2026)

**Google Play**
- Konto: einmalig 25 US-Dollar ([Quelle](https://support.google.com/googleplay/android-developer/answer/6112435?hl=en)).
- Neue Privatkonten brauchen je App einen geschlossenen Test mit mindestens 12 Personen über 14 Tage am Stück ([Quelle](https://support.google.com/googleplay/android-developer/answer/14151465?hl=en)). Ob ein Test für mehrere Apps zählt, steht dort nicht.
- Firmenkonten brauchen eine D-U-N-S-Nummer. Sie ist kostenlos und kann bis zu 30 Tage dauern. Name, Adresse, E-Mail und Telefon der Firma sind öffentlich. Bei Privatkonten sind Name, Land und E-Mail öffentlich, mit Einnahmen auch die Adresse ([Quelle](https://support.google.com/googleplay/android-developer/answer/13628312)).
- Neue Konten müssen angeben, ob sie gewerblich handeln ([Quelle](https://support.google.com/googleplay/android-developer/answer/17594752?hl=en)).
- Jede App braucht einen Link zur Datenschutzerklärung ([Richtlinie, gültig seit 09.12.2026](https://support.google.com/googleplay/android-developer/answer/17190352?hl=en)).
- Ab 2027 lassen sich Apps nicht überprüfter Entwickler auf den meisten Android-Handys weltweit nur noch mit Zusatzschritten installieren ([Quelle](https://support.google.com/android-developer-console/answer/16561738?hl=en)). APK-Dateien selbst zu verteilen ist deshalb kein guter Dauerweg.

**App Store**
- 99 US-Dollar pro Jahr. Firmen brauchen eine D-U-N-S-Nummer, bei Privatpersonen steht der bürgerliche Name als Anbieter ([Quelle](https://developer.apple.com/help/account/membership/program-enrollment/)).
- Eine verpackte Website reicht nicht (Regel 4.2), Nachahmungen auch nicht (4.1). Dating-Apps nimmt Apple nur, wenn sie deutlich anders oder besser sind (4.3b) ([Quelle](https://developer.apple.com/app-store/review/guidelines/)).

**Dating in MyDog und MyCat**
- Google verlangt für Dating-Apps, dass Minderjährige gesperrt werden. Ist Dating nur eine Nebenfunktion, genügt ein wirksamer Altersschutz für diesen Teil. Eine einfache Altersabfrage kann zu wenig sein ([Quelle](https://support.google.com/googleplay/android-developer/answer/16838200)).
- Apple fragt „Dating and Relationships“ bei der Altersfreigabe ab ([Quelle](https://developer.apple.com/help/app-store-connect/reference/app-information/age-ratings-values-and-definitions/)).
- Einschätzung: MyDog und MyCat zuerst ohne echte Dating-Funktion einreichen. Mit echten Profilen steigt sonst die Altersfreigabe der ganzen App.

## Risiken

- **Fish Royale:** Der Name liegt nah an „Clash Royale“ von Supercell, der Aufbau auch. Vor einer Store-Veröffentlichung rechtlich prüfen oder umbenennen. Keine Rechtsberatung.
- **Seitentitel der Spiele:** Einige nennen die Vorlage, etwa „Legion TD“ oder „Hero Line Wars“. Diese Namen gehören nicht in Store-Texte. In `mobile/apps.json` stehen sie nicht.
- **MyDog, MyCat:** beschreibende Namen in einem vollen Markt. Eine Markenrecherche fehlt für alle zehn Namen.
- **iPhone:** Installierte Apps teilen dort nach meinem Wissen ihren Speicher nicht mit Safari und nicht untereinander. Ergebnisse aus MyDog kommen dann nicht in der installierten MyCat-App an.
- **Gemeinsame Adresse:** Wer die Browserdaten von app.manualai.org löscht, löscht die Spielstände aller zehn Apps.

## So geht es bei Google Play weiter

1. Konto anlegen und App im Play Console anlegen.
2. Schlüssel zum Hochladen erzeugen, nur in den GitHub-Secrets ablegen und in `android.yml` als `ANDROID_KEYSTORE_FILE`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS` und `ANDROID_KEY_PASSWORD` übergeben.
3. Den Fingerabdruck der Play-App-Signatur in `/.well-known/assetlinks.json` eintragen, für jede App ein Eintrag. Ohne ihn zeigt Chrome eine Adressleiste. Die Datei gibt es noch nicht, weil Google den Fingerabdruck erst mit dem Konto vergibt.
4. Store-Texte, Bilder, Altersfreigabe und Datensicherheit ausfüllen, dann den geschlossenen Test starten.

## Geprüft (22.12.2026)

- Alle zehn Apps im Testbrowser (Chromium, 360 Pixel breit): installierbar, Start ohne Netz, keine Seitenfehler.
- MyDog und Rift Vanguard als Android-Paket im Emulator (Android 16). Dort fiel ein Absturz beim Start auf, der alle zehn Pakete betraf: Im Manifest fehlte `ManageDataLauncherActivity`. Seit der Korrektur öffnen beide im Vollbild ohne Adressleiste. Die Prüfung der Zugehörigkeit (`assetlinks.json`) ist im Emulator abgeschaltet.

## Nicht geprüft

- Installation und Offline-Start auf echten Handys, Safari auf dem iPhone.
- Die acht übrigen Android-Pakete im Emulator. Sie entstehen aus demselben Projekt, nur Name, Symbol, Farben und Adresse sind anders.
- Markenlage aller zehn Namen.
- Ob die Datenschutztexte von MyDog und MyCat (PR 84) auch für eine Store-App reichen. Die acht Spiele haben noch keine Datenschutzerklärung, Google Play verlangt sie für jede App.

## Nächste Schritte

1. **Nutzer:** Wenn die Apps in den Play Store sollen: Okay für das Google-Konto (einmalig 25 US-Dollar) geben und es anlegen. Bis dahin ist nichts zu tun.
2. **Nutzer:** Anbieter ändern, falls es nicht die Firma aus dem Impressum sein soll.
3. **Claude:** Danach Schlüssel, assetlinks.json, Datenschutzerklärung für die acht Spiele, Store-Texte und geschlossenen Test vorbereiten.
4. **Claude:** Hülle für den App Store erst bauen, wenn Google Play läuft.
