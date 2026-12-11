// strings.js — all UI text, in both languages, in one place.
//
// Most of the English side here isn't a fresh translation: it's the app's own real
// English copy, recovered from the pre-localization build (which is why its voice matches
// the Italian rather than reading like a generic translation). Only what's been added since
// that snapshot — the undo buttons, the save-failure banner, the web-notification
// messaging, and this language switcher itself — is newly translated, by me, alongside it.
//
// t(lang, key, vars) looks up a string and fills in {placeholders} from vars. Falls back to
// Italian, then to the key itself, if a key is ever missing in a given language — so a
// missing translation shows up as an odd label instead of a blank screen or a thrown error.

const TRACK_META = {
  it: {
    '0': { name: 'Fondamenta: Conoscenza di sé', short: 'Consapevolezza di sé generale e osservazione dei propri schemi. Un punto di partenza dolce, adatto a tutti.' },
    'A': { name: 'Abilità DBT', short: 'Mindfulness, tolleranza della sofferenza, regolazione delle emozioni, efficacia interpersonale — oltre ad autocompassione, rabbia e riparazione.' },
    'B': { name: 'Mindfulness e Accettazione', short: 'Un percorso in stile ACT attraverso la mindfulness, più ansia, spinte impulsive, relazioni, corpo e alimentazione.' },
    'C': { name: 'Lavoro sul* bambin* e sull\u2019adolescente interiori', short: 'Un arco più lungo e profondo sulla storia emotiva dell\u2019infanzia e dell\u2019adolescenza. Tocca temi genuinamente difficili.' },
    'D': { name: 'Recovery dai disturbi alimentari (basato sulla DBT)', short: 'Per i pattern alimentari nello specifico — pensato per essere usato insieme a un* terapeuta, dietista o medico.' }
  },
  en: {
    '0': { name: 'Foundation: Self-Knowledge', short: 'General self-awareness and pattern-noticing. Gentle on-ramp for everyone.' },
    'A': { name: 'DBT Skills', short: 'Mindfulness, distress tolerance, emotion regulation, interpersonal effectiveness — plus self-compassion, anger, repair.' },
    'B': { name: 'Mindfulness & Acceptance', short: 'An ACT-flavored route through mindfulness, plus anxiety, urges, relationships, body & eating.' },
    'C': { name: 'Inner Child & Adolescent Work', short: 'A longer, deeper arc on childhood and adolescent emotional history. Touches genuinely difficult material.' },
    'D': { name: 'Eating Recovery (DBT-informed)', short: 'For eating patterns specifically — meant to be used alongside a therapist, dietitian, or physician.' }
  }
};

const TIER_LABELS = {
  it: { 0: 'Fondamenta', 1: 'Fondamenta', 2: 'Costruzione', 3: 'Approfondimento', 4: 'Integrazione' },
  en: { 0: 'Foundation', 1: 'Foundation', 2: 'Building', 3: 'Deepening', 4: 'Integration' }
};

// Display names for the 4 light-prompt categories, used both on the Today screen (via each
// prompt's own category_name field, unchanged) and on the Research screen, which — before
// this fix — showed the raw internal category key (e.g. "gratitude") instead of a
// translated label, in either language.
const CATEGORY_LABELS = {
  it: { gratitude: 'Gratitudine Diretta', expressive: 'Elaborazione Espressiva', savoring: 'Assaporare / Momenti Salienti', values: 'Valori e Progressi' },
  en: { gratitude: 'Directed Gratitude', expressive: 'Expressive Processing', savoring: 'Savoring / Highlights', values: 'Values & Progress' }
};

