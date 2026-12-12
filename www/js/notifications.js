// notifications.js — a single repeating local daily reminder. No network, no push service.
//
// Scheduling itself (LocalNotifications.schedule with an "on: {hour, minute}" cron-style
// trigger) is handled entirely natively via AlarmManager and survives the app being closed
// on its own — that part doesn't need JS to stay alive. What it does NOT survive on its own,
// on plenty of real phones, is:
//   1. OEM battery managers (Xiaomi/Samsung/OnePlus/Huawei and similar) killing the
//      scheduled alarm unless the app is exempted from battery optimization.
//   2. The exact-alarm system permission being off or getting silently revoked — Capacitor's
//      own docs note that when that happens "the app will restart and any notification
//      scheduled with an exact alarm will be deleted", and recommend checking this on
//      every app launch.
// Everything below the original schedule/cancel/permission functions exists to detect and
// recover from those two cases, since neither fixes itself without user action.
//
// ---------- Web / PWA build ----------
// Outside Capacitor there is no AlarmManager, and WebKit gives PWAs no offline-capable way
// to fire a notification while the app isn't open — that's a platform limit, not something
// fixable from here. What this file does instead in that case is an honest, much smaller
// thing: if the reminder is on and its time has already passed today, it shows a single
// real OS notification the moment the app is next opened (once per day, not repeated).
// It is a "you're here, and it's time" nudge, not a background alarm — the reliability UI
// says so explicitly rather than implying parity with the native alarm.

const LocalNotifications = window.Capacitor && window.Capacitor.Plugins
  ? window.Capacitor.Plugins.LocalNotifications
  : null;

const Power = window.Capacitor && window.Capacitor.Plugins
  ? window.Capacitor.Plugins.Power
  : null;

const IS_WEB_BUILD = !LocalNotifications;
const WEB_LAST_NUDGE_KEY = 'penelope_web_last_nudge_date';

async function requestPermission() {
  if (IS_WEB_BUILD) {
    if (!('Notification' in window)) return false;
    if (Notification.permission === 'granted') return true;
    if (Notification.permission === 'denied') return false;
    const perm = await Notification.requestPermission();
    return perm === 'granted';
  }
  const perm = await LocalNotifications.checkPermissions();
  if (perm.display !== 'granted') {
    const req = await LocalNotifications.requestPermissions();
    return req.display === 'granted';
  }
  return true;
}

// SPEC:R37 asking for notification permission is reserved for the user's own actions
// (turning the reminder on, changing its time, the Fix button); a launch, a return to the
// app, a restore and a language switch pass ask: false, so a refusal is reported in
// Settings instead of asked again on every launch.
async function scheduleDailyReminder(timeString, lang, { ask = true } = {}) {
  // On the web there is nothing to "schedule" in advance — permission is requested here
  // anyway so it's ready by the time checkAndNudgeIfDue() needs it, but the actual nudge
  // only happens on next app open, from checkAndNudgeIfDue().
  if (ask) await requestPermission();
  if (IS_WEB_BUILD) return;

  const [hour, minute] = timeString.split(':').map(Number);

  await LocalNotifications.cancel({ notifications: [{ id: 1 }] });
  await LocalNotifications.schedule({
    notifications: [{
      id: 1,
      title: 'Penelope',
      body: window.PenelopeStrings.t(lang || 'it', 'notification.body'),
      schedule: { on: { hour, minute }, repeats: true, allowWhileIdle: true },
      smallIcon: 'ic_stat_icon_config_sample'
    }]
  });
}

// SPEC:R37 called on a return to the app with the reminder on. While
// notifications are refused the plugin rejects schedule(), so no alarm exists; a grant made
// in the system settings would otherwise leave it missing until the next launch. Re-arms
// only when notifications are allowed and no reminder is pending (cancel() would also clear
// a reminder already showing), and never asks.
async function rearmIfMissing(timeString, lang) {
  if (IS_WEB_BUILD) return false;
  if (!(await checkNotificationsAllowed())) return false;
  const pending = await LocalNotifications.getPending();
  if (pending.notifications.some(n => n.id === 1)) return false;
  await scheduleDailyReminder(timeString, lang, { ask: false });
  return true;
}

async function cancelDailyReminder() {
  if (IS_WEB_BUILD) return;
  await LocalNotifications.cancel({ notifications: [{ id: 1 }] });
}

