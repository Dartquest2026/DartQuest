# DartQuest · Entwicklungs-Roadmap

## Bestandsaufnahme und technische Analyse

Basis dca4438, lokaler Sicherungszweig backup/pre-phase1-dca4438. Der Zweig sichert den Commit. Lokale Vorarbeiten in TimeChallenge und work/quick-check bleiben separat und unangetastet.
React und Vite, 84 JSX-Komponenten-Dateien, 105 JS-Module, 54 Stylesheets und 34 versionierte Migrationen vor Phase 1. App.jsx steuert Ansichten, Profile und Ausstiegsdialoge. Home und Multiplayer verwalten weitere verschachtelte Ansichten. Deshalb dürfen Direktlinks die Ausstiegssicherung und den Zugang zu Community und Profil nicht umgehen.

| Bereich | Wiederverwenden und erweitern | Risiko und Test |
|---|---|---|
| Bedienung | CustomTraining.css, TrainingStartCountdown, BottomNav, Settings, PressFeedback | Kleine Höhe, Safe Area, PWA, Browser-Geste, Escape |
| Spiel | RivalCampaign, RivalMobile, ScoreKeypad, DartInput, visitRoute, x01Engine | Darstellung teilen, Regeln getrennt lassen. Bust, Rest 1, Checkout mit 1–3 Darts und Setwechsel prüfen |
| Speicher | customTrainingStorage, multiplayerSaves, Kampagnenentwürfe, profilbezogene Schlüssel | Kein Gerätewechsel mit lokalem Speicher allein. Abbruch, Profilwechsel, veraltete Entwürfe testen |
| Online | OnlineTraining, RoomSocial, useRoomInbox, Incoming, OnlineDuel | Räume und Duelle nutzen verschiedene IDs. Polling, Revisionskonflikte und Doppelübermittlung mit zwei Konten testen |
| Stream | obsProfileSession, hubTraining, StreamHub-Overlay und Zoom | Nur freigegebene Spieldaten, keine Chats oder Zugangscodes |
| Langfristig | Bestehende Kamera-, Kalibrierungs- und Datensatztests als Referenz für Vision | Reale Aufnahmen, Hardware und Lizenzprüfung vor Integrationsentscheidung |

## Datenbank und Reihenfolge

Bestand in Supabase geprüft. public.profiles, campaign_progress, checkout_campaign_progress, rival_campaign_stats, time_challenge_attempts und private Kampagnen-/Belohnungsdaten bleiben erhalten. training_sessions, custom_training_sessions, training_stat_resets und training_friend_sharing enthalten bestehende Historie und Freigaben. obs_owner_access und obs_profile_live bleiben getrennt von Community-Daten.

1. **In Entwicklung** · Sicherung und Analyse abgeschlossen. Gemeinsame Trainingsfarben und mobile Spielansicht, Vollbild, Navigation und Wiedereinstieg. quick_duels hat nur Teilaufnahme und Rest, deshalb serverseitig bestätigte Leg-Aufnahmen ergänzen. Alte Legs ohne Verlauf nicht rekonstruieren. Danach lokale X01- und Kampagnenspeicher je Modus vereinheitlichen.
2. **Geplant** · private.dq_rooms, dq_seats, dq_invitations, dq_presence erweitern. Öffentliche Projektion ohne PIN, Join-Anfragen, atomare Platzvergabe, Moderation. friendships, community_requests, groups und group_members weiterverwenden. Nachrichten, Lesestände, Blockaden, Meldungen und Benachrichtigungen ergänzen. Realtime nur nach Berechtigungsprüfung, nach Verbindungsverlust Server-Snapshot.
3. **Geplant** · Validierte Matchereignisse und Ergebnisaggregate pro Spieler, gewichtete Profile, Ranglisten und eindeutige aktive Suchplätze. Regeln und Rating in einer gesperrten Transaktion abgleichen, Abbruch gegen gleichzeitige Zuteilung testen.
4. **Geplant** · Zuerst lokale Regelmodule mit deterministischen Tests, danach servervalidierte Züge und getrennte geheime Zustände. Reihenfolge siehe Abschnitt 20. Rewards über eindeutige Abschlussereignisse.
5. **Geplant** · Turniere, Meldeliste, Runden, Begegnungen, Zeitvorschläge, Bestätigungen und Admin-Protokoll. UTC speichern, lokal anzeigen. Abhängig von 2 und 3. Freilose und Wiederholung der Ergebnisübernahme testen.
6. **Geplant** · Saisons, Spieltage, Challenge-Definitionen, Versuche, Gruppenranglisten und einmalige Belohnungen. Vorab Fairplay, Zeitzonen, Aufbewahrung und Moderation klären.
7. **Geplant** · Separates Vision-Projekt mit simulierten Ereignissen, dann Hardwaretests. Gerätepaarung, kurzlebige Berechtigungen und eindeutige Ereignis-IDs vor produktiver Anbindung. Manuelle Eingabe bleibt verfügbar.

Jede Phase benötigt einen Sicherungspunkt, additive Migrationen mit RLS und minimalen Rechten, Tests auf Fremdzugriff, Regression, Mobilansicht und erneute Verbindung sowie eine dokumentierte Freigabe. Keine rückwirkenden XP- oder Statistikänderungen.

## Offene Entscheidungen

Einstufungsschwellen, Mindestspiele, Suchintervalle und Handicap sind Vorschläge. Weitere Entscheidungen betreffen Zustimmung bei Online-Undo, genaue Erfassung von Doppelversuchen bei Summeneingabe, private Raum-Sichtbarkeit, Abbruchwertung, Turnierfristen, Bombenfeldregeln, Belohnungsgrenzen, Kameraauflösung und Lizenzen.

## Phase 1 · Lieferstand 1

| Status | Ergebnis |
|---|---|
| Abgeschlossen | Git-Sicherung des Ausgangscommits, Modul- und Schemaübersicht, Roadmap |
| Getestet | Online-X01 mit lokaler Perspektive links, fester Tastatur beim Zugwechsel, Leg- und First-9-Average, Rest, Darts, Legs, Sets und Checkoutweg. Fehlende Altdaten bleiben leer. |
| Getestet | SQL-Transaktion mit zwei Spielerrollen für Bust, veraltete Revision und Checkout in zwei Darts. Keine dauerhaften Testpartien. |
| Getestet | Edge-Vorschau mit Beispieldaten, X01 von 320×568 bis 1366×800, sieben Trainings und fünf Kampagnenansichten bei 390×844, Vollbild ein und aus. Lokale X01-Aufnahme nach Neuladen der Komponente wiederhergestellt. |
| Implementiert | Vier Ziele in der unteren Navigation. Community über Start, Profil über Spielerkarte, Kampagnen über Lokal. Fortsetzen zeigt lokale X01-Partie je Profil auf diesem Gerät, lokales Einzeltraining, aktives Online-Duell und zuletzt gespeicherten Raum. Der Server prüft den Raum beim Öffnen. |
| In Entwicklung | Durchgängige Gestaltung, exakter Wiedereinstieg in allen Kampagnen und lokalen Mehrspielertrainings, Tests mit physisch getrennten Geräten und iOS-PWA. |
| Geplant | Checkout-Quote erst nach Erfassung realer Doppelversuche. Serverseitige Rücknahme bestätigter Online-Aufnahmen benötigt ein abgestimmtes Verfahren. |

