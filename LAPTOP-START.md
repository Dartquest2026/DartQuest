# DartQuest auf Desktop und Laptop

Das Quellprojekt liegt auf https://github.com/Dartquest2026/DartQuest und ist oeffentlich.
Die React-Anwendung mit Vite liegt im Unterordner `dartquest`. Das aeussere `index.html` ist ein aelterer Stand.

## Laptop erstmalig einrichten

1. Git, Visual Studio Code und eine Node.js-Version installieren, die von der Vite-Version in `dartquest/package-lock.json` unterstuetzt wird.
2. In einem Terminal im gewuenschten Ablageordner ausfuehren:

```powershell
git clone https://github.com/Dartquest2026/DartQuest.git
cd DartQuest
code DartQuest.code-workspace
cd dartquest
npm ci
Copy-Item .env.example .env
```

3. In `dartquest/.env` die Projekt-URL und den oeffentlichen Publishable-Key aus der vorhandenen Desktop-Konfiguration lokal eintragen. Keine Service-Role- oder geheimen Schluessel verwenden. `.env` wird nicht synchronisiert.
4. Im Terminal im Ordner `dartquest` starten:

```powershell
npm run dev
```

Die von Vite ausgegebene lokale Adresse im Browser oeffnen. Das lokale `.env` und installierte Abhaengigkeiten bleiben je Rechner separat. Fuer Push-Vorgaenge bei GitHub mit dem berechtigten Konto anmelden; keine Passwoerter oder Tokens in Dateien ablegen.

## Zwischen den Rechnern wechseln

Vor Arbeitsbeginn im Projektordner:

```powershell
git status
git pull --ff-only
```

Vor `pull` vorhandene eigene Aenderungen committen. Bei nicht aufloesbaren Abweichungen erst die Git-Meldung klaeren.
Nach der Arbeit die gewuenschten Dateien in der VS-Code-Quellcodeverwaltung pruefen und gezielt stagen, dann:

```powershell
git commit -m "Beschreibung der Aenderung"
git push origin main
```

Erst nach erfolgreichem Push am anderen Rechner pullen. Aenderungen an `package-lock.json` anschliessend mit `npm ci` im Unterordner `dartquest` uebernehmen. Mit `npm run build` kann dort der Produktionsbuild geprueft werden.

## Projektmaterial und Git-Arbeitsordner

`Projektmaterial` enthaelt das Logo und die unveraenderte zweite Aufgaben-Tabelle vom Desktop. Die urspruengliche Tabelle bleibt am bisherigen Projektpfad.
Der lokale zusaetzliche Git-Arbeitsordner unter `.worktrees` wird nicht mit hochgeladen. Die beiden dort vorhandenen Aenderungen an Startseite und Navigation wurden geprueft und in den aktuellen Hauptzweig uebertragen. Die urspruenglichen Dateien im alten Arbeitsordner bleiben zur Nachvollziehbarkeit erhalten; fuer die weitere Arbeit den Hauptzweig verwenden.

Die ungeklaerten Desktop-Eintraege `Dart checkout.xlsx`, `DQ Cards` und `Dart Kamagne` sind nicht aufgenommen. Der Ordner unter `Dokumente/ChatGPT/Dartquest` enthielt nur ein leeres Git-Repository.

Das Repository ist oeffentlich. Nur zum Projekt gehoerende, zur Veroeffentlichung bestimmte Inhalte committen. Die frueher versionierte `.env` bleibt in der vorhandenen Git-Historie; Zugangsdaten, die einmal veroeffentlicht wurden, lassen sich durch Loeschen allein nicht zurueckziehen.
