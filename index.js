// Importiere benötigte Module
import express from "express"; // Express-Framework für HTTP-Server
import fs from "fs";           // Dateisystem-Modul zum Lesen/Schreiben von Dateien
import path from "path";       // Pfad-Modul für plattformübergreifende Pfadbehandlung
import { v4 as uuidv4 } from "uuid"; // Für eindeutige IDs

// Initialisiere Express-App
const app = express();
// Ermöglicht das Parsen von JSON im Request-Body
app.use(express.json());

// Pfade zu den JSON-Dateien für Benachrichtigungen und Erinnerungen
const NOTIFICATIONS_PATH = path.join("data", "notifications.json");
const REMINDERS_PATH = path.join("data", "reminders.json");

// Erlaubte Typen für Benachrichtigungen
const NOTIFICATION_TYPES = ["encouragement", "new_resource", "reminder"];

// Hilfsfunktion: Liest eine JSON-Datei und gibt deren Inhalt zurück
function readJson(filePath) {
  try {
    return JSON.parse(fs.readFileSync(filePath, "utf8"));
  } catch {
    // Falls Datei nicht existiert oder ungültig ist, gib leeres Array zurück
    return [];
  }
}

// Hilfsfunktion: Schreibt Daten als JSON in eine Datei
function writeJson(filePath, data) {
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
}

// N&R-001: Benachrichtigung erstellen
// POST /notifications
// Erwartet: userId, message, type (Pflichtfelder), optional resourceId/skillId
// Validiert die Felder, erstellt eine neue Benachrichtigung und speichert sie
app.post("/notifications", (req, res) => {
  const { userId, message, type, resourceId, skillId } = req.body;
  // Validierung: userId muss vorhanden und ein String sein
  if (!userId || typeof userId !== "string") {
    return res.status(400).json({ error: "userId ist erforderlich." });
  }
  // Validierung: message muss zwischen 10 und 500 Zeichen lang sein
  if (!message || typeof message !== "string" || message.length < 10 || message.length > 500) {
    return res.status(400).json({ error: "message muss zwischen 10 und 500 Zeichen lang sein." });
  }
  // Validierung: type muss einem erlaubten Typ entsprechen
  if (!type || !NOTIFICATION_TYPES.includes(type)) {
    return res.status(400).json({ error: "Ungültiger Benachrichtigungstyp." });
  }
  // Benachrichtigungsobjekt erstellen
  const notification = {
    id: uuidv4(), // Eindeutige ID
    userId,
    message,
    type,
    resourceId,
    skillId,
    createdAt: new Date().toISOString(), // Zeitstempel
    read: false // Standardwert
  };
  // Bestehende Benachrichtigungen laden, neue hinzufügen und speichern
  const notifications = readJson(NOTIFICATIONS_PATH);
  notifications.push(notification);
  writeJson(NOTIFICATIONS_PATH, notifications);
  // Rückgabe der neuen Benachrichtigung mit Status 201
  res.status(201).json(notification);
});

// N&R-002: Benachrichtigungen für einen Nutzer abrufen
// GET /notifications/user/:userId
// Gibt alle Benachrichtigungen für die angegebene userId zurück
app.get("/notifications/user/:userId", (req, res) => {
  const { userId } = req.params;
  // Filtere Benachrichtigungen nach userId
  const notifications = readJson(NOTIFICATIONS_PATH).filter(n => n.userId === userId);
  // Rückgabe als Array (ggf. leer) mit Status 200
  res.status(200).json(notifications);
});

// N&R-003: Benachrichtigung als gelesen markieren
// PUT /notifications/:id/read
// Setzt den read-Status einer Benachrichtigung auf true
app.put("/notifications/:id/read", (req, res) => {
  const { id } = req.params;
  // Benachrichtigung anhand der ID suchen
  const notifications = readJson(NOTIFICATIONS_PATH);
  const notification = notifications.find(n => n.id === id);
  // Falls nicht gefunden: 404 zurückgeben
  if (!notification) {
    return res.status(404).json({ error: "Benachrichtigung nicht gefunden." });
  }
  // Status auf gelesen setzen und speichern
  notification.read = true;
  writeJson(NOTIFICATIONS_PATH, notifications);
  // Rückgabe des aktualisierten Objekts mit Status 200
  res.status(200).json(notification);
});

// N&R-004: Erinnerung einstellen
// POST /reminders/set
// Erwartet: userId, message, schedule (Pflichtfelder), optional skillId/resourceId
// Validiert die Felder, erstellt eine neue Erinnerung und speichert sie
app.post("/reminders/set", (req, res) => {
  const { userId, message, schedule, skillId, resourceId } = req.body;
  // Validierung: userId muss vorhanden und ein String sein
  if (!userId || typeof userId !== "string") {
    return res.status(400).json({ error: "userId ist erforderlich." });
  }
  // Validierung: message muss zwischen 10 und 500 Zeichen lang sein
  if (!message || typeof message !== "string" || message.length < 10 || message.length > 500) {
    return res.status(400).json({ error: "message muss zwischen 10 und 500 Zeichen lang sein." });
  }
  // Validierung: schedule muss vorhanden und ein String sein
  if (!schedule || (typeof schedule !== "string")) {
    return res.status(400).json({ error: "schedule ist erforderlich." });
  }
  // schedule: "daily", "weekly" oder ISO-String
  const valid = ["daily", "weekly"].includes(schedule) || !isNaN(Date.parse(schedule));
  if (!valid) {
    return res.status(400).json({ error: "Ungültiges schedule-Format." });
  }
  // Erinnerungsobjekt erstellen
  const reminder = {
    id: uuidv4(), // Eindeutige ID
    userId,
    message,
    schedule,
    skillId,
    resourceId,
    createdAt: new Date().toISOString() // Zeitstempel
  };
  // Bestehende Erinnerungen laden, neue hinzufügen und speichern
  const reminders = readJson(REMINDERS_PATH);
  reminders.push(reminder);
  writeJson(REMINDERS_PATH, reminders);
  // Rückgabe der neuen Erinnerung mit Status 201
  res.status(201).json(reminder);
});

// Starte den Server auf dem angegebenen Port (Standard: 3000)
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server läuft auf Port ${PORT}`);
});