## Phase 1 · Tabletansicht und Auswertung

- **Getestet** · X01-Vorschau auf 320, 390, 600, 800, 1024 und 1280 Pixel Breite. Darstellung folgt dem verfügbaren Fenster. Physischer Vereinstest steht aus.
- **Getestet** · Online-Match mit mehreren Legs und zwei Spielerrollen im Datenbanktest. Verlauf ab Spielstart für neu angenommene Duelle. Keine rückwirkende Rekonstruktion fehlender Aufnahmen.
- **Implementiert** · Lokale und Online-Auswertung mit exklusiven Punktebereichen, gewichteten Averages, Darts, Rest und Checkout je Leg. First-N berücksichtigt je Leg die vollständigen Aufnahmen innerhalb der Grenze. Ein Break bedeutet, dass der Gewinner das Leg nicht begonnen hat.
- **Getestet** · Rangfolge im Trainingsraum und Einstieg in die persönlichen Diagramme. Die ausführliche Einzelbilanz im Raum stammt vom Gerät der eigenen Teilnahme. Der Vergleich gilt für die aktuelle Übung.

## Phase 1 · X01-Spielverlauf

- **Implementiert** · Start → Statistik → X01 · Spielverlauf. Abgeschlossene Partien mit Filtern, Endstand, Matchbericht und schrittweisem Verlauf je Leg. Alte Duelle ohne vollständige Daten als Teilauswertung kennzeichnen.
- **Getestet** · Zwei Datenbankrollen für Lese- und Schreibschutz, Browservorschau mit lokalem 101-Finish und Online-501. Die lokale Speicherung gilt für das angemeldete Profil. Offene Übertragungen bleiben in IndexedDB und werden nach Wiederverbindung erneut versucht.
- **Geplant** · Praxistest zwischen Vereinstablet und Handy. Lokale Ergebnisse bleiben von der Online-Einstufung getrennt.

## Phase 1 · X01-Tastatur und Stream

- **Getestet** · Direkte Schnellwerte und Eingabe des gewünschten Rests in lokalem X01, Online-Duell und Rivalenkampagne. Double Out erfordert weiterhin die Dartzahl. Tablet mit zwei Tastenblöcken ab 560 CSS-Pixeln.
- **Implementiert** · Boss-Rivale nutzt dieselbe Eingabe. Im Hub sind Spiel- und Leg-Average, 100–139, 140–179, 180, kürzestes gewonnenes Leg und höchstes Finish verfügbar. Der zusätzliche Statistikstreifen ist optional.
- **Geplant** · Praxistest im Verein und Live-OBS-Abnahme.

- Gemeinsames Nachtblau-Design und X01-Duellansicht mit korrigierbaren Aufnahmen im laufenden Leg. Online sind nur eigene Werte änderbar. Abgeschlossene Legs bleiben erhalten.

- Farbliche Kennzeichnung der vier Spieloptionen. Community, Einstellungen und Statistik bleiben auf der Startseite.

- X01 markiert mögliche Double-Out-Finishes und die passenden Halte-Tasten in dezentem Mintgrün.

- Solo-X01 nutzt die Duellansicht mit bester Aufnahme im Leg und einem dreispaltigen Verlauf.

- Ausbullen zum ersten Leg von X01-Duellen. Der Gastgeber wählt online einmal für beide. Solo und fortgesetzte Matches starten direkt.

## Arbeitspakete

Statusfolge je Eintrag: Geplant → In Entwicklung → Implementiert → Getestet → Abgeschlossen. Die Detailaufgaben beschreiben das Ziel des Updates, auch wenn bereits Teilfunktionen existieren. Abschnitt 20 enthält die Reihenfolge. Die Werte sind Vorschläge.

DartQuest – Großes Entwicklungsupdate

### 1. Allgemeine Projektanweisung

Analysiere zunächst das gesamte bestehende DartQuest-Projekt, den Quellcode, die vorhandenen Komponenten, die Datenbankstruktur, die Spielmechaniken und alle bisherigen Funktionen.

Ziel ist es, DartQuest zu einer vollständigen Dart-Plattform für Training, Einzelspieler, Multiplayer, Online-Spiele, Turniere, Ligen, Challenges und Fun-Spiele weiterzuentwickeln.

Wichtige Grundregeln:

- **Geplant** · Bestehende funktionierende Funktionen dürfen nicht verloren gehen.
- **Geplant** · Vorhandene Spielstände, Benutzerkonten, Statistiken, XP, Coins und Kampagnenfortschritte müssen erhalten bleiben.
- **Geplant** · Bestehende Komponenten und Funktionen nach Möglichkeit wiederverwenden.
- **Geplant** · Keine unnötigen parallelen Systeme entwickeln.
- **Geplant** · Die vorhandene Supabase-Datenbank sinnvoll erweitern.
- **Geplant** · Auf eine saubere, modulare und erweiterbare Architektur achten.
- **Geplant** · Alle Funktionen für Smartphone, Tablet und Desktop optimieren.
- **Geplant** · Ladezeiten und Performance berücksichtigen.
- **Geplant** · Die App soll trotz vieler Funktionen einfach und intuitiv zu bedienen bleiben.
- **Geplant** · Änderungen in sinnvollen Entwicklungsabschnitten umsetzen und jeweils testen.
- **Geplant** · Vor größeren Änderungen einen wiederherstellbaren Git-Stand sichern.
- **Geplant** · Keine produktiven Daten löschen oder unkontrolliert verändern.

### 2. Komplettes UI- und Design-Update

Die gesamte Benutzeroberfläche von DartQuest soll überarbeitet werden.

Als verbindliche Designvorlage dient das aktuell vorhandene Trainingsdesign innerhalb der App.

Übernimm daraus insbesondere:

- **Geplant** · Farben
- **Geplant** · Hintergrundfarben
- **Geplant** · Farbverläufe
- **Geplant** · Anordnung der Elemente
- **Geplant** · Buttons
- **Geplant** · Schriftarten und Schriftgrößen
- **Geplant** · Karten und Container
- **Geplant** · Abstände
- **Geplant** · Rahmen und Rundungen
- **Geplant** · Icons
- **Geplant** · Animationen
- **Geplant** · Visuelle Hierarchie

Alle Seiten sollen optisch wie aus einem Guss wirken.

Überarbeite insbesondere:

- **Geplant** · Startseite
- **Geplant** · Trainingsbereich
- **Geplant** · Spielmodus-Auswahl
- **In Entwicklung** · X01-Spielansicht
- **Geplant** · Online-Bereich
- **Geplant** · Lobbys
- **Geplant** · Chat
- **Geplant** · Freundesliste
- **Geplant** · Spielerprofile
- **Geplant** · Statistiken
- **Geplant** · Kampagnen
- **Geplant** · Einstellungen
- **Geplant** · Ranglisten
- **Geplant** · Fun-Spiele
- **Geplant** · Turniere

Das Design soll modern, hochwertig, clean und übersichtlich sein. Vermeide überladene Oberflächen, unnötige Untermenüs und zu viele gleichzeitig sichtbare Bedienelemente.

### 3. Untere Navigation überarbeiten

Die vier vorhandenen Navigationsbuttons sollen optisch und funktional überarbeitet werden.

Als neue Navigation ist vorgesehen:

- **Implementiert** · Start
- **Implementiert** · Training
- **Implementiert** · Online
- **Implementiert** · Spiel fortsetzen

