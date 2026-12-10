const form = document.getElementById('form')
const message = document.querySelector('.app__message')
const modalWindow = document.querySelector('.js-modal')
const modalBody = document.querySelector('.js-modal-body')
const qrCodeContainer = document.getElementById('qr-code-container')
const qrCodeButton = document.querySelector('.js-modal-qr')
const btnScreen = document.querySelector('.js-button-screen')

// MODAL ------------------------------------------------------
const modalHandler = () => {
	if (!modalWindow) return

	closeModal(modalWindow)
	buttonSwitch(modalWindow)
	fullscreen()
	fontSizeChanger(modalBody)
}

const openModal = (modalWindow, value) => {
	const modalBody = modalWindow.querySelector('.js-modal-body')

	modalBody.textContent = value
	modalWindow.classList.add('is-visible')
	modalWindow.focus()
}

// Shared by the close button and ESC: hide the modal and drop the QR state
const hideModal = () => {
	modalWindow.classList.remove('is-visible')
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
					new QRCode(qrCodeContainer, e.currentTarget.dataset.value)

				} else {
					qrCodeContainer.innerHTML = ""

				}
			}

			if (e.currentTarget.classList.contains("js-modal-lights")) {
				modalWindow.classList.toggle('lights-on')
			}
		})
	})
}

const toggleFullScreen = () => {
	// Thanks https://web.dev/native-hardware-fullscreen/
	const doc = window.document;
	const docEl = doc.documentElement;

	const requestFullScreen =
		docEl.requestFullscreen ||
		docEl.mozRequestFullScreen ||
		docEl.webkitRequestFullScreen ||
		docEl.msRequestFullscreen;

	const cancelFullScreen =
		doc.exitFullscreen ||
		doc.mozCancelFullScreen ||
		doc.webkitExitFullscreen ||
		doc.msExitFullscreen;

	if (
		!doc.fullscreenElement &&
		!doc.mozFullScreenElement &&
		!doc.webkitFullscreenElement &&
		!doc.msFullscreenElement
	) {
		requestFullScreen.call(docEl);

	} else {
		cancelFullScreen.call(doc);

	}
}

const fullscreen = () => {
	const fullscreenButton = document.querySelector('.js-modal-fullscreen')

	fullscreenButton.addEventListener('click', () => {
		fullscreenButton.classList.toggle('is-active')

		toggleFullScreen()
	})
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
const clearTextarea = (textarea) => {
	textarea.value = ""
}

const onLoadFocus = (textarea) => {
	textarea.focus()
}

if (form) {
	const textarea = document.getElementById('text')
	const btnClear = document.querySelector('.js-button-clear')
	const maxChars = Number(form.dataset.length)

	textarea.addEventListener('input', () => {
		btnScreen.disabled = !textarea.value
		btnClear.disabled = !textarea.value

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

		qrCodeButton.setAttribute("data-value", textarea.value)
		openModal(modalWindow, textarea.value)
	})

	btnClear.addEventListener('click', () => {
		clearTextarea(textarea)
	})

	btnScreen.disabled = !textarea.value
	btnClear.disabled = !textarea.value

	onLoadFocus(textarea)
	modalHandler()
}

// SERVICE WORKER ---------------------------------------------
// The worker itself lives in ./sw.js.

const updateBanner = document.querySelector('.js-update-banner')
const versionEl = document.querySelector('.js-version')

function showUpdateBanner() {
	updateBanner.classList.add('is-visible')
}

function hideUpdateBanner() {
	updateBanner.classList.remove('is-visible')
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

document.querySelector('.js-update-reload').addEventListener('click', applyUpdate)

// Footer version - read from sw.js so the number lives in one
// place; the static fallback stays when it can't be read (e.g. offline, file:// dev).
fetch('sw.js')
	.then((r) => (r.ok ? r.text() : Promise.reject()))
	.then((t) => {
		const m = t.match(/CACHE_VERSION\s*=\s*'([^']+)'/)
		if (m) versionEl.textContent = m[1]
	})
	.catch(() => {})