const STRINGS = {
  it: {
    'support.fabLabel': '☎ Supporto',
    'support.fabAria': 'Supporto',
    'nav.today': 'Oggi',
    'nav.progress': 'Progressi',
    'nav.sapere': 'Sapere',
    'nav.settings': 'Impostazioni',

    'today.pageTitle': 'Gli spunti di oggi',
    'today.subline': '{done} di {total} completati finora oggi — segnala una volta che li hai effettivamente scritti, su carta o ovunque tu tenga questo diario.',

    'progress.pageTitle': 'Progressi',
    'progress.pageSub': 'A che punto è ogni percorso. Il contenuto di ciò che scrivi non viene mai salvato — solo quale spunto hai usato, e quando.',
    'progress.off': ' · disattivato',
    'progress.promptsUnit': 'spunti',

    'sapere.pageTitle': 'Sapere',
    'sapere.pageSub': 'I concetti psicologici dietro ai cinque percorsi, e la ricerca che li sostiene.',
    'sapere.tabGlossary': 'Glossario',
    'sapere.tabResearch': 'Ricerche',
    'sapere.definitionLabel': 'Cosa significa:',
    'sapere.applicationLabel': 'Come si applica:',
    'sapere.linkedResearch': 'Ricerca collegata',
    'sapere.linkedTerm': 'Voce del glossario collegata',
    'sapere.searchPlaceholder': 'Cerca nel glossario e nelle ricerche…',
    'sapere.clearSearch': 'Cancella ricerca',
    'sapere.searchNoResults': 'Nessun risultato per questa ricerca.',
    'sapere.searchViaTerm': 'Trovato tramite:',
    'sapere.trackLabel.0': 'Fondamenta',
    'sapere.trackLabel.A': 'DBT',
    'sapere.trackLabel.B': 'ACT',
    'sapere.trackLabel.C': 'Bambino interiore',
    'sapere.trackLabel.D': 'Recovery DCA',

    'settings.pageTitle': 'Impostazioni',
    'settings.pageSub': 'Scegli quali temi ti senti a tuo agio a esplorare in questo momento. Puoi cambiare idea quando vuoi.',
    'settings.roadmapButton': 'Come si relazionano i percorsi',
    'settings.roadmapTitle': 'Introduzione',
    'settings.languageHeading': 'Lingua',
    'settings.languageSub': 'La lingua dei testi e degli spunti dell\u2019app.',
    'settings.fontSizeHeading': 'Dimensione testo',
    'settings.fontSizeSub': 'Ingrandisce i testi in tutta l\u2019app, incluso il men\u00f9 in basso, fino al 150%.',
    'settings.reminderHeading': 'Promemoria giornaliero',
    'settings.remindDaily': 'Promemoria ogni giorno',
    'settings.remindDailyDesc': 'Una singola notifica locale. Nessuna connessione a internet, nessun account, nessun dato lascia il telefono.',
    'settings.timeLabel': 'Ora:',
    'settings.backupHeading': 'Backup e ripristino',
    'settings.backupSub': 'Salva i tuoi progressi in un file a tua scelta, o ripristinali da uno — tutto sul dispositivo, senza account né connessione a internet. Utile prima di cambiare telefono.',
    'settings.exportBtn': 'Esporta i progressi',
    'settings.importBtn': 'Importa i progressi',
    'settings.chooseWhereSave': 'Scegli dove salvare…',
    'settings.saved': 'Salvato.',
    'settings.chooseBackupFile': 'Scegli un file di backup…',
    'settings.restored': 'Ripristinato.',
    'restore.title': 'Ripristina da un backup',
    'restore.intro': 'Il file è un backup valido. Come vuoi usarlo?',
    'restore.mergeBtn': 'Unisci',
    'restore.mergeDesc': 'Aggiunge gli spunti completati e lo storico del file a quelli di questo dispositivo. Le impostazioni restano come sono, e così gli spunti di oggi, tranne uno che il file ha già completato: quello passa al successivo.',
    'restore.replaceBtn': 'Sostituisci',
    'restore.replaceDesc': 'Sostituisce tutto ciò che c’è su questo dispositivo — gli spunti di oggi, tutti i progressi e le impostazioni — con il contenuto del file. Non si può annullare.',
    'restore.merged': 'Unito.',
    'settings.unitsOfTotal': '{n} di {m} unità',
    'settings.enableAllUnits': 'Abilita tutte',
    'settings.disableAllUnits': 'Disabilita tutte',
    'settings.description': 'Descrizione',

    'backup.error.saveFailed': 'Non è stato possibile salvare il file di backup.',
    'backup.error.readFailed': 'Non è stato possibile leggere il file scelto.',
    'backup.error.notAJson': 'Questo file non è un JSON valido — potrebbe non essere un backup di Penelope.',
    'backup.error.notABackup': 'Questo file non è un backup di Penelope.',
    'backup.error.notExported': 'Questo file non è stato esportato da Penelope.',
    'backup.error.newerVersion': 'Questo backup è stato creato da una versione dell\u2019app più recente di questa.',
    'backup.error.incomplete': 'Questo file di backup sembra incompleto.',

    'common.close': 'Chiudi',
    'common.cancel': 'Annulla',
    'common.undo': 'Annulla',
    'common.written': '✓ Scritto',
    'common.markWritten': 'L\u2019ho scritto',

    'deep.loadError': 'Non è stato possibile caricare lo spunto principale di oggi. Prova a riaprire l\u2019app.',
    'deep.whyThisNow': 'Perché proprio questo, adesso?',

    'light.loadError': 'Non è stato possibile caricare questo spunto. Prova a riaprire l\u2019app.',
    'light.whyThisWorks': 'Perché funziona',
    'light.shuffle': '↻ Un altro spunto',

    'onboarding.readIntro': 'Prima che inizino gli spunti di questo percorso, alcune cose che vale la pena leggere una volta.',
    'onboarding.continueBtn': 'L\u2019ho letto — continua',

    'reminder.checking': 'Verifica dell\u2019affidabilità del promemoria in corso…',
    'reminder.allGood': 'Il promemoria sembra a posto — dovrebbe continuare a suonare anche con l\u2019app chiusa.',
    'reminder.notificationsIssue': 'Le notifiche sono disattivate per questa app, quindi il promemoria non può comparire.',
    'reminder.exactAlarmsIssue': 'Le sveglie esatte sono disattivate per questa app, quindi il promemoria potrebbe slittare o saltare.',
    'reminder.batteryIssue': 'L\u2019ottimizzazione della batteria potrebbe interrompere il promemoria in background su questo telefono.',
    'reminder.fixBtn': 'Correggi',
    'reminder.webNotSupported': 'Questo browser non supporta le notifiche. Il promemoria resta comunque visibile ogni volta che apri l\u2019app.',
    'reminder.webExplain': 'In versione web, l\u2019app non può suonare da sola a orario fisso mentre è chiusa — è un limite del browser, non risolvibile da qui. Se le notifiche sono consentite, all\u2019apertura dell\u2019app dopo l\u2019orario scelto riceverai comunque un avviso una volta al giorno; per un vero promemoria puntuale anche ad app chiusa, valuta una sveglia manuale nell\u2019app Orologio/Sveglia del telefono, oppure la versione nativa Android.',
    'reminder.webBlocked': 'Le notifiche sono bloccate per questo sito nelle impostazioni del browser — anche l\u2019avviso all\u2019apertura non potrà comparire finché non le riabiliti da lì.',
    'reminder.webNotYetAllowed': 'Notifiche non ancora consentite.',
    'reminder.webEnableBtn': 'Consenti',

    'support.heading': 'Supporto',
    'support.intro': 'Se qualcosa in questa pratica fa emergere più di quanto tu riesca a reggere da sol*, queste sono persone reali, non un ripiego.',

    'saveWarning.text': 'Non è stato possibile salvare i tuoi progressi su questo dispositivo. Prova a liberare un po\u2019 di spazio, oppure esporta un backup dalla schermata Impostazioni non appena possibile.',

    'notification.body': 'I tuoi tre spunti di oggi sono pronti — scrivi su carta, con i tuoi tempi.'
  },
  en: {
    'support.fabLabel': '☎ Support',
    'support.fabAria': 'Support',
    'nav.today': 'Today',
    'nav.progress': 'Progress',
    'nav.sapere': 'Learn',
    'nav.settings': 'Settings',

    'today.pageTitle': "Today's prompts",
    'today.subline': "{done} of {total} written so far today — mark them once you've actually written, on paper or wherever you keep this.",

    'progress.pageTitle': 'Progress',
    'progress.pageSub': 'How far along each track is. No entry content is ever stored — only which prompt, and when.',
    'progress.off': ' · off',
    'progress.promptsUnit': 'prompts',

    'sapere.pageTitle': 'Learn',
    'sapere.pageSub': 'The psychological concepts behind the five tracks, and the research that backs them.',
    'sapere.tabGlossary': 'Glossary',
    'sapere.tabResearch': 'Research',
    'sapere.definitionLabel': 'What it means:',
    'sapere.applicationLabel': 'How to apply it:',
    'sapere.linkedResearch': 'Related research',
    'sapere.linkedTerm': 'Related glossary entry',
    'sapere.searchPlaceholder': 'Search the glossary and research…',
    'sapere.clearSearch': 'Clear search',
    'sapere.searchNoResults': 'No results for this search.',
    'sapere.searchViaTerm': 'Found via:',
    'sapere.trackLabel.0': 'Foundation',
    'sapere.trackLabel.A': 'DBT',
    'sapere.trackLabel.B': 'ACT',
    'sapere.trackLabel.C': 'Inner child',
    'sapere.trackLabel.D': 'Eating recovery',

    'settings.pageTitle': 'Settings',
    'settings.pageSub': 'Choose which topics you feel comfortable exploring right now. You can change this at any time.',
    'settings.roadmapButton': 'How the tracks relate to each other',
    'settings.roadmapTitle': 'Start Here',
    'settings.languageHeading': 'Language',
    'settings.languageSub': "The language of the app's text and prompts.",
    'settings.fontSizeHeading': 'Text size',
    'settings.fontSizeSub': "Makes text bigger throughout the app, including the bottom nav, up to 150%.",
    'settings.reminderHeading': 'Daily reminder',
    'settings.remindDaily': 'Remind me daily',
    'settings.remindDailyDesc': 'A single local notification. No internet, no account, no data leaves your phone.',
    'settings.timeLabel': 'Time:',
    'settings.backupHeading': 'Backup & restore',
    'settings.backupSub': 'Save your progress to a file you choose, or restore from one — entirely on this device, no account or internet involved. Useful before switching phones.',
    'settings.exportBtn': 'Export progress',
    'settings.importBtn': 'Import progress',
    'settings.chooseWhereSave': 'Choose where to save…',
    'settings.saved': 'Saved.',
    'settings.chooseBackupFile': 'Choose a backup file…',
    'settings.restored': 'Restored.',
    'restore.title': 'Restore from a backup',
    'restore.intro': 'The file is a valid backup. How do you want to use it?',
    'restore.mergeBtn': 'Merge',
    'restore.mergeDesc': "Adds the file's completed prompts and history to those on this device. Settings stay as they are, and so do today's prompts, except one the file already completed, which moves on to the next.",
    'restore.replaceBtn': 'Replace',
    'restore.replaceDesc': "Replaces everything on this device — today's prompts, all track progress and settings — with the file's contents. This can't be undone.",
    'restore.merged': 'Merged.',
    'settings.unitsOfTotal': '{n} of {m} units',
    'settings.enableAllUnits': 'Enable all',
    'settings.disableAllUnits': 'Disable all',
    'settings.description': 'Description',

    'backup.error.saveFailed': "Couldn't save the backup file.",
    'backup.error.readFailed': "Couldn't read the chosen file.",
    'backup.error.notAJson': "This file isn't valid JSON — it may not be a Penelope backup.",
    'backup.error.notABackup': "This file isn't a Penelope backup.",
    'backup.error.notExported': "This file wasn't exported from Penelope.",
    'backup.error.newerVersion': 'This backup was made by a newer version of the app than this one.',
    'backup.error.incomplete': 'This backup file looks incomplete.',

    'common.close': 'Close',
    'common.cancel': 'Cancel',
    'common.undo': 'Undo',
    'common.written': '✓ Written',
    'common.markWritten': "I've written this",

    'deep.loadError': "Today's deep-track prompt couldn't be loaded. Try reopening the app.",
    'deep.whyThisNow': 'Why this, right now?',

    'light.loadError': "This prompt couldn't be loaded. Try reopening the app.",
    'light.whyThisWorks': 'Why this works',
    'light.shuffle': '↻ Different one',

    'onboarding.readIntro': "Before this track's prompts begin, a few things worth reading once.",
    'onboarding.continueBtn': "I've read this — continue",

    'reminder.checking': 'Checking reminder reliability…',
    'reminder.allGood': 'Reminder looks good — should keep firing even with the app closed.',
    'reminder.notificationsIssue': "Notifications are off for this app, so the reminder can't show.",
    'reminder.exactAlarmsIssue': 'Exact alarms are off for this app, so the reminder may drift or get dropped.',
    'reminder.batteryIssue': 'Battery optimization may kill the reminder in the background on this phone.',
    'reminder.fixBtn': 'Fix',
    'reminder.webNotSupported': "This browser doesn't support notifications. The reminder still shows up every time you open the app.",
    'reminder.webExplain': "In the web version, the app can't ring on its own at a fixed time while it's closed — that's a browser limitation, not something fixable from here. If notifications are allowed, opening the app after the chosen time will still show one alert per day; for a real on-time reminder even with the app closed, consider a manual alarm in your phone's Clock/Alarm app, or the native Android version.",
    'reminder.webBlocked': "Notifications are blocked for this site in your browser settings — even the on-open alert won't be able to show until you re-enable them there.",
    'reminder.webNotYetAllowed': 'Notifications not yet allowed.',
    'reminder.webEnableBtn': 'Allow',

    'support.heading': 'Support',
    'support.intro': 'If something in this practice brings up more than you can hold alone, these are real people, not a fallback.',

    'saveWarning.text': "We couldn't save your progress on this device. Try freeing up some space, or export a backup from the Settings screen as soon as you can.",

    'notification.body': "Your three prompts for today are ready — write on paper, in your own time."
  }
};

