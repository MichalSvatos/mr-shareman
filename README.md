# Mr. Shareman
***
Ever handed someone your email and watched them type it in, character by character, probably getting it wrong?

**Now there's an app for that :)** I coded and designed Mr. Shareman - a simple web app that shows your text big and readable on your screen. QR codes included.

[michalsvatos.github.io/mr-shareman](https://michalsvatos.github.io/mr-shareman)

[![gh-preview-mr-shareman.pnp](./images/meta/gh-preview-mr-shareman.png)](https://michalsvatos.github.io/mr-shareman)

## Changelog
### v1.6.5
- NEW - sync-distortion line effect
- NEW - OG image
- CSS tiny refactor
- README update

### v1.6.4
- NEW - share or download the QR code from the modal
- FIX - QR panel no longer clips the modal buttons on notched screens

### v1.6.3
- NEW - CRT off animation for the modal window

### v1.6.2
- FIX - clear button now resets MEM readout and disabled states
- FIX - QR button no longer sticks on very long text

### v1.6.1
- NEW - pip-boy readouts: MEM size words, modal SIGNAL state, CRT power-on

### v1.6.0
- NEW - recent messages: last 5 shared texts (localStorage, per-device)

### v1.5.4
- FIX - proper multi-line support in the modal
- FIX - footer behavior (flex)
- UX - bigger `font-size`

### v1.5.3
- FIX - moved SW registration to the top of app.js so a page-level JS error can no longer kill the update banner

### v1.5.2
- FIX - fullscreen button removed since the app is already fullscreen

### v1.5.1
- FIX - PWA true fullscreen

### v1.5.0
- NEW - new service worker (caching, "new update available" banner, proper PWA install)
- NEW - OG:data
- NEW - various copy
- NEW - dynamic version in the footer
- NEW - disabled button states
- FIX - self-host **qrcodejs** (rawgit CDN shut down); QR code now works offline
- FIX - single source of truth for the `font-size`
- FIX - consistent close behavior new `hideModal()` (hide modal + clear QR code + unlight QR button)
- FIX - modal has propper attributes `role="dialog" aria-modal="true" aria-label="Shared text" tabindex="-1"`
- FIX - modal `font-weight` (600 -> 700)

### v1.4.1
- NEW - Open Graph

### v1.4.0
- FIX - `manifest.json` (colors, orientation, id, 512x512 icon) (thx [@madcampos](https://github.com/madcampos) for the tips)
- NEW - 140-character limit removed; a notification is shown when exceeded; font size set to 80%
- NEW - description
- NEW - app screenshots
- NEW - version number in the footer

### v1.3.2
- FIX - Service Worker fail

### v1.3.1
- FIX - manifest confusion resolved

### v1.3.0
- User input sanitation (I cannot believe that I didn't implement that! 🤦)

#### v1.2.2
- FIX - iOS because Safari is apparently the new IE

#### v1.2.1
- FIX - QR code image size tweak

#### v1.2.0
- NEW - Generate QR code - thx [davidshimjs/qrcodejs](https://github.com/davidshimjs/qrcodejs)

#### v1.1.1
- FIX - `a` --> `button`, focus state

#### v1.1.0
- Added font resize
- Changed scrollbar color

#### v1.0.2
- Added functionality to close modal on ESC

#### v1.0.1
- First version with basic functionality
- Some bugfixes and tweaks included

## Like my work?️
Just **spread the word**. But if you feel like it, any donations are highly appreciated ❤️!

#### Monero
![Monero QR code](https://github.com/MichalSvatos/pi-hole-star-trek-picard/raw/main/imgs/qr-monero.png)
`82cdV2a1RU34pnv7x4tQtV4pTv1wgM5DjFEM1SQz8keF2z6ZidSbpNq51p8S3NMdYwh5PecSRBuSkAthbEmJUisoHVj6W8o`

#### Ko-fi
[![ko-fi](https://ko-fi.com/img/githubbutton_sm.svg)](https://ko-fi.com/N4N01UB2M9)
