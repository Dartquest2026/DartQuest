# OBS-Kamerafokus im Fokuswechsel

1. Öffne DartQuest auf dem Rechner, auf dem OBS läuft. Für die lokale Entwicklung starte DartQuest im App-Ordner mit `pnpm dev` und öffne die ausgegebene localhost-Adresse.
2. Aktiviere in OBS unter **Werkzeuge → WebSocket-Servereinstellungen** den WebSocket-Server. Der Standardport ist 4455. Verwende das dort eingestellte Passwort.
3. Lege für die gewünschten Ziele OBS-Szenen mit einem passenden Ausschnitt deiner Boardkamera an. DartQuest schaltet die Programmszene um. Ergänze deshalb in den Szenen auch die Quellen, die während des Zooms sichtbar bleiben sollen.

| DartQuest-Ziel | OBS-Szene |
| --- | --- |
| Triple 20 (`T20`) | `DartQuest-20` |
| Bullseye (`DB`) und Single Bull (`SB`) | `DartQuest-Bull` |
| Doppel 16 (`D16`) | `DartQuest-D16` |
| Weitere Felder | `DartQuest-` gefolgt vom Zielkürzel, etwa `DartQuest-T19` |

Starte **Fokuswechsel** und öffne **OBS** neben **Training verlassen**. Gib den Port und das Passwort ein und verbinde OBS. Wähle **Kamera einschalten** und erlaube den Kamerazugriff. Wähle bei Bedarf die Boardkamera aus. Das Kamerabild für die Erkennung muss das ganze Board mit der 20 oben zeigen, während OBS seine eigenen vergrößerten Ausschnitte einblendet.

Lass das Board zunächst leer und warte auf **Wurferkennung bereit**. Ein neu erkannter, im Board steckender Pfeil löst den nächsten Zoom aus. Nach dem dritten Pfeil bleibt OBS auf dem letzten Ziel. Speichere die Treffer wie gewohnt und zieh die Pfeile heraus. Sobald die Kamera das leere Board wieder sieht, ist sie für die nächste Aufnahme bereit.

## Testfolge T20 → Bullseye → D16

Wähle bei verbundenem OBS **Kameratest T20 → Bullseye → D16**. Der Test verwendet die drei Szenen aus der Tabelle, unabhängig von der Trainingsaufgabe. Er speichert keine Testergebnisse. Wirf jeweils erst weiter, wenn OBS auf das nächste Ziel umgeschaltet hat. Nach dem dritten erkannten Pfeil erscheint **Aufnahme erkannt**. Zieh die Pfeile heraus und wähle **Kamera ausschalten**, um den Test zu beenden.

Die Erkennung braucht einen sichtbaren, im Board bleibenden Pfeil. Abpraller und Würfe außerhalb des sichtbaren Wertungsbereichs können ausbleiben. Mit ausgeschalteter Kamera sind **F8** und **Nächster Pfeil** verfügbar. Die OBS-Verbindung endet beim Verlassen des Trainings oder beim Ablauf der Trainingszeit. OBS behält die zuletzt gewählte Szene.

## Test vom Handy im selben WLAN starten

1. Starte im App-Ordner auf dem OBS-Rechner `npm run preview:obs`. Öffne dort `http://127.0.0.1:4173`. Falls Windows nach Netzwerkzugriff fragt, genügt das private Netzwerk.
2. Wähle im Trainingsplan **Mit OBS verbinden** und verbinde den WebSocket. Das Fenster zeigt den Handy-Link an. Lass das Fenster für den Test offen.
3. Öffne am Handy in DartQuest ebenfalls **Mit OBS verbinden** und füge den Handy-Link ein. Du kannst den Link auch direkt im Handy-Browser öffnen. Die Fernbedienung zeigt den Status und startet oder beendet die Testfolge, noch bevor eine Trainingszeit läuft. Der Browser am Rechner muss sichtbar bleiben. Erlaub dort beim ersten Start den Kamerazugriff.
4. Warte auf **Wurferkennung bereit**. Wirf dann nacheinander auf T20, Bullseye und D16.

Die Kopplung läuft lokal im WLAN. Ein Handy-Link gilt, solange DartQuest auf dem Rechner die Kopplung aktiv hält. Nach Ablauf der Kopplung erzeugt DartQuest beim erneuten Aktivieren einen neuen Link. Die öffentliche App benötigt die lokale Vorschau für diesen Handy-Test.

## Ein laufendes Fokuswechsel-Training übertragen

1. Öffne am OBS-Rechner die lokale Vorschau und melde dich mit deinem DartQuest-Profil an. Gehe zu **Training → Mit OBS verbinden**, verbinde OBS und lass das Fenster offen. Falls noch kein **Boardzoom** angezeigt wird, wähle unter **OBS-Kamera für Boardzoom wählen** die Kamera mit dem gesamten Dartboard. Klicke **OBS-Boardzoom kalibrieren** bei leerem Board mit der 20 oben.
2. Melde dich auf der öffentlichen DartQuest-Seite am Handy mit demselben Profil an. Wähle im Trainingsplan oder vor dem Start von **Fokuswechsel** unter **Mit OBS verbinden** die Option **Fokuswechsel von diesem Gerät an OBS senden**.
3. Starte Fokuswechsel auf dem Handy und erlaube der lokalen Vorschau am OBS-Rechner beim ersten Mal den Kamerazugriff. Das Fenster am Rechner zeigt das empfangene Ziel und schaltet die passende OBS-Szene. Wenn gewünscht, zeigt die WLAN-Fernbedienung auf dem Tablet dieselbe Zielanzeige.
4. Warte vor dem Wurf auf **Wurferkennung bereit**. Nach der Aufnahme trägst du das Ergebnis am Handy ein. Neue Zielfolgen, Pause und Ende werden automatisch an den Rechner übertragen.

Für die Profilverbindung wird kein Handy-Link benötigt. DartQuest gleicht Trainings-ID, aktuelle Zielkürzel, Aufnahmennummer und Pausenstatus über das angemeldete Profil ab. Die Boardkamera und das OBS-Passwort bleiben am OBS-Rechner. Nach der Kalibrierung berechnet DartQuest die Ausschnitte in der eigenen Szene **DartQuest Kamerazoom** aus dem Bild der gewählten OBS-Kamera. Kalibriere erneut, wenn sich die Kamera oder das Board bewegt.