Der bisherige Kampagnen-Button soll aus der unteren Navigation entfernt werden. Die Kampagnen selbst bleiben vollständig erhalten und müssen weiterhin über einen sinnvollen Bereich erreichbar sein.

Spiel fortsetzen

Wenn ein Spieler versehentlich ein laufendes Spiel verlässt, die App schließt oder die Internetverbindung verliert, muss er über diesen Button schnell wieder in sein Spiel einsteigen können.

Dabei müssen sämtliche relevanten Spieldaten erhalten bleiben:

- **Geplant** · Spielmodus
- **Geplant** · Spieler
- **Geplant** · Restpunkte
- **Geplant** · Aktueller Spieler
- **Geplant** · Geworfene Darts
- **Geplant** · Aufnahmen
- **Geplant** · Legs und Sets
- **Geplant** · Statistiken
- **Geplant** · Fortschritt
- **Geplant** · Aktuelle Spielsituation
- **Geplant** · Online-Raum

Der Button soll bei einem aktiven Spiel optisch hervorgehoben werden.

Ist kein Spiel aktiv, soll der Button deaktiviert oder entsprechend neutral dargestellt werden.

Bei Online-Spielen muss der tatsächliche aktuelle Spielstand vom Server geladen werden. Es dürfen durch eine Wiederverbindung keine Würfe doppelt gewertet werden.

### 4. Einstellungen erweitern

Ergänze einen Button für den Vollbildmodus.

Funktionen:

- **Getestet** · Vollbild aktivieren
- **Getestet** · Vollbild deaktivieren
- **Getestet** · Aktuellen Status anzeigen
- **Implementiert** · Einstellung nach Möglichkeit speichern
- **Geplant** · Kompatibilität mit Desktop, Tablet, Smartphone und PWA berücksichtigen

Falls ein Browser den Vollbildmodus technisch nicht unterstützt, soll eine sinnvolle Alternative oder ein entsprechender Hinweis angezeigt werden.

Die Einstellungen sollen ebenfalls an das neue einheitliche Design angepasst werden.

### 5. X01-Spielansicht überarbeiten

Die gesamte Darstellung der X01-Spiele muss optisch überarbeitet werden.

Besonderes Augenmerk auf:

- **Geplant** · Große und gut erkennbare Restpunkte
- **Geplant** · Übersichtliche Spieleranzeigen
- **Geplant** · Aktiven Spieler deutlich hervorheben
- **Geplant** · Letzte Aufnahme
- **Geplant** · Aktueller Average
- **Geplant** · First-9-Average
- **Geplant** · Checkout-Vorschläge
- **Geplant** · Legs
- **Geplant** · Sets
- **Geplant** · Geworfene Darts
- **Geplant** · Checkout-Quote
- **Geplant** · Übersichtliche Punkteingabe
- **Geplant** · Schnelles Korrigieren falscher Eingaben
- **Geplant** · Rückgängig-Funktion
- **Geplant** · Möglichst wenig Ablenkung während des Spiels

Die Spieldarstellung soll sich am bestehenden Trainingsdesign orientieren.

Bestehende X01-Spielregeln und Funktionen müssen vollständig erhalten bleiben.

### 6. Online-Bereich vollständig überarbeiten

Der Online-Bereich soll besonders einfach aufgebaut sein.

Beim Drücken auf „Online“ soll unmittelbar eine Übersicht aller aktuell verfügbaren Räume angezeigt werden.

Keine unnötige vorgeschaltete Menüseite und keine komplizierte Navigation.

Direkt auf dieser Seite sollen vorhanden sein:

- **Geplant** · Übersicht aller offenen Räume
- **Geplant** · Button „Raum erstellen“
- **Geplant** · Filter-Button
- **Geplant** · Möglichkeit zur automatischen Spielsuche
- **Geplant** · Anzeige der aktuell online befindlichen Spieler
- **Geplant** · Schneller Zugang zur Freundesliste

Die automatische Spielsuche soll sinnvoll und platzsparend integriert werden.

Raumübersicht

Jeder Raum soll möglichst kompakt folgende Informationen anzeigen:

- **Geplant** · Raumname
- **Geplant** · Spielmodus
- **Geplant** · Spielregeln
- **Geplant** · Anzahl der Teilnehmer
- **Geplant** · Maximale Spieleranzahl
- **Geplant** · Freie Plätze
- **Geplant** · Öffentlich oder privat
- **Geplant** · Aktueller Raumstatus
- **Geplant** · Durchschnittlicher Average der Teilnehmer

Beim Öffnen der Raumdetails sollen außerdem die einzelnen Spieler mit ihrem jeweiligen Average und ihrem Status sichtbar sein.

Öffentliche Räume

Öffentlichen Räumen soll man unmittelbar beitreten können, sofern Plätze vorhanden sind und der Spielstatus einen Beitritt erlaubt.

Private Räume

Private Räume sollen ebenfalls in der Übersicht sichtbar sein.

Der Beitritt erfolgt über eine Anfrage.

Der Raum-Admin beziehungsweise Host erhält eine Benachrichtigung und kann die Anfrage annehmen oder ablehnen.

Erst nach der Bestätigung erhält der Spieler Zugang zur Lobby.

Filter

Die Filter sollen hinter einem einzigen Filter-Button liegen, damit die Oberfläche clean bleibt.

Filtermöglichkeiten:

- **Geplant** · Spielmodus
- **Geplant** · Spielstärke beziehungsweise Average von/bis
- **Geplant** · Ähnliche eigene Spielstärke
- **Geplant** · Freie Plätze
- **Geplant** · Spieleranzahl
- **Geplant** · Öffentlich oder privat
- **Geplant** · Spielstatus
- **Geplant** · Räume von Freunden
- **Geplant** · Raumart, beispielsweise normales Spiel oder Turnier

Die Raumliste soll entsprechend der Filter aktualisiert werden.

### 7. Automatisches Matchmaking

Entwickle ein automatisches System zur Gegnersuche.

Gewünschter Ablauf:

### 1. Spieler öffnet den Online-Bereich.
### 2. Spieler wählt einen Spielmodus, beispielsweise X01.
### 3. Spieler legt die gewünschten Spielregeln fest.
### 4. Spieler drückt auf „Spiel suchen“.
### 5. Das System sucht nach einem anderen kompatiblen Spieler.
### 6. Beide Spieler werden automatisch einem gemeinsamen Raum zugeteilt.
### 7. Der bisherige Spielablauf wird fortgesetzt.

Spielstärke berücksichtigen

Die automatische Gegnersuche muss die tatsächliche Spielstärke der Spieler berücksichtigen.

Der 3-Dart-Average soll automatisch aus abgeschlossenen X01-Spielen berechnet und im Spielerprofil hinterlegt werden.

Berechnungsgrundlage:

3-Dart-Average = erzielte gewertete Punkte ÷ geworfene Darts × 3.

Berücksichtige dabei die gültigen X01-Regeln für Busts und die tatsächlich benötigten Darts beim Checkout.

Als Grundlage für das Matchmaking sollen vorzugsweise die letzten 20 geeigneten abgeschlossenen X01-Spiele verwendet werden.

Der Average über mehrere Spiele soll anhand der gesamten gewerteten Punkte und Darts berechnet werden, nicht durch einen ungewichteten Mittelwert einzelner Spiel-Averages.

