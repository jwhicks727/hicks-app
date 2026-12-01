import { useEffect, useState } from 'react'
import { usePrefs } from '../lib/prefs.js'
import { SHORTCUT_NAME, PHONE_SETUP, shortcutUrl, readSent } from '../lib/kitchen/phoneTimer.js'
import { Sheet } from '../ui/Sheet.jsx'

/** The timers this device has sent to the phone, so a step can say when each will be done. */
export function useSent() {
  const [list, setList] = useState(() => readSent())
  useEffect(() => {
    const on = () => setList(readSent())
    window.addEventListener('teamhicks:sent', on)
    document.addEventListener('visibilitychange', on) // back from the Clock: what's done is offered at once
    const t = setInterval(on, 10000)
    return () => { window.removeEventListener('teamhicks:sent', on); document.removeEventListener('visibilitychange', on); clearInterval(t) }
  }, [])
  return list
}

/**
 * Making the shortcut that hands a timer to the phone's Clock, once on each
 * iPhone, then a one-minute try. Settings shows it, and so does a step's timer
 * the first time it's tapped on a phone without it.
 */
export function PhoneTimerSetup({ onSettled }) {
  const [prefs, update] = usePrefs()
  const [tried, setTried] = useState(false)
  const [failed, setFailed] = useState(false)
  const worked = prefs.phoneTimer === PHONE_SETUP
  const before = prefs.phoneTimer === true // made with the first steps, minutes only: make it again
  return (
    <div className="kt-setup">
      {before && <p className="kt-setup-help">The shortcut now names each timer. Open <b>{SHORTCUT_NAME}</b> in Shortcuts and change it to match these steps, then try it again.</p>}
      <p>Your phone’s own timer rings even when the phone is locked or the app is closed, and it shows on the Lock Screen. The app hands each timer to it, with its name, through a shortcut you make once on this phone:</p>
      <ol>
        <li>Open the <b>Shortcuts</b> app and tap <b>+</b>.</li>
        <li>Tap the name at the top, choose <b>Rename</b>, and call it <b>{SHORTCUT_NAME}</b>, exactly.</li>
        <li>Tap <b>Search</b>, type <b>Get Numbers from Input</b>, and tap it. In “Get numbers from Input”, tap <b>Input</b> and choose <b>Shortcut Input</b>. (Shortcuts adds a “Receive … from Nowhere” line above it by itself: leave it as it is.)</li>
        <li>Search again for <b>Start Timer</b> and tap it (it’s the Clock’s). In “Start a Timer for Duration minutes”, tap <b>Duration</b> and choose <b>Numbers</b> from the bar above the keyboard. Leave it in minutes.</li>
        <li>Only if Start Timer has an arrow to show more: tap it, tap <b>Label</b> and choose <b>Shortcut Input</b>, to name the timer. (iOS 26 has no Label there: skip this, and the app shows the names.)</li>
        <li>Tap <b>Done</b>.</li>
      </ol>
      <p className="kt-setup-note">Each timer opens Shortcuts for a moment to start it; tap <b>◀ Team Hicks</b> in the top corner to come back. The app sends the timer’s name and minutes (“Roast · 20 min”), nothing else.</p>
      <div className="kt-setup-try">
        <a className="btn" href={shortcutUrl(1, 'Team Hicks test')} onClick={() => { setTried(true); setFailed(false) }}>Try a 1-minute timer</a>
      </div>
      {(tried || worked) && !failed && (
        <div className="kt-setup-ask">
          <p><b>{worked ? 'Timers go to this phone’s Clock.' : 'Did a 1-minute timer start in the Clock? (Named “Team Hicks test” if your Start Timer has a Label.)'}</b></p>
          {!worked && (
            <div className="kt-setup-row">
              <button type="button" className="btn" onClick={() => { update({ phoneTimer: PHONE_SETUP }); if (onSettled) onSettled('phone') }}>Yes, it started</button>
              <button type="button" className="btn ghost" onClick={() => setFailed(true)}>No</button>
            </div>
          )}
        </div>
      )}
      {failed && (
        <p className="kt-setup-help">Check the shortcut’s name is exactly <b>{SHORTCUT_NAME}</b>, that Get Numbers from Input comes first and reads from <b>Shortcut Input</b>, and that Start Timer shows <b>Numbers</b> where Duration was, then try again. If Shortcuts asked to allow it, tap Allow.</p>
      )}
      <p className="kt-setup-or">
        {prefs.phoneTimer === false
          ? <>This phone uses the app’s own timer, which can’t ring once the app is closed. <button type="button" className="kt-link" onClick={() => update({ phoneTimer: null })}>Use the phone’s timer</button></>
          : <button type="button" className="kt-link" onClick={() => { update({ phoneTimer: false }); if (onSettled) onSettled('app') }}>Use the app’s own timer on this phone instead</button>}
      </p>
    </div>
  )
}

/** A step's timer tapped before this phone has the shortcut: how to make it, then the timer itself. */
export function PhoneTimerSheet({ timer, length, onSend, onApp, onClose }) {
  const [prefs] = usePrefs()
  const [sentNow, setSentNow] = useState(false)
  // closing from inside goes back over the sheet's own step of history, which closes it (Sheet)
  const closeSheet = () => window.history.back()
  return (
    <Sheet title="Use the phone’s own timer" onClose={onClose} className="kt-sheet">
      {prefs.phoneTimer === PHONE_SETUP ? (
        <div className="kt-setup">
          <p>All set: this phone’s timers go to its Clock now.</p>
          {sentNow
            ? <p><b>{timer.label}, {length}, is on your phone’s timer.</b></p>
            : <a className="btn" href={shortcutUrl(timer.minutes, timer.label)} onClick={() => { onSend(); setSentNow(true) }}>Start {timer.label}, {length}</a>}
        </div>
      ) : (
        <PhoneTimerSetup onSettled={(route) => { if (route === 'app') { onApp(); closeSheet() } }} />
      )}
    </Sheet>
  )
}
