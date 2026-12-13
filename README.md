# Do or Dies: Ghosts, Tabs & Afterlives 👻

A personal-use, unpacked Manifest V3 Chrome extension. Inactive website tabs become playful ghosts; summon a fairy to revive them or the Reaper to close them.

See the [visual design document](docs/DESIGN.md) for the agreed style, generated artwork, and implementation details. For continuing work, see the [project handoff](docs/HANDOFF.md) and [reusable prompt](docs/NEXT_SESSION_PROMPT.md).

## Install

1. Open Chrome and visit `chrome://extensions`.
2. Turn on **Developer mode**, choose **Load unpacked**, and select this project folder (the folder containing `manifest.json`).
3. Pin Do or Dies to the toolbar if you like. Its popup opens only when you click the extension icon. Open the popup to adjust settings.

Chrome asks for access to HTTP(S) sites and tabs so the extension can track tab visits, display ghost effects, and list titles. Data remains local. Settings are stored in `chrome.storage.local`; ghost state is in `chrome.storage.session`, which survives service-worker suspension and is cleared on browser restart. This is not cross-device sync.

## Try it

1. In the popup set **Time before haunting** to `0.1` minutes (six seconds) and save. Open two ordinary HTTP(S) pages, then switch between them. The inactive one becomes a ghost after the threshold and the next check, usually within 30 seconds; open the popup to see the graveyard and count. Select a graveyard entry to return to that exact tab; it remains haunted. The graveyard list scrolls independently when it is long.
2. Press **Option+R** on a selected tab to revive it. The fairy and a short tone appear when available; the ghost and its favicon indicator disappear. Simply clicking the tab or page does not revive it.
3. Press **Option+D** to summon the Reaper and close the selected tab, even if it is not haunted. There is no confirmation. If the visual cannot run, Chrome closes the tab immediately. Otherwise it closes after approximately 1.2 seconds.
4. Pin a tab and leave it inactive: it should not ghost. Pinning a haunted tab removes its haunting.
5. Select an ordinary tab, then switch to another application or minimize Chrome. When Chrome loses focus, the selected tab starts aging. Return after the threshold and next check: if it was ghosted while away it remains so. Returning before it ghosts counts as a visit.
6. Change the style, smoke, or saturation and save. Moving the smoke and saturation sliders previews the effect on the popup background. Save to apply it to existing ghost scenes and keep it after reopening. Existing ghost scenes update; close and reopen the popup to check persistence. Saturation 100% means no desaturation; smoke 0% removes fog.
7. Quit Chrome completely and reopen it: ghost state starts fresh; settings remain. A service-worker suspension alone does not reset the session.
8. Open `chrome://extensions`, the Chrome Web Store, or another restricted page: Chrome prevents injected effects there. Restricted pages are not counted in the graveyard. Shortcuts can still close a selected restricted tab if Chrome delivers them; revival has no visible effect there.

In `chrome://extensions/shortcuts`, assign alternatives if macOS, Chrome, or another extension takes Option+R or Option+D. Chrome may leave a conflicting suggested shortcut unassigned. On non-Mac keyboards these are Alt+R and Alt+D. Commands run on the selected tab in the last focused Chrome window; Chrome may not deliver them while another app has focus.

## Effects and limitations

