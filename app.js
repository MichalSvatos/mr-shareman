// SERVICE WORKER ---------------------------------------------
// Deliberately first: registration and the banner must run before
// any app code that could throw, or a broken page can't update itself.
// The worker itself lives in ./sw.js.

const updateBanner = document.querySelector('.js-update-banner')
const versionEl = document.querySelector('.js-version')

function showUpdateBanner() {
	updateBanner.classList.add('is-visible')
}

// The user tapped Reload in the banner:
// let the waiting worker take over, then reload once it controls the page.
async function applyUpdate() {
	const reg = await navigator.serviceWorker.getRegistration()
	const waiting = reg && reg.waiting

	if (!waiting) {
		location.reload()
		return
	}

	waiting.postMessage('SKIP_WAITING')

	const reload = () => location.reload()
	navigator.serviceWorker.addEventListener('controllerchange', reload, { once: true })

	// Safety net in case controllerchange never fires
	setTimeout(reload, 3000)
}

async function registerSW() {
	if (!('serviceWorker' in navigator)) return

	let reg
	try {
		reg = await navigator.serviceWorker.register('./sw.js', { scope: './' })
	} catch (e) {
		console.log('SW registration failed', e)
		return
	}

	// A new worker arrives while this page is open -> it waits -> show the banner
	reg.addEventListener('updatefound', () => {
		const newWorker = reg.installing
		if (!newWorker) return

		const onInstalled = () => {
			if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
				showUpdateBanner()
			}
		}

		// The worker may already be installed by the time we listen
		onInstalled()
		newWorker.addEventListener('statechange', onInstalled)
	})

	// A newer version is already waiting when the page loads -> show the banner
	if (reg.waiting) {
		showUpdateBanner()
	}

	// A newer worker took control while this page was open
	// (e.g. the user reloaded in another tab).
	// oldValue guards against a plain first install (null -> new).
	navigator.serviceWorker.addEventListener('controllerchange', (e) => {
		if (e.oldValue && e.newValue && e.oldValue !== e.newValue) {
			showUpdateBanner()
		}
	})

	// Don't wait for the browser's periodic check
	reg.update()
}

window.addEventListener('load', () => {
	registerSW()
})

document.querySelector('.js-update-reload')?.addEventListener('click', applyUpdate)

// Footer version - read from sw.js so the number lives in one
// place; the static fallback stays when it can't be read (e.g. offline, file:// dev).
fetch('sw.js')
	.then((r) => (r.ok ? r.text() : Promise.reject()))
	.then((t) => {
		const m = t.match(/CACHE_VERSION\s*=\s*'([^']+)'/)
		if (m && versionEl) versionEl.textContent = m[1]
	})
	.catch(() => {})

const form = document.getElementById('form')
const message = document.querySelector('.app__message')
const modalWindow = document.querySelector('.js-modal')
const modalBody = document.querySelector('.js-modal-body')
const qrCodeContainer = document.getElementById('qr-code-container')
const qrCodeButton = document.querySelector('.js-modal-qr')
const btnScreen = document.querySelector('.js-button-screen')
const modalStatus = document.querySelector('.js-modal-status')
const shareButton = document.querySelector('.js-modal-share')
// share glyph differs per platform - not 100% accurate, good enough for an icon
const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
shareButton?.classList.add(isIOS ? 'is-ios' : 'is-android')

// MODAL ------------------------------------------------------
const SIGNAL_TEXT = '> SIGNAL: TEXT'
const SIGNAL_QR = '> SIGNAL: QR LOCKED'

const modalHandler = () => {
	if (!modalWindow) return

	closeModal(modalWindow)
	buttonSwitch(modalWindow)
	fontSizeChanger(modalBody)
	shareButton?.addEventListener('click', shareQR)
}

const openModal = (modalWindow, value) => {
	// cancel a power-off still in flight (reopened within 250ms of closing)
	modalWindow.classList.remove('is-closing')

	const modalBody = modalWindow.querySelector('.js-modal-body')

	modalBody.textContent = value
	modalWindow.classList.add('is-visible')
	modalWindow.focus()

	// a fresh open is always text-only (hideModal drops the QR)
	if (modalStatus) modalStatus.textContent = SIGNAL_TEXT
	if (shareButton) shareButton.disabled = true
}