// Call once per app open (after STATE is loaded). Shows at most one notification per
// calendar day, only if the reminder is on, its time has passed, permission is already
// granted, and today's writing isn't already fully done.
async function checkAndNudgeIfDue(state, todayFullyDone) {
  if (!IS_WEB_BUILD) return;
  if (!state.settings.reminder.enabled) return;
  if (!('Notification' in window) || Notification.permission !== 'granted') return;
  if (todayFullyDone) return;

  const now = new Date();
  const todayStamp = now.toISOString().slice(0, 10);
  if (localStorage.getItem(WEB_LAST_NUDGE_KEY) === todayStamp) return;

  const [hour, minute] = state.settings.reminder.time.split(':').map(Number);
  const reminderMinutes = hour * 60 + minute;
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  if (nowMinutes < reminderMinutes) return;

  try {
    const reg = await navigator.serviceWorker.getRegistration();
    const body = window.PenelopeStrings.t(state.settings.language || 'it', 'notification.body');
    if (reg && reg.showNotification) {
      await reg.showNotification('Penelope', { body, icon: 'icons/icon-192.png' });
    } else {
      new Notification('Penelope', { body, icon: 'icons/icon-192.png' });
    }
    localStorage.setItem(WEB_LAST_NUDGE_KEY, todayStamp);
  } catch (e) {
    // Best-effort only — a failed nudge shouldn't disrupt anything else.
  }
}

// ---------- Reliability layer ----------
// None of this is required for a single notification to fire once. It exists so the daily
// repeat keeps firing after the app hasn't been opened in a while, which is the actual
// complaint this file is meant to prevent.

// SPEC:R37 the plugin resolves to { exact_alarm: 'granted' | 'denied' | ... }; reading any
// other key made this always false, so Settings flagged exact alarms even when allowed.
async function checkExactAlarmsAllowed() {
  if (!LocalNotifications || !LocalNotifications.checkExactNotificationSetting) return true;
  try {
    const res = await LocalNotifications.checkExactNotificationSetting();
    return res.exact_alarm === 'granted';
  } catch (e) {
    return true; // older Android / plugin without this API — nothing to flag
  }
}

async function requestExactAlarmsSetting() {
  if (!LocalNotifications || !LocalNotifications.changeExactNotificationSetting) return;
  await LocalNotifications.changeExactNotificationSetting();
}

async function checkNotificationsAllowed() {
  if (!LocalNotifications) return true;
  try {
    const perm = await LocalNotifications.checkPermissions();
    return perm.display === 'granted';
  } catch (e) {
    return true;
  }
}

// The Fix for a refused permission. Capacitor reports 'denied' only when Android will not
// show the dialog again (refused for good on Android 13+, or notifications switched off in
// the system below 13); then only this app's notification settings can change it. Any other
// state ('prompt', 'prompt-with-rationale') shows the dialog, and a refusal there is final
// for this tap rather than a jump into the system settings.
async function requestNotificationAccess() {
  if (IS_WEB_BUILD) return requestPermission();
  const perm = await LocalNotifications.checkPermissions();
  if (perm.display === 'granted') return true;
  if (perm.display === 'denied') {
    if (Power && Power.openNotificationSettings) await Power.openNotificationSettings();
    return false;
  }
  const req = await LocalNotifications.requestPermissions();
  return req.display === 'granted';
}

async function checkBatteryExempt() {
  if (!Power) return true; // plugin unavailable (e.g. web preview) — nothing to flag
  try {
    const res = await Power.isIgnoringBatteryOptimizations();
    return !!res.ignoring;
  } catch (e) {
    return true;
  }
}

async function requestBatteryExemption() {
  if (!Power) return;
  await Power.requestIgnoreBatteryOptimizations();
}

// Combined status the Settings screen renders from. Only meaningful when the reminder is
// actually turned on — an unreliable alarm that isn't scheduled isn't a problem.
async function getReliabilityStatus() {
  if (IS_WEB_BUILD) {
    const supported = 'Notification' in window;
    const permission = supported ? Notification.permission : 'unsupported';
    return { web: true, supported, permission, allGood: false };
  }
  const [notifications, exactAlarms, batteryExempt] = await Promise.all([
    checkNotificationsAllowed(),
    checkExactAlarmsAllowed(),
    checkBatteryExempt()
  ]);
  return { notifications, exactAlarms, batteryExempt, allGood: notifications && exactAlarms && batteryExempt };
}

window.PenelopeNotifications = {
  scheduleDailyReminder,
  rearmIfMissing,
  cancelDailyReminder,
  requestPermission,
  requestNotificationAccess,
  getReliabilityStatus,
  requestExactAlarmsSetting,
  requestBatteryExemption,
  checkAndNudgeIfDue,
  isWebBuild: IS_WEB_BUILD
};