Vergleiche nur geeignete und ausreichend vergleichbare Spiele. Manipulierbare Trainingsergebnisse sollen nicht ungeprüft die Online-Einstufung beeinflussen.

Dynamische Gegnersuche

Vorgeschlagene Suchbereiche:

- **Geplant** · 0–15 Sekunden: Average ±5
- **Geplant** · 15–30 Sekunden: Average ±10
- **Geplant** · 30–60 Sekunden: Average ±15
- **Geplant** · Ab 60 Sekunden: Average ±20

Diese Werte sollen konfigurierbar sein.

Neue Spieler sollen zunächst als „Nicht eingestuft“ gelten und nach beispielsweise fünf geeigneten abgeschlossenen Spielen eine erste Einstufung erhalten.

Unterschiedliche Spielregeln müssen ebenfalls beim Matchmaking berücksichtigt werden.

Es darf nicht passieren, dass ein Spieler gleichzeitig mehreren Matches zugeordnet wird.

Ermögliche außerdem das Abbrechen der Suche.

### 8. Spielerprofile und Statistiken

Erweitere die Spielerprofile um folgende Informationen:

- **Geplant** · Profilbild
- **Geplant** · Benutzername
- **Geplant** · Online-Status
- **Geplant** · Level
- **Geplant** · XP
- **Geplant** · Gesamt-Average
- **Geplant** · Aktueller Average
- **Geplant** · Average der letzten 20 Spiele
- **Geplant** · First-9-Average
- **Geplant** · Bester Average
- **Geplant** · Checkout-Quote
- **Geplant** · Höchstes Checkout
- **Geplant** · Anzahl 180er
- **Geplant** · Anzahl 140+
- **Geplant** · Anzahl 100+
- **Geplant** · Gespielte Spiele
- **Geplant** · Siege
- **Geplant** · Niederlagen
- **Geplant** · Siegquote
- **Geplant** · Spielhistorie
- **Geplant** · Turnierteilnahmen
- **Geplant** · Turniersiege
- **Geplant** · Ligaerfolge
- **Geplant** · Persönliche Rekorde
- **Geplant** · Fun-Spiel-Statistiken
- **Geplant** · Erfolge und Auszeichnungen

Optional können Spielklassen anhand des Averages eingeführt werden.

Vorschlag:

- **Geplant** · Bronze: unter 30
- **Geplant** · Silber: 30–39,99
- **Geplant** · Gold: 40–49,99
- **Geplant** · Platin: 50–59,99
- **Geplant** · Diamant: 60–74,99
- **Geplant** · Master: 75–89,99
- **Geplant** · Elite: ab 90

Die Einstufung soll automatisch aktualisiert werden.

### 9. Freundesliste überarbeiten

Die Freundesliste muss übersichtlicher werden.

Integriere einen Plus-Button zum Hinzufügen neuer Freunde.

Beim Drücken auf den Plus-Button öffnet sich die Spielersuche beziehungsweise Spielerauswahl.

Funktionen:

- **Geplant** · Spieler suchen
- **Geplant** · Freundschaftsanfragen senden
- **Geplant** · Anfragen annehmen oder ablehnen
- **Geplant** · Freunde entfernen
- **Geplant** · Online-Status sehen
- **Geplant** · Aktuellen Spielstatus sehen
- **Geplant** · Spielerprofil öffnen
- **Geplant** · Average sehen
- **Geplant** · Freunde zu Spielen einladen
- **Geplant** · Freunde zu Turnieren einladen
- **Geplant** · Private Nachrichten senden

Mögliche Statusanzeigen:

- **Geplant** · Online
- **Geplant** · Offline
- **Geplant** · Im Spiel
- **Geplant** · Sucht einen Gegner
- **Geplant** · In einer Lobby

### 10. Chat vollständig überarbeiten

Der Chat soll moderner, übersichtlicher und intuitiver gestaltet werden.

Unterstütze:

- **Geplant** · Private Nachrichten
- **Geplant** · Lobby-Chat
- **Geplant** · Turnier-Chat
- **Geplant** · Liga-Chat
- **Geplant** · Gruppen-Chat
- **Geplant** · Zeitstempel
- **Geplant** · Ungelesene Nachrichten
- **Geplant** · Benachrichtigungen
- **Geplant** · Spielerprofile direkt aus dem Chat öffnen
- **Geplant** · Einladungen verschicken
- **Geplant** · Terminvorschläge für Turniere und Ligen verschicken
- **Geplant** · Spieler blockieren und melden

Der Chat soll sich ebenfalls am aktuellen Trainingsdesign orientieren.

### 11. Benachrichtigungszentrale

Erstelle eine zentrale Übersicht für sämtliche wichtigen Benachrichtigungen.

Beispiele:

- **Geplant** · Freundschaftsanfragen
- **Geplant** · Spieleinladungen
- **Geplant** · Neue Nachrichten
- **Geplant** · Beitrittsanfragen für private Lobbys
- **Geplant** · Angenommene oder abgelehnte Anfragen
- **Geplant** · Gefundene Gegner
- **Geplant** · Turnieranmeldungen
- **Geplant** · Turnierauslosungen
- **Geplant** · Terminvorschläge
- **Geplant** · Terminbestätigungen
- **Geplant** · Bevorstehende Spiele
- **Geplant** · Liga-Spieltage
- **Geplant** · Abgeschlossene Challenges
- **Geplant** · Erreichte Erfolge

Zeige die Anzahl ungelesener Benachrichtigungen dezent an.

Prüfe zusätzlich die Möglichkeit von Push-Benachrichtigungen für unterstützte Geräte und Browser.

### 12. Turniersystem

Entwickle ein vollständiges Online-Turniersystem.

Turniere sollen über den bestehenden Online-Bereich erreichbar sein.

Beim Erstellen eines Raums soll zwischen folgenden Raumarten gewählt werden können:

- **Geplant** · Normales Spiel
- **Geplant** · Turnier
- **Geplant** · Challenge

Keine zusätzliche Hauptnavigation notwendig.

Turnier erstellen

Der Veranstalter soll folgende Einstellungen festlegen können:

- **Geplant** · Turniername
- **Geplant** · Beschreibung
- **Geplant** · Spielmodus
- **Geplant** · Spielregeln
- **Geplant** · Anzahl der Teilnehmer
- **Geplant** · Anzahl der Legs und Sets
- **Geplant** · Öffentlich oder privat
- **Geplant** · Average-Begrenzung
- **Geplant** · Anmeldeschluss
- **Geplant** · Turnierbeginn
- **Geplant** · Turnierart
- **Geplant** · Rundenfristen
- **Geplant** · Zufällige Auslosung

Vorgesehene Teilnehmerzahlen sind beispielsweise 4, 8, 16, 32 oder 64.

Berücksichtige auch Teilnehmerzahlen, die nicht exakt in einen vollständigen Turnierbaum passen, beispielsweise durch Freilose.

Anmeldung

Andere Spieler sollen das Turnier in der Online-Übersicht sehen und sich selbstständig anmelden können.

Sichtbare Informationen:

- **Geplant** · Teilnehmerliste
- **Geplant** · Spielstärken
- **Geplant** · Verfügbare Plätze
- **Geplant** · Anmeldeschluss
- **Geplant** · Startzeit
- **Geplant** · Regeln
- **Geplant** · Turnierstatus

Automatische Auslosung

Nach dem Anmeldeschluss oder dem Start durch den Veranstalter:

- **Geplant** · Teilnehmer zufällig auslosen
- **Geplant** · Begegnungen erstellen
- **Geplant** · Turnierbaum generieren
- **Geplant** · Spieler über ihre Gegner informieren
- **Geplant** · Automatische Zuordnung zur nächsten Runde

Der Turnierbaum muss übersichtlich dargestellt werden.

Beispielsweise:

- **Geplant** · Sechzehntelfinale
- **Geplant** · Achtelfinale
- **Geplant** · Viertelfinale
- **Geplant** · Halbfinale
- **Geplant** · Finale

Zwei Turnierarten

Variante A: Feste Startzeit

Alle Teilnehmer müssen zu einer bestimmten Uhrzeit online sein.

Die Begegnungen werden nacheinander entsprechend dem Turnierfortschritt gespielt.

Variante B: Flexible Spieltermine

Das Turnier läuft über mehrere Tage oder Wochen.

Jede Runde erhält eine Frist.

Die jeweiligen Gegner können innerhalb der App eigenständig einen Spieltermin vereinbaren.

Terminvereinbarung

Spieler sollen:

- **Geplant** · Einen oder mehrere Termine vorschlagen können
- **Geplant** · Termine des Gegners annehmen können
- **Geplant** · Alternative Termine vorschlagen können
- **Geplant** · Direkt miteinander kommunizieren können
- **Geplant** · Bestätigte Termine einsehen können
- **Geplant** · Erinnerungen vor dem Spiel erhalten

Zeitangaben müssen eindeutig gespeichert und in der lokalen Zeitzone des Spielers dargestellt werden.

Turnierspiel starten

Zum vereinbarten Zeitpunkt soll für die beiden Spieler automatisch ein eigener Spielraum verfügbar sein.

Beide Spieler melden sich bereit.

Anschließend wird das Spiel gestartet und über die vorhandene Spielmechanik abgewickelt.

Nach Spielende:

- **Geplant** · Ergebnis automatisch speichern
- **Geplant** · Turnierbaum aktualisieren
- **Geplant** · Gewinner zur nächsten Runde weiterleiten
- **Geplant** · Spieler benachrichtigen
- **Geplant** · Nächste Begegnung vorbereiten

Turnierverwaltung

Der Turnier-Admin benötigt Möglichkeiten zur Verwaltung bei:

- **Geplant** · Nichterscheinen eines Spielers
- **Geplant** · Spielabbruch
- **Geplant** · Technischen Problemen
- **Geplant** · Fehlerhaften Ergebnissen
- **Geplant** · Rückzug eines Spielers
- **Geplant** · Notwendigen Terminänderungen

Administrative Änderungen müssen nachvollziehbar sein.

### 13. Liga-System

Ergänze langfristig ein System für eigene Online-Ligen.

Besonders geeignet für Dartvereine und Freundesgruppen.

Funktionen:

- **Geplant** · Eigene Liga erstellen
- **Geplant** · Öffentliche oder private Liga
- **Geplant** · Spieler einladen
- **Geplant** · Teilnehmer anmelden
- **Geplant** · Automatischen Spielplan erstellen
- **Geplant** · Spieltage festlegen
- **Geplant** · Hin- und Rückrunde
- **Geplant** · Spieltermine vereinbaren
- **Geplant** · Ergebnisse automatisch übernehmen
- **Geplant** · Ligatabelle automatisch aktualisieren
- **Geplant** · Saisonstatistiken
- **Geplant** · Vergangene Saisons speichern

Mögliche Tabellenwerte:

- **Geplant** · Tabellenplatz
- **Geplant** · Spieler
- **Geplant** · Spiele
- **Geplant** · Siege
- **Geplant** · Niederlagen
- **Geplant** · Legs
- **Geplant** · Leg-Differenz
- **Geplant** · Average
- **Geplant** · Punkte

### 14. Eigene Challenges und Aufgaben

Spieler sollen eigene Aufgaben und Herausforderungen erstellen und veröffentlichen können.

Beispielsweise:

- **Geplant** · 10-mal Triple 20 treffen
- **Geplant** · 20-mal Doppel 16 treffen
- **Geplant** · Möglichst viele Punkte mit 30 Darts erzielen
- **Geplant** · 10 Checkouts absolvieren
- **Geplant** · Möglichst schnell alle Zahlen treffen
- **Geplant** · Ein vorgegebenes Trefferziel erreichen

Der Ersteller soll festlegen können:

- **Geplant** · Name
- **Geplant** · Beschreibung
- **Geplant** · Zielfelder
- **Geplant** · Benötigte Treffer
- **Geplant** · Maximale Darts
- **Geplant** · Zeitbegrenzung
- **Geplant** · Schwierigkeitsgrad
- **Geplant** · Teilnehmeranzahl
- **Geplant** · Öffentlich oder privat
- **Geplant** · Start- und Enddatum
- **Geplant** · Wertungssystem

Jede Challenge kann eine eigene Rangliste erhalten.

Zusätzlich soll es tägliche und wöchentliche Challenges mit XP und Belohnungen geben.

### 15. Weitere Online- und Community-Funktionen

Ergänze folgende Funktionen schrittweise:

Revanche

Nach einem abgeschlossenen Spiel können beide Spieler direkt eine Revanche starten, ohne erneut einen Raum erstellen zu müssen.

Zuschauermodus

Spieler können bei laufenden öffentlichen Spielen und Turnieren zuschauen.

Dabei sollen Spielstand, Restpunkte und Statistiken live angezeigt werden.

Private Spiele benötigen eine entsprechende Freigabe.

Zuschauer dürfen keine Spieleingaben vornehmen.

Ranglisten

- **Geplant** · Globale Rangliste
- **Geplant** · Monatsrangliste
- **Geplant** · Freundesrangliste
- **Geplant** · Turnierrangliste
- **Geplant** · Fun-Spiel-Ranglisten
- **Geplant** · Challenge-Ranglisten

Handicap-System

Ermögliche faire Spiele zwischen unterschiedlich starken Spielern.

Beispielsweise durch unterschiedliche Startpunkte bei X01.

Ein Anfänger könnte mit 301 Punkten beginnen, während ein stärkerer Spieler mit 501 Punkten beginnt.

Die Handicap-Berechnung soll später sinnvoll anhand der tatsächlichen Spielstärke entwickelt werden.

Private Gruppen

Ermögliche eigene Gruppen für:

- **Geplant** · Freunde
- **Geplant** · Dartvereine
- **Geplant** · Mannschaften
- **Geplant** · Trainingsgruppen

Mit Gruppen-Chat, eigenen Ranglisten, Turnieren und Ligen.

Sicherheit und Fairplay

- **Geplant** · Spieler melden
- **Geplant** · Spieler blockieren
- **Geplant** · Unangemessenes Verhalten melden
- **Geplant** · Verdächtige Ergebnisse melden
- **Geplant** · Berechtigungen kontrollieren
- **Geplant** · Manipulationen der Online-Ergebnisse erschweren
- **Geplant** · Datenschutz und sichere Datenbankzugriffe gewährleisten

### 16. Fun-Spiele erweitern

DartQuest soll einen umfangreichen Fun-Spiel-Bereich erhalten.

Die Spiele sollen, sofern sinnvoll, sowohl lokal als auch online spielbar sein.

Je nach Spielmodus sollen Einzelspieler, Computergegner, Multiplayer und Team-Modi unterstützt werden.

