<div align="center">

<img src="assets/icons/gate-128.png" alt="An engraved golden graveyard gate beneath a crescent moon" width="112">

# Do or Dies
### Ghosts, Tabs & Afterlives

*For the tabs you meant to come back to.*

A little moonlit graveyard for Chrome: neglected tabs become ghosts, a fairy can bring them back, and the Reaper is always one shortcut away.

</div>

---

## Welcome to the graveyard

You open a tab for later. Then another. Eventually, they begin to haunt you.

**Do or Dies** is a personal-use Chrome extension that gives inactive tabs a playful afterlife. Choose a ghostly visitor, set the atmosphere, and see your haunted tabs gathered in a graveyard of their own.

![The approved storybook direction for Do or Dies](docs/design/approved-direction.png)

*The image above is the approved visual direction; the live popup is an HTML and CSS interpretation of it.*

### Your ghostly companions

- **Sheet** — a classic little spirit in ivory folds.
- **Cat** — a watchful feline drawn in antique gold.
- **Scrooge** — a Victorian top hat with a theatrical streak.

The visitor you choose appears across haunted pages in a subtle, static pattern. Smoke and saturation add atmosphere, while the page remains usable underneath.

## Enter the gates

No build step, account, or framework is needed.

1. Open Google Chrome and go to `chrome://extensions`.
2. Turn on **Developer mode**.
3. Select **Load unpacked** and choose this project folder—the one containing `manifest.json`.
4. Pin **Do or Dies** to your toolbar, then select the golden gate to open the popup.

The extension asks for tab access and access to HTTP and HTTPS sites to track inactivity, list haunted tabs, and add page effects. Settings are stored locally; ghost state is held in Chrome session storage. Neither is synced between devices.

## A tab’s afterlife

A tab becomes eligible for haunting after it has been inactive for the time you set. The default is **180 minutes**. Pinned tabs and non-HTTP(S) pages are excluded; pinning a haunted tab clears its haunting.

Open the popup to visit **The Graveyard**, where haunted tabs are listed by title and site. Select an entry to return to that exact tab—it stays haunted until you revive it. Long lists scroll within the graveyard, leaving the settings in place.

| Action | Shortcut | What happens |
| --- | --- | --- |
| Summon the fairy | **Option + R** | Revive the selected haunted tab. |
| Summon the Reaper | **Option + D** | Close the selected tab, even if it isn’t haunted. |

On non-Mac keyboards, the suggested keys are **Alt + R** and **Alt + D**. Chrome, your system, or another extension may already use a shortcut; change it at `chrome://extensions/shortcuts` if needed. Option + D closes without an extension confirmation, so take care with unsaved work.

Want to clear the whole graveyard? Select the **💀🗡️** button beside **Kill all**. A confirmation shows how many listed tabs are about to close. Tabs that are no longer haunted or eligible are skipped.

## Set the mood

In **Haunting settings**, choose when tabs become haunted and select Sheet, Cat, or Scrooge.

- **Smoke** controls the fog over haunted pages. At 0%, the fog disappears.
- **Saturation** controls page color. At 0%, the page is grayscale; at 100%, it retains its usual saturation.
- Moving either slider previews the effect on the popup background. Select **Save settings** to keep the values and apply them to existing haunted scenes.

For a quick trial, set the threshold to **0.1 minutes** (six seconds), save, and leave an ordinary website tab inactive. Chrome checks on an approximately 30-second alarm, although returning to a tab after its threshold can also trigger haunting. Timing is subject to Chrome’s scheduling and throttling.

## A few earthly limitations

Chrome and websites have the final say over what an extension can display:

- Some protected or restricted pages cannot show injected scenes, even when a tab appears in the graveyard. Chrome’s own pages and non-HTTP(S) pages are excluded from haunting.
- The selected visitor is also attempted as a favicon, but a site’s security policy, its own scripts, or Chrome’s icon handling may prevent or override it. The extension cannot reshape or animate Chrome’s native tab header.
- The fog and visitors ignore pointer events. The saturation filter can still affect how some sites render or stack elements, and fullscreen content or site-specific behavior can interfere with effects.
- Fairy and Reaper visuals use system emoji and brief animation; their tones are synthesized. Autoplay settings, muted tabs, restricted pages, or reduced-motion preferences can limit sound or motion.
- Settings persist locally. Ghost state survives service-worker suspension, but is intended to start fresh when the browser restarts. Chrome alarms and focus events are not precision timers.

## Behind the curtain

The extension uses **Manifest V3**, vanilla JavaScript, HTML, and CSS. The popup artwork, gate icon, and visitor illustrations were generated for this project. The fairy and Reaper currently use system emoji and synthesized tones.

```text
manifest.json       Extension configuration and shortcuts
background.js       Inactivity, ghost state, commands, and settings
content.js / .css   Haunted-page scenes and favicon attempt
popup.html / .css / .js
                    Graveyard and settings interface
assets/             Storybook artwork and extension icons
tests/              Simulated background and page-scene tests
```

Run the automated checks from the project folder:

```sh
node --test tests/*.test.js
node --check background.js
node --check content.js
node --check popup.js
```

The tests simulate Chrome APIs; they do not replace checking visuals, shortcuts, timing, sound, or restricted pages in real Chrome. Design decisions and the current QA handoff are kept in the local `docs/` folder.

---

<div align="center">

*Leave a tab too long, and it might just come back to haunt you.*

</div>