- Three hours is the default. The inactivity clock starts when a tab stops being the selected tab in the focused Chrome window. On installation or browser restart, existing background tabs start a fresh clock; their past visit times are not reconstructed. A 30-second alarm and service-worker scheduling mean ghosting can be delayed, particularly while Chrome or the computer sleeps.
- Ordinary HTTP(S) pages are eligible, including email, music, and dashboards; pinned and non-HTTP(S) tabs are not. Some HTTP(S) pages (including the Chrome Web Store and browser-protected pages) may appear in the graveyard but refuse injection. Ghost state still works, but the visual, favicon, and sounds may be unavailable.
- This prototype uses locally generated emoji/CSS characters and synthesized tones. They are easy to replace after reviewing the prototype. Emoji rendering depends on the operating system. The popup offers three visual options: sheet, cat, and Scrooge-inspired hat. The popup, favicon attempt, and page scene use the same generated illustrations. The popup background is generated artwork.
- The page remains clickable: the overlay ignores pointer events. The page-wide saturation filter can affect rendering, stacking, or fixed-position elements on some sites; unusual site styles, fullscreen content, or a page's own scripts can interfere. Refreshing a page normally reapplies its ghost scene. Chrome's native tab header cannot be fogged or wobbled by an extension.
- The selected Sheet, Cat, or Scrooge artwork is attempted as a static favicon by adding a page icon. Websites and Chrome may override it, cache it, or refuse it. When revived the added icon is removed, but a site or Chrome may not restore its icon immediately. Native favicon animation is not reliable, so it is not promised.
- Animations last about 1.2 seconds and tones less than half a second. Autoplay restrictions, muted tabs, content script restrictions, and reduced-motion preferences may prevent sound or motion; actions still proceed. An extension worker interrupted during the short close delay may prevent that close; try the shortcut again. Closing tabs with unsaved data can trigger Chrome or the site's own prompts.
- Browser windows have focus; the operating system can report brief focus transitions. Chrome's session storage and alarms are best-effort mechanisms, not a precision timer.

## Logs and checks

Debug logging remains available through a previously saved setting; its popup control has been removed. Logs include timestamps and tab/window IDs, not page contents or URLs. Errors are also logged. For the service worker, open `chrome://extensions`, enable Developer mode, and click **service worker** under Do or Dies. For popup logs, right-click the popup and choose **Inspect**. For page-script logs, open that tab's Developer Tools and select the extension's content-script context in the Console. Page script playback failures are intentionally silent because browser autoplay restrictions are common. Chrome itself may include details in its own error messages.

Run `node --test tests/background.test.js` for a simulated Chrome integration check. Run `node --check background.js`, `node --check content.js`, and `node --check popup.js` for syntax checks. The simulated tests do not replace the manual Chrome checks above, especially for focus, permissions, real shortcuts, visuals and audio.

## Asset choices and credits

The prototype currently ships no downloaded third-party artwork or audio. The ghost styles and popup background use locally generated artwork. The fairy and Reaper still use system-rendered emoji, CSS animation and original synthesized tones; emoji appearance comes from the user's OS. The following CC0 options were selected for a future refinement after the prototype is seen, but could not be downloaded in this environment:

- Ghost: [Piskel cute ghost](https://opengameart.org/content/piskel-cute-ghost), PINKCANNON — cute pixel ghost with an animated face, CC0.
- Fairy: [Icy Tower Fairy Sprites](https://lpc.opengameart.org/content/icy-tower-fairy-sprites), surt — pixel fairy sprites, CC0.
- Reaper: [Animated Creepy Ghost Sprite](https://opengameart.org/content/animated-creepy-ghost-sprite), ZaninDevelopers — a hooded ghost with idle and flight animations, CC0.
- Fairy sound: [Cure Magic](https://opengameart.org/content/cure-magic), Someoneman — healing spell sounds, CC0.
- Reaper sound: [3 dark magic spells](https://opengameart.org/content/3-dark-magic-spells), qubodup — synthesized dark spell sounds, CC0.

These source pages state CC0; attribution is not required, but the creators are credited above. These are proposed selections, not bundled or used. Access to the asset host was blocked during implementation, so the exact files and playback could not be verified. The built-in visuals and sounds remain the practical fallback until the selected files can be obtained and reviewed.

The graveyard’s **Kill all** button asks for confirmation before closing the listed haunted tabs. Tabs that are no longer haunted or eligible are skipped; unsaved changes in closed tabs may be lost.

# chrome-tab-reaper