Alle Fun-Spiele sollen einheitlich gestaltet werden.

### 16.1 Tic Tac Toe

Ein 3 × 3 großes Spielfeld.

Die Mitte ist immer Bull.

Einfacher Schwierigkeitsgrad:

- **Geplant** · Die acht äußeren Felder bestehen aus Single-Zahlen.

Schwerer Schwierigkeitsgrad:

- **Geplant** · Die acht äußeren Felder bestehen aus Doppel- oder Triple-Feldern.

Durch das Treffen eines freien Zielfeldes wird dieses für den jeweiligen Spieler markiert.

Wer zuerst drei Felder horizontal, vertikal oder diagonal besitzt, gewinnt.

Unterstütze lokale und Online-Duelle.

### 16.2 Schiffe versenken – Battleship Darts

Jeder Spieler besitzt eine eigene virtuelle Dartscheibe.

Vor dem Spiel werden Schiffe auf der Dartscheibe versteckt.

Der Gegner darf die Positionen nicht sehen.

Vorgeschlagene Schiffsgrößen:

- **Geplant** · Schiff 1: zwei Felder
- **Geplant** · Schiff 2: drei Felder
- **Geplant** · Schiff 3: vier Felder

Schiffe werden auf benachbarten Feldern platziert.

Die Platzierung kann entweder manuell oder zufällig erfolgen.

Spielablauf:

- **Geplant** · Spieler werfen abwechselnd drei Darts.
- **Geplant** · Getroffene Felder werden überprüft.
- **Geplant** · Die App zeigt Wasser, Treffer oder versenkt an.
- **Geplant** · Bereits getroffene Felder bleiben markiert.
- **Geplant** · Der Gegner darf keine Informationen über unentdeckte Schiffe erhalten.
- **Geplant** · Wer zuerst sämtliche gegnerischen Schiffe versenkt, gewinnt.

Schwierigkeitsgrade:

Einfach:

- **Geplant** · 20 Zahlenfelder
- **Geplant** · Single, Doppel und Triple einer Zahl zählen gleich.

Mittel:

- **Geplant** · 60 unterschiedliche Zahlenfelder
- **Geplant** · Single, Doppel und Triple werden unterschieden.

Schwer:

- **Geplant** · 80 unterschiedliche Zahlenfelder
- **Geplant** · Inneres und äußeres Single werden zusätzlich unterschieden.
- **Geplant** · Diese Variante setzt eine entsprechend genaue manuelle Eingabe oder Kameraerkennung voraus.

Mögliche Spielmodi:

- **Geplant** · Gegen Computer
- **Geplant** · Lokales Duell
- **Geplant** · Online-Duell
- **Geplant** · Zufälliger Gegner
- **Geplant** · Team-Modus 2 gegen 2

Die virtuelle Dartscheibe soll den Spielstand übersichtlich visualisieren.

### 16.3 Killer

Jeder Spieler erhält eine eigene Zahl und eine bestimmte Anzahl Leben.

Durch Treffer auf die eigene Zahl kann der Spieler zum Killer werden.

Anschließend können Gegner durch Treffer auf deren Zahlen Leben verlieren.

Der letzte verbleibende Spieler gewinnt.

### 16.4 Dart Bingo

Jeder Spieler erhält eine Karte mit zufälligen Zielfeldern.

Getroffene Felder werden markiert.

Wer zuerst eine vollständige Reihe erreicht, gewinnt.

Unterschiedliche Kartengrößen und Schwierigkeitsgrade sollen möglich sein.

### 16.5 Battle Royale

Alle Spieler werfen pro Runde eine Aufnahme.

Der Spieler mit der niedrigsten Aufnahme scheidet aus.

Das Spiel läuft, bis nur noch ein Spieler übrig ist.

Für Gleichstände wird eine zusätzliche Entscheidungsaufnahme benötigt.

### 16.6 Survival

Jeder Spieler besitzt beispielsweise fünf Leben.

Die App gibt ein zufälliges Zielfeld vor.

Wird dieses nicht innerhalb von drei Darts getroffen, verliert der Spieler ein Leben.

Der letzte verbleibende Spieler gewinnt.

Ein Einzelspieler-Modus mit persönlichen Rekorden soll ebenfalls möglich sein.

### 16.7 Bombenfeld

Ein zufälliges Dartfeld wird als Bombenfeld festgelegt.

Wer das Feld trifft, verliert Punkte oder ein Leben.

Das Bombenfeld wechselt regelmäßig.

Die genauen Spielregeln sollen vor der Implementierung festgelegt werden.

### 16.8 Eroberung

Spieler können durch Treffer verschiedene Zahlenfelder erobern.

Gegner können bereits besetzte Felder zurückerobern.

Ziel ist es, möglichst viele Felder zu kontrollieren oder ein definiertes Eroberungsziel zu erreichen.

### 16.9 Speed Darts

Innerhalb einer festgelegten Zeit müssen möglichst viele vorgegebene Zielfelder getroffen werden.

Unterstütze:

- **Geplant** · Unterschiedliche Zeitlimits
- **Geplant** · Zufällige Zielfelder
- **Geplant** · Singles
- **Geplant** · Doppel
- **Geplant** · Triple
- **Geplant** · Bull
- **Geplant** · Persönliche Rekorde
- **Geplant** · Ranglisten

Gemeinsame Funktionen der Fun-Spiele

- **Geplant** · Schwierigkeitsgrade
- **Geplant** · Einzelspieler, sofern sinnvoll
- **Geplant** · Lokaler Multiplayer
- **Geplant** · Online-Multiplayer
- **Geplant** · Computergegner, sofern sinnvoll
- **Geplant** · XP
- **Geplant** · Coins
- **Geplant** · Persönliche Rekorde
- **Geplant** · Statistiken
- **Geplant** · Ranglisten
- **Geplant** · Turniere
- **Geplant** · Challenges

Die bestehende XP- und Coin-Logik soll sinnvoll weiterverwendet werden. Unbegrenztes Farmen von Belohnungen durch Manipulationen muss erschwert werden.

### 17. DartQuest Vision – Eigenes Autoscoring-System

Entwickle langfristig ein eigenes automatisches Dart-Erkennungssystem unter dem Namen „DartQuest Vision“.

Dieses System soll ähnlich wie Scolia, Target Omni oder andere kamerabasierte Autoscoring-Systeme funktionieren.

Es soll als eigenständiges, modular aufgebautes Teilprojekt entwickelt werden, damit die Erkennungssoftware unabhängig von DartQuest getestet und weiterentwickelt werden kann.

Hardware-Konzept

- **Geplant** · Drei identische USB-Kameras
- **Geplant** · Fest am Lichtring montiert
- **Geplant** · Kameras ungefähr im Abstand von 120 Grad angeordnet
- **Geplant** · Blickrichtung auf die Dartscheibe
- **Geplant** · Gleichmäßige Beleuchtung
- **Geplant** · Einstellbare Kamerahalterungen
- **Geplant** · USB-Hub, falls erforderlich
- **Geplant** · Windows-PC, Laptop oder geeigneter Mini-PC

Als mögliche Kameras kommen OV9732-USB-Kameras oder vergleichbare geeignete Kameramodule infrage.

Die endgültige Kameraauswahl, Auflösung, Brennweite, Blickwinkel und Montageposition müssen anhand realer Tests festgelegt werden.

Erkennungssoftware