// Support resources now genuinely follow the selected language/region — English shows real
// US resources, not the Italian ones translated. `action` is the full tappable href (tel: for
// a phone call, sms: for a text-first service like Crisis Text Line, which isn't meant to be
// dialed) and `display` is what's shown as the link text. Checked against each org's current
// published details rather than relying on memory, since these numbers change and a wrong one
// here is worse than no card at all.
// SPEC:R39 the helplines per language. No ISS line (800 011 110): it could not be confirmed
// from a primary source.
const SUPPORT_RESOURCES = {
  it: [
    {
      title: 'Emergenza',
      action: 'tel:112',
      display: '112',
      note: 'Numero di emergenza unico europeo. Da usare in caso di pericolo immediato.'
    },
    {
      title: 'Telefono Amico Italia',
      action: 'tel:0223272327',
      display: '02 2327 2327',
      note: 'Tutti i giorni, 9:00–24:00. Ascolto emotivo gratuito e confidenziale — non specifico per il suicidio, per qualsiasi tipo di crisi o disagio. Dalle 24 alle 9, se sei in pericolo chiama il 112.'
    },
    {
      title: 'Numero Verde SOS Disturbi Alimentari',
      action: 'tel:800180969',
      display: '800 180 969',
      note: 'Gratuito, anonimo. Ascolto e orientamento per problemi legati ai disturbi alimentari, per te o per qualcuno a cui tieni — dal lunedì al venerdì.'
    }
  ],
  en: [
    {
      title: 'Emergency',
      action: 'tel:911',
      display: '911',
      note: 'US emergency number. Use for immediate danger.'
    },
    {
      title: '988 Suicide & Crisis Lifeline',
      action: 'tel:988',
      display: '988',
      note: 'Call or text, free and confidential, 24/7 — for suicidal thoughts, mental health or substance-use crises, or any other kind of emotional distress, not emergencies only.'
    },
    {
      title: 'Crisis Text Line',
      action: 'sms:741741',
      display: 'Text HOME to 741741',
      note: 'Free, confidential, 24/7 — text-based support for any kind of crisis, if talking out loud isn\u2019t what you want right now.'
    },
    {
      title: 'National Alliance for Eating Disorders Helpline',
      action: 'tel:8666621235',
      display: '1-866-662-1235',
      note: 'Free referrals to eating-disorder treatment and care, from licensed therapists. Monday–Friday, 9am–7pm ET — not a 24/7 crisis line; for an urgent crisis right now, use 988 or Crisis Text Line above instead.'
    }
  ]
};

// Region now genuinely follows the selected language, rather than always showing Italian
// numbers regardless of what language someone reads the app in. This is a deliberate
// simplification, not location detection — a French-speaking visitor to Italy who leaves the
// app in English would see US numbers, not local ones. There's no location signal in this app
// to do better than that with, and tying region to the language someone already chose to read
// in is a reasonable default until there's a reason to add a separate setting for it.

function t(lang, key, vars) {
  const dict = STRINGS[lang] || STRINGS.it;
  let str = (key in dict) ? dict[key] : (STRINGS.it[key] !== undefined ? STRINGS.it[key] : key);
  if (vars) {
    Object.keys(vars).forEach(k => {
      str = str.replace(new RegExp('\\{' + k + '\\}', 'g'), vars[k]);
    });
  }
  return str;
}

window.PenelopeStrings = { t, TRACK_META, TIER_LABELS, CATEGORY_LABELS, SUPPORT_RESOURCES, SUPPORTED_LANGUAGES: ['it', 'en'] };