// Shared by the close button and ESC: hide the modal and drop the QR state
const hideModal = () => {
	modalWindow.classList.add('is-closing')

	// hide for real once the CRT power-off has played (350ms > 200ms anim);
	// if we reopened mid-close, is-closing is gone and this no-ops
	setTimeout(() => {
		if (!modalWindow.classList.contains('is-closing')) return
		modalWindow.classList.remove('is-visible', 'is-closing')
	}, 300)

	qrCodeContainer.innerHTML = ""
	qrCodeButton.classList.remove("is-active")
	btnScreen.focus()
}

const closeModal = (modalWindow) => {
	const btnCloseModal = document.querySelector(".js-modal-close")

	btnCloseModal.addEventListener('click', (e) => {
		e.preventDefault()
		hideModal()
	})

	document.addEventListener('keydown', (event) => {
		if (event.key === 'Escape') {
			if (!modalWindow.classList.contains('is-visible')) return
			hideModal()
		}
	})
}

const buttonSwitch = (modalWindow) => {
	const switchButton = document.querySelectorAll('.js-modal-button-switch')

	switchButton.forEach(button => {
		button?.addEventListener('click', (e) => {
			button.classList.toggle('is-active')

			if (e.currentTarget.classList.contains("js-modal-qr")) {
				if (!qrCodeContainer) return

				if (qrCodeContainer.innerHTML === "") {
					try {
						new QRCode(qrCodeContainer, e.currentTarget.dataset.value)
					} catch (err) {
						// no QR fits more than ~1272 chars - the library throws, drop the toggle
						e.currentTarget.classList.remove('is-active')
					}
				} else {
					qrCodeContainer.innerHTML = ""

				}

				// derive from reality: is a QR actually on screen?
				if (modalStatus) {
					modalStatus.textContent = qrCodeContainer.innerHTML === "" ? SIGNAL_TEXT : SIGNAL_QR
				}

				if (shareButton) shareButton.disabled = qrCodeContainer.innerHTML === ""
			}

			if (e.currentTarget.classList.contains("js-modal-lights")) {
				modalWindow.classList.toggle('lights-on')
			}
		})
	})
}

// The library already painted the QR onto a canvas - read it back as a
// PNG and hand it to the native share sheet (or download it)
const shareQR = async () => {
	const canvas = qrCodeContainer?.querySelector('canvas')
	if (!canvas) return

	const url = canvas.toDataURL('image/png')
	const blob = await (await fetch(url)).blob()
	const file = new File([blob], 'qr.png', { type: 'image/png' })

	if (navigator.canShare?.({ files: [file] })) {
		navigator.share({ files: [file] }).catch(() => {})
	} else {
		const a = document.createElement('a')
		a.href = url
		a.download = 'qr.png'
		a.click()
	}
}

// Single source of truth for the modal font size:
// keeps data-font-size and the inline style in sync
const setFontSize = (modalBody, size) => {
	modalBody.dataset.fontSize = size
	modalBody.setAttribute("style", `font-size: ${size}%`)
}

const fontSizeChanger = (modalBody) => {
	const fontSizeButtons = document.querySelectorAll('.js-modal-font-size')
	const fontSizeIncrement = 10
	const fontSizeMax = 150
	const fontSizeMin = 50

	fontSizeButtons.forEach((button) => {
		button.addEventListener('click', () => {
			let fontSize = Number(modalBody.dataset.fontSize)

			if (button.dataset.fontSizeAction === 'increase') {
				if (fontSize >= fontSizeMax) return
				fontSize += fontSizeIncrement
			}

			if (button.dataset.fontSizeAction === 'decrease') {
				if (fontSize <= fontSizeMin) return
				fontSize -= fontSizeIncrement
			}

			setFontSize(modalBody, fontSize)
		})
	})
}