Verwende vorzugsweise Python und OpenCV als Grundlage.

Prüfe, ob geeignete bestehende Open-Source-Projekte verwendet werden können, beispielsweise:

- **Geplant** · ThrowVision
- **Geplant** · LocalDarts
- **Geplant** · OpenDartboard

Prüfe vor der Übernahme den tatsächlichen Funktionsumfang, die Codequalität, die Kompatibilität und die jeweiligen Lizenzbedingungen.

Keine ungeprüfte Übernahme fremden Quellcodes.

Kamerakalibrierung

Entwickle einen Kalibrierungsassistenten.

Funktionen:

- **Geplant** · Drei Kameras erkennen
- **Geplant** · Livebilder anzeigen
- **Geplant** · Kamerapositionen zuordnen
- **Geplant** · Dartscheibe erkennen
- **Geplant** · Mittelpunkt bestimmen
- **Geplant** · Dartboard-Geometrie bestimmen
- **Geplant** · Double- und Triple-Ringe kalibrieren
- **Geplant** · Zahlenpositionen bestimmen
- **Geplant** · Perspektivische Verzerrungen korrigieren
- **Geplant** · Objektivverzerrungen berücksichtigen
- **Geplant** · Kalibrierung speichern
- **Geplant** · Neukalibrierung ermöglichen

Automatische Wurferkennung

Die Software muss:

- **Geplant** · Neue Dartpfeile erkennen
- **Geplant** · Bildveränderungen analysieren
- **Geplant** · Dartspitzen beziehungsweise Eintrittspunkte bestimmen
- **Geplant** · Kameraperspektiven miteinander vergleichen
- **Geplant** · Trefferposition berechnen
- **Geplant** · Exaktes Trefferfeld bestimmen
- **Geplant** · Bereits steckende Darts ignorieren
- **Geplant** · Mehrere dicht nebeneinander steckende Darts unterscheiden
- **Geplant** · Verdeckungen durch andere Perspektiven ausgleichen
- **Geplant** · Das Herausziehen der Darts erkennen
- **Geplant** · Aufnahmen automatisch verwalten
- **Geplant** · Unsichere Treffer kennzeichnen
- **Geplant** · Manuelle Korrekturen ermöglichen

Zu erkennende Trefferfelder:

- **Geplant** · Single 1–20
- **Geplant** · Double 1–20
- **Geplant** · Triple 1–20
- **Geplant** · Single Bull
- **Geplant** · Double Bull
- **Geplant** · Fehlwurf

Wenn technisch zuverlässig möglich, zusätzlich zwischen innerem und äußerem Single unterscheiden.

Abpraller und Fehlwürfe, die kamerabasiert nicht eindeutig erkannt werden können, müssen manuell ergänzt werden können.

Jeder erkannte Wurf soll eine eindeutige ID erhalten, damit keine doppelte Wertung entsteht.

Benutzeroberfläche für DartQuest Vision

Ergänze später in den DartQuest-Einstellungen einen eigenen Bereich.

Funktionen:

- **Geplant** · Autoscoring aktivieren/deaktivieren
- **Geplant** · Kamera 1 verbinden
- **Geplant** · Kamera 2 verbinden
- **Geplant** · Kamera 3 verbinden
- **Geplant** · Verbindungsstatus
- **Geplant** · Livebild jeder Kamera
- **Geplant** · Dartboard kalibrieren
- **Geplant** · Kameraeinstellungen
- **Geplant** · Wurferkennung testen
- **Geplant** · Letzte erkannte Treffer
- **Geplant** · Erkennungsgenauigkeit beziehungsweise Konfidenz
- **Geplant** · Treffer manuell korrigieren
- **Geplant** · Verbindung zur App herstellen
- **Geplant** · OBS-Verbindung konfigurieren

Verbindung zwischen DartQuest Vision und DartQuest

Die Erkennungssoftware soll die erkannten Würfe über eine geeignete lokale Schnittstelle beziehungsweise WebSocket-Verbindung übertragen.

Ein standardisiertes Trefferereignis soll mindestens folgende Informationen enthalten:

- **Geplant** · Eindeutige Wurf-ID
- **Geplant** · Zahlenfeld
- **Geplant** · Multiplikator
- **Geplant** · Punkte
- **Geplant** · Trefferkoordinaten
- **Geplant** · Zeitpunkt
- **Geplant** · Aufnahme
- **Geplant** · Erkennungswahrscheinlichkeit
- **Geplant** · Optional inneres oder äußeres Single

Zusätzliche Ereignisse:

- **Geplant** · Dart erkannt
- **Geplant** · Dart korrigiert
- **Geplant** · Aufnahme abgeschlossen
- **Geplant** · Darts entfernt
- **Geplant** · Fehlwurf manuell eingetragen
- **Geplant** · Kamera verbunden
- **Geplant** · Kamera getrennt
- **Geplant** · Kalibrierung erforderlich

Das System soll möglichst unabhängig vom konkreten Spielmodus funktionieren.

Unterstützt werden sollen langfristig:

- **Geplant** · X01
- **Geplant** · Training
- **Geplant** · Kampagnen
- **Geplant** · Fun-Spiele
- **Geplant** · Tic Tac Toe
- **Geplant** · Schiffe versenken
- **Geplant** · Online-Spiele
- **Geplant** · Turniere
- **Geplant** · Ligen
- **Geplant** · Challenges

Die manuelle Punkteingabe muss jederzeit als Alternative verfügbar bleiben.

Verbindung per QR-Code

Ermögliche langfristig eine einfache Verbindung zwischen DartQuest und einem lokalen Vision-System per QR-Code oder Verbindungscode.

Gewünschter Ablauf:

### 1. DartQuest Vision starten.
### 2. Verbindungscode oder QR-Code anzeigen.
### 3. DartQuest öffnen.
### 4. In den Einstellungen „Autoscoring verbinden“ auswählen.
### 5. QR-Code scannen.
### 6. Verbindung herstellen.
### 7. Automatische Wurferkennung nutzen.

Die Verbindung muss abgesichert sein, damit fremde Geräte nicht ungefragt Würfe einspeisen können.

### 18. Livestream- und OBS-Integration

DartQuest Vision soll später auch mit dem bestehenden DartQuest-Stream-Controller zusammenarbeiten.

Mögliche Funktionen:

- **Geplant** · Automatische Übertragung der Spielstände
- **Geplant** · Restpunkte
- **Geplant** · Average
- **Geplant** · Letzte Aufnahme
- **Geplant** · Aktiver Spieler
- **Geplant** · Legs und Sets
- **Geplant** · Checkout-Vorschläge
- **Geplant** · Trainingsfortschritt
- **Geplant** · Aktuelles Zielfeld

Ermögliche geeignete Browser-Quellen für OBS.

Automatische Kameraregie

DartQuest soll dem Stream-Controller mitteilen können, welches Zielfeld gerade anvisiert werden soll.

Beispiel:

- **Geplant** · Single 20
- **Geplant** · Triple 18
- **Geplant** · Double 16

OBS soll automatisch auf das entsprechende Dartfeld zoomen.

Sobald DartQuest Vision einen neuen Wurf erkennt:

- **Geplant** · Treffer auswerten
- **Geplant** · Kameraposition kurz beibehalten, beispielsweise zwei Sekunden
- **Geplant** · Danach das nächste erforderliche Zielfeld anvisieren

