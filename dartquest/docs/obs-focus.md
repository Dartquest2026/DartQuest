# OBS-Kamerafokus im Fokuswechsel

1. Öffne die lokale DartQuest-OBS-Vorschau auf dem Rechner, auf dem OBS läuft.
2. Aktiviere in OBS unter **Werkzeuge → WebSocket-Servereinstellungen** den WebSocket-Server. Der Standardport ist 4455. Verwende das dort eingestellte Passwort.
3. Kalibriere den Boardzoom in DartQuest. Alternativ kannst du in OBS eigene Szenen mit den folgenden Namen verwenden.

| DartQuest-Ziel | OBS-Szene |
| --- | --- |
| Triple 20 (`T20`) | `DartQuest-20` |
| Bullseye (`DB`) und Single Bull (`SB`) | `DartQuest-Bull` |
| Doppel 16 (`D16`) | `DartQuest-D16` |
| Weitere Felder | `DartQuest-` gefolgt vom Zielkürzel, etwa `DartQuest-T19` |

Das Kamerabild für die Erkennung muss das ganze Board mit der 20 oben zeigen, während OBS die vergrößerten Ausschnitte einblendet.

Lass das Board zunächst leer und warte auf **Wurferkennung bereit**. Ein neu erkannter, im Board steckender Pfeil löst einen weichen Schwenk zum nächsten Ziel aus. Sobald die Kamera nach dem dritten Pfeil wieder ein leeres Board sieht, fährt der Ausschnitt zu Ziel 1 zurück. Speichere die Treffer am Handy, damit DartQuest die nächste Zielfolge lädt. Unter **Bildausschnitt** hält **Ganzes Board** die Scheibe im Bild. **Ganzer Zielsektor** zeigt das dreieckige Segment am ausgewählten Ziel.

## Testfolge T20 → Bullseye → D16

Melde dich in der lokalen Vorschau mit dem für OBS freigeschalteten Profil an und öffne **Einstellungen → Streaming → Mit OBS verbinden**. Wähle bei verbundenem OBS **Kameratest T20 → Bullseye → D16**. Der Test nutzt den kalibrierten Boardzoom oder die drei Szenen aus der Tabelle. Er speichert keine Testergebnisse. Nach dem dritten erkannten Pfeil erscheint **Aufnahme erkannt**. Zieh die Pfeile heraus und wähle **Kamera ausschalten**, um den Test zu beenden.

Die Erkennung braucht einen sichtbaren, im Board bleibenden Pfeil. Abpraller und Würfe außerhalb des sichtbaren Wertungsbereichs können ausbleiben. Beim Schließen der OBS-Einstellungen endet die Verbindung. OBS behält die zuletzt gewählte Szene.

Mit **Mikrofonhilfe einschalten** kann DartQuest am OBS-Rechner kurze Aufpralltöne erkennen. Erlaube den Mikrofonzugriff und wähle bei Bedarf einen Eingang, der das Board gut hört. **Aufprall gehört · prüfe das Board** bedeutet, dass DartQuest mehrere ruhige Bilder nach dem Wurf mit dem letzten bestätigten Boardbild vergleicht. Der Fokus schaltet weiter, wenn sich dabei eine neue pfeilförmige Veränderung bestätigt. Das Tonsignal bleibt im Browser und wird nicht gespeichert.

## Test vom Handy im selben WLAN starten

1. Starte im App-Ordner auf dem OBS-Rechner `npm run preview:obs`. Öffne dort `http://127.0.0.1:4173`. Falls Windows nach Netzwerkzugriff fragt, genügt das private Netzwerk.
2. Melde dich mit dem freigeschalteten Profil an. Wähle unter **Einstellungen → Streaming** den Punkt **Mit OBS verbinden** und verbinde den WebSocket. Das Fenster zeigt den separaten WLAN-Link für die Fernbedienung an. Lass das Fenster für den Test offen.
3. Öffne den WLAN-Link auf dem Handy oder Tablet. Die Fernbedienung zeigt den Status und startet oder beendet die Testfolge. Der Browser am Rechner muss sichtbar bleiben. Erlaub dort beim ersten Start den Kamerazugriff, falls DartQuest die Kamera direkt öffnet.
4. Warte auf **Wurferkennung bereit**. Wirf dann nacheinander auf T20, Bullseye und D16.

Die Kopplung läuft lokal im WLAN. Ein Handy-Link gilt, solange DartQuest auf dem Rechner die Kopplung aktiv hält. Nach Ablauf der Kopplung erzeugt DartQuest beim erneuten Aktivieren einen neuen Link. Die öffentliche App benötigt die lokale Vorschau für diesen Handy-Test.

## Ein laufendes Fokuswechsel-Training übertragen

1. Öffne am OBS-Rechner die lokale Vorschau und melde dich mit dem freigeschalteten Profil an. Gehe zu **Einstellungen → Streaming → Mit OBS verbinden**, verbinde OBS und lass das Fenster offen. Falls noch kein **Boardzoom** angezeigt wird, wähle unter **OBS-Kamera für Boardzoom wählen** die Kamera mit dem gesamten Dartboard. Klicke **OBS-Boardzoom kalibrieren** bei leerem Board mit der 20 oben.
2. Öffne deine installierte DartQuest-App am Handy und melde dich mit demselben Profil an. Wähle **Einstellungen → Streaming → Mit OBS verbinden → QR-Code scannen**. Erlaube der App den Kamerazugriff und richte sie auf den QR-Code am OBS-Rechner. Der grüne Punkt am Handy zeigt **Mit OBS-Rechner verbunden** und am Rechner **Handy verbunden**. Bei einer Unterbrechung wechselt die Anzeige zurück zum Wartestatus.
3. Starte Fokuswechsel auf dem Handy und erlaube der lokalen Vorschau am OBS-Rechner beim ersten Mal den Kamerazugriff. Das Fenster am Rechner zeigt das empfangene Ziel und schaltet die passende OBS-Szene. Wenn gewünscht, zeigt die WLAN-Fernbedienung auf dem Tablet dieselbe Zielanzeige.
4. Warte vor dem Wurf auf **Wurferkennung bereit**. Nach der Aufnahme trägst du das Ergebnis am Handy ein. Neue Zielfolgen, Pause und Ende werden automatisch an den Rechner übertragen.

Für die Profilverbindung wird kein Handy-Link benötigt. DartQuest gleicht Trainings-ID, aktuelle Zielkürzel, Aufnahmennummer und Pausenstatus über das angemeldete Profil ab. Die Boardkamera und das OBS-Passwort bleiben am OBS-Rechner. Nach der Kalibrierung berechnet DartQuest die Ausschnitte in der eigenen Szene **DartQuest Kamerazoom** aus dem Bild der gewählten OBS-Kamera. Kalibriere erneut, wenn sich die Kamera oder das Board bewegt.