// FORM -------------------------------------------------------
// sets the value and fires input, so one handler keeps buttons, MEM
// and the warning in sync (assigning .value alone fires nothing)
const setFormValue = (textarea, value) => {
	textarea.value = value
	textarea.dispatchEvent(new Event('input'))
}

const onLoadFocus = (textarea) => {
	textarea.focus()
}

if (form) {
	const textarea = document.getElementById('text')
	const btnClear = document.querySelector('.js-button-clear')
	const formStatus = document.querySelector('.js-form-status')
	const maxChars = Number(form.dataset.length)

	// the readout comments on how much you're carrying
	const memWord = (len) => {
		if (len === 0) return 'fasting'
		if (len <= 30) return 'crumb'
		if (len <= 70) return 'snack'
		if (len <= 110) return 'lunch'
		if (len <= maxChars) return 'feast'
		return 'food-coma'
	}

	const updateFormStatus = () => {
		const len = textarea.value.length
		if (formStatus) formStatus.textContent = `MEM: ${len}/${maxChars} · ${memWord(len)}`
	}

	textarea.addEventListener('input', () => {
		btnScreen.disabled = !textarea.value
		btnClear.disabled = !textarea.value
		updateFormStatus()

		if (textarea.value.length > maxChars) {
			setFontSize(modalBody, 80)
			message.dataset.visibility = 'visible'

		} else {
			setFontSize(modalBody, 100)
			message.dataset.visibility = 'hidden'

		}
	})

	btnScreen.addEventListener('click', () => {
		if (!textarea.value) return

		recordRecent(textarea.value)
		qrCodeButton.setAttribute("data-value", textarea.value)
		openModal(modalWindow, textarea.value)
	})

	btnClear.addEventListener('click', () => {
		setFormValue(textarea, "")
	})

	btnScreen.disabled = !textarea.value
	btnClear.disabled = !textarea.value
	updateFormStatus()

	onLoadFocus(textarea)
	modalHandler()
}

// RECENT -----------------------------------------------------
// The last few shared messages, kept in localStorage so a
// repeated share (an email, a number, a code) is one tap away.
const RECENT_KEY = 'mr-shareman.recent'
const RECENT_MAX = 5
const recentWrap = document.querySelector('.js-recent')
const recentList = document.querySelector('.js-recent-list')

const loadRecents = () => {
	try {
		const list = JSON.parse(localStorage.getItem(RECENT_KEY) || '[]')
		return Array.isArray(list) ? list.filter((v) => typeof v === 'string' && v.trim()) : []
	} catch (e) {
		return []
	}
}

const saveRecents = (list) => {
	try {
		localStorage.setItem(RECENT_KEY, JSON.stringify(list))
	} catch (e) {
		// storage unavailable (private mode, blocked) - recents simply won't persist
	}
}

const recordRecent = (value) => {
	if (!value.trim()) return

	const list = loadRecents().filter((v) => v !== value)
	list.unshift(value)
	saveRecents(list.slice(0, RECENT_MAX))
	renderRecents()
}

const renderRecents = () => {
	if (!recentWrap || !recentList) return

	const list = loadRecents()
	recentWrap.hidden = list.length === 0
	recentList.innerHTML = ''

	list.forEach((value) => {
		const chip = document.createElement('div')
		chip.className = 'app__recent-chip'

		const fill = document.createElement('button')
		fill.type = 'button'
		fill.className = 'app__recent-chip-text'
		fill.textContent = value
		fill.title = value
		fill.addEventListener('click', () => {
			const textarea = document.getElementById('text')
			if (!textarea) return

			setFormValue(textarea, value)
			textarea.focus()
		})

		const remove = document.createElement('button')
		remove.type = 'button'
		remove.className = 'app__recent-chip-remove'
		remove.textContent = '✕'
		remove.setAttribute('aria-label', 'Remove recent message')
		remove.addEventListener('click', () => {
			saveRecents(loadRecents().filter((v) => v !== value))
			renderRecents()
		})

		chip.append(fill, remove)
		recentList.append(chip)
	})
}

if (recentWrap) {
	renderRecents()
}
