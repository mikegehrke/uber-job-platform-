# Statusmaschine v1.0

## Übersicht

Diese Datei definiert alle Status-Übergänge im System.
Jede API, jede App, jede Realtime-Message basiert darauf.

---

## Job Status

| Status | Bedeutung |
|--------|-----------|
| `draft` | Arbeitgeber erstellt Job |
| `published` | Job ist sichtbar |
| `assigned` | Worker wurde ausgewählt |
| `in_progress` | Arbeit läuft |
| `completed` | Arbeit abgeschlossen |
| `cancelled` | Job abgebrochen |

### Erlaubte Übergänge

```
draft → published
draft → cancelled
published → assigned
published → cancelled
assigned → in_progress
assigned → cancelled
in_progress → completed
in_progress → cancelled
```

---

## Application Status

| Status | Bedeutung |
|--------|-----------|
| `applied` | Worker hat sich beworben |
| `withdrawn` | Worker zieht Bewerbung zurück |
| `rejected` | Arbeitgeber lehnt ab |
| `accepted` | Bewerbung wurde angenommen |

### Erlaubte Übergänge

```
applied → withdrawn
applied → rejected
applied → accepted
```

---

## Assignment Status

| Status | Bedeutung |
|--------|-----------|
| `offered` | Arbeitgeber bietet Worker an |
| `accepted` | Worker akzeptiert |
| `in_progress` | Arbeit läuft |
| `completed` | Arbeit fertig |
| `cancelled` | Abbruch |

### Erlaubte Übergänge

```
offered → accepted
offered → cancelled
accepted → in_progress
accepted → cancelled
in_progress → completed
in_progress → cancelled
```

---

## Contract Status

| Status | Bedeutung |
|--------|-----------|
| `draft` | KI hat Vertrag erzeugt |
| `signed` | Beide akzeptiert |
| `active` | Arbeit läuft |
| `archived` | abgeschlossen |
| `void` | ungültig |

### Erlaubte Übergänge

```
draft → signed
draft → void
signed → active
signed → void
active → archived
active → void
```

---

## Zusammenhang

```
Job (published)
  ↓
Application (applied)
  ↓
Assignment (offered → accepted)
  ↓
Contract (draft → signed → active)
  ↓
Job (in_progress → completed)
```

---

## Warum das zuerst?

- Jede API basiert darauf
- Jede App basiert darauf
- Jede Realtime-Message basiert darauf
- Jede KI-Entscheidung basiert darauf

**Ohne Statusmaschine = Chaos**
