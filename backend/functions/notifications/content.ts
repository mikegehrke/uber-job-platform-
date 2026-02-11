/**
 * Push Notification Content Mapping
 *
 * Maps event types from the notification queue to human-readable
 * push notification title + body (German).
 */

interface PushContent {
  title: string;
  body: string;
}

const CONTENT_MAP: Record<string, PushContent> = {
  assignment_offered: {
    title: 'Neues Jobangebot',
    body: 'Du hast ein neues Jobangebot erhalten.',
  },
  assignment_accepted: {
    title: 'Angebot angenommen',
    body: 'Dein Jobangebot wurde angenommen.',
  },
  assignment_started: {
    title: 'Auftrag gestartet',
    body: 'Der Auftrag wurde gestartet.',
  },
  assignment_completed: {
    title: 'Auftrag abgeschlossen',
    body: 'Ein Auftrag wurde als abgeschlossen markiert.',
  },
  contract_created: {
    title: 'Vertrag bereit',
    body: 'Ein neuer Vertrag steht zur Unterschrift bereit.',
  },
  contract_signed: {
    title: 'Vertrag unterschrieben',
    body: 'Der Vertrag wurde unterschrieben.',
  },
  contract_activated: {
    title: 'Vertrag aktiv',
    body: 'Der Vertrag ist jetzt aktiv.',
  },
  payment_authorized: {
    title: 'Zahlung autorisiert',
    body: 'Die Zahlung wurde erfolgreich autorisiert.',
  },
  payment_captured: {
    title: 'Zahlung abgeschlossen',
    body: 'Die Zahlung wurde erfolgreich abgebucht.',
  },
  payment_failed: {
    title: 'Zahlung fehlgeschlagen',
    body: 'Die Zahlung konnte nicht verarbeitet werden.',
  },
  payment_refunded: {
    title: 'Erstattung durchgeführt',
    body: 'Eine Erstattung wurde veranlasst.',
  },
  payout_initiated: {
    title: 'Auszahlung gestartet',
    body: 'Deine Auszahlung wird verarbeitet.',
  },
  payout_completed: {
    title: 'Auszahlung abgeschlossen',
    body: 'Deine Auszahlung ist auf dem Weg.',
  },
};

const DEFAULT_CONTENT: PushContent = {
  title: 'Benachrichtigung',
  body: 'Du hast eine neue Benachrichtigung.',
};

export function getPushContent(eventType: string): PushContent {
  return CONTENT_MAP[eventType] ?? DEFAULT_CONTENT;
}