Die Kameraregie soll außerdem manuell über eine separate Controller-Oberfläche gesteuert werden können.

Langfristig soll auch eine Live-Kamera-Funktion für Online-Spiele geprüft werden, damit Spieler den Gegner oder dessen Dartboard sehen können.

### 19. Datenbank und technische Architektur

Prüfe zunächst die vorhandene Supabase-Struktur.

Erweitere die bestehenden Tabellen, sofern sinnvoll, statt unnötige Duplikate zu erstellen.

Benötigte Funktionsbereiche können beispielsweise sein:

- **Geplant** · Benutzerprofile
- **Geplant** · Spielerstatistiken
- **Geplant** · Freundschaften
- **Geplant** · Freundschaftsanfragen
- **Geplant** · Online-Status
- **Geplant** · Räume
- **Geplant** · Raumteilnehmer
- **Geplant** · Beitrittsanfragen
- **Geplant** · Matchmaking-Warteschlange
- **Geplant** · Spiele
- **Geplant** · Spielereignisse
- **Geplant** · Nachrichten
- **Geplant** · Benachrichtigungen
- **Geplant** · Turniere
- **Geplant** · Turnierteilnehmer
- **Geplant** · Turnierbegegnungen
- **Geplant** · Terminvorschläge
- **Geplant** · Ligen
- **Geplant** · Ligateilnehmer
- **Geplant** · Spieltage
- **Geplant** · Challenges
- **Geplant** · Challenge-Ergebnisse
- **Geplant** · Fun-Spiel-Ergebnisse
- **Geplant** · Ranglisten
- **Geplant** · Gruppen
- **Geplant** · Meldungen

Nutze Supabase Realtime dort, wo Live-Aktualisierungen notwendig sind.

Achte besonders auf:

- **Geplant** · Row Level Security
- **Geplant** · Sichere Zugriffsrechte
- **Geplant** · Rollen und Berechtigungen
- **Geplant** · Serverseitige Validierung
- **Geplant** · Atomare Raum- und Matchmaking-Zuordnung
- **Geplant** · Konsistente Spielstände
- **Geplant** · Wiederverbindung
- **Geplant** · Vermeidung doppelter Ereignisse
- **Geplant** · Automatische Aktualisierung von Statistiken
- **Geplant** · Sichere Datenbankmigrationen
- **Geplant** · Schutz privater Nachrichten
- **Geplant** · Schutz privater Räume
- **Geplant** · Schutz vor manipulierten Ergebnissen

Versteckte Informationen bei Fun-Spielen, beispielsweise gegnerische Schiffe, dürfen nicht ungeschützt an den Client des Gegners übertragen werden.

Verwende keine geheimen Supabase-Service-Schlüssel innerhalb der öffentlich zugänglichen Client-Anwendung.

### 20. Empfohlene Umsetzungsreihenfolge

Phase 1 – Grundlagen

- **Geplant** · Bestehendes Projekt analysieren
- **Geplant** · Architektur und Datenbank prüfen
- **Geplant** · Gemeinsame Designkomponenten definieren
- **Geplant** · Gesamtes Design vereinheitlichen
- **Geplant** · Navigation überarbeiten
- **Geplant** · Vollbildmodus
- **Geplant** · X01-Darstellung
- **Geplant** · Spielstände und Wiederverbindung

Phase 2 – Online-System

- **Geplant** · Neue Online-Raumübersicht
- **Geplant** · Räume erstellen
- **Geplant** · Filter
- **Geplant** · Öffentliche und private Lobbys
- **Geplant** · Beitrittsanfragen
- **Geplant** · Freunde
- **Geplant** · Online-Status
- **Geplant** · Chat
- **Geplant** · Benachrichtigungszentrale

Phase 3 – Spielerprofile und Matchmaking

- **Geplant** · Spielerstatistiken
- **Geplant** · Average-Berechnung
- **Geplant** · Spielstärke
- **Geplant** · Automatische Gegnersuche
- **Geplant** · Ranglisten
- **Geplant** · Revanche

Phase 4 – Fun-Spiele

Priorisiert:

### 1. Tic Tac Toe
### 2. Schiffe versenken
### 3. Dart Bingo
### 4. Killer
### 5. Survival
### 6. Battle Royale
### 7. Bombenfeld
### 8. Eroberung
### 9. Speed Darts

Phase 5 – Turniere

- **Geplant** · Turnier erstellen
- **Geplant** · Anmeldungen
- **Geplant** · Auslosung
- **Geplant** · Turnierbaum
- **Geplant** · Terminvereinbarung
- **Geplant** · Automatische Spielräume
- **Geplant** · Ergebnisübernahme

Phase 6 – Community

- **Geplant** · Liga-System
- **Geplant** · Eigene Challenges
- **Geplant** · Tägliche Challenges
- **Geplant** · Gruppen
- **Geplant** · Zuschauermodus
- **Geplant** · Handicap-System
- **Geplant** · Erweiterte Ranglisten

Phase 7 – DartQuest Vision

Als separates Entwicklungsprojekt:

### 1. Hardware-Konzept
### 2. Drei Kameras verbinden
### 3. Kalibrierung
### 4. Einzelne Dartpfeile erkennen
### 5. Trefferkoordinaten bestimmen
### 6. Trefferfelder berechnen
### 7. Mehrere Darts unterscheiden
### 8. Darts entfernen erkennen
### 9. Fehlerkorrektur
### 10. Erkennungsqualität systematisch testen
### 11. DartQuest-Anbindung
### 12. OBS-Anbindung

Diese Phase kann unabhängig von der Weiterentwicklung der eigentlichen App beginnen.

### 21. Vorgehensweise ab jetzt

Beginne nicht damit, sämtliche Funktionen unkontrolliert gleichzeitig zu implementieren.

Erstelle zuerst auf Grundlage des bestehenden Projekts:

- **Geplant** · Eine Bestandsaufnahme
- **Geplant** · Eine technische Analyse
- **Geplant** · Eine vollständige Aufgabenliste
- **Geplant** · Eine Übersicht benötigter Datenbankänderungen
- **Geplant** · Einen konkreten Implementierungsplan
- **Geplant** · Eine Übersicht wiederverwendbarer Komponenten
- **Geplant** · Eine Liste möglicher technischer Probleme und Abhängigkeiten

Lege eine zentrale Entwicklungs-Roadmap im Projekt an, beispielsweise als ROADMAP.md.

Dort sollen sämtliche oben genannten Funktionen dauerhaft dokumentiert werden.

Kennzeichne jede Aufgabe mit ihrem Status:

- **Geplant** · Geplant
- **Geplant** · In Entwicklung
- **Geplant** · Implementiert
- **Geplant** · Getestet
- **Geplant** · Abgeschlossen

Aktualisiere diese Roadmap während der Entwicklung.

Die vorgeschlagenen Detailwerte und Spielregeln sind zunächst Entwicklungsgrundlagen. Falls sie noch nicht vollständig definiert sind, dokumentiere offene Entscheidungen und setze sie nicht ungeprüft als endgültige Regeln fest.

Teste jede implementierte Funktion auf Fehler, bestehende Funktionalität, mobile Darstellung und gegebenenfalls das Zusammenspiel mehrerer Benutzer.

Beginne anschließend strukturiert mit Phase 1.

Das wichtigste Ziel ist eine hochwertige, moderne, leistungsfähige und trotzdem einfach bedienbare DartQuest-Plattform.
