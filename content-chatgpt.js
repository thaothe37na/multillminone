(function () {
  function fillAndSend(prompt) {
    const editor = document.querySelector('#prompt-textarea')
    if (!editor) return false

    editor.focus()

    const sel = window.getSelection()
    const range = document.createRange()
    range.selectNodeContents(editor)
    sel.removeAllRanges()
    sel.addRange(range)

    document.execCommand('delete', false)
    document.execCommand('insertText', false, prompt)

    editor.dispatchEvent(new Event('input', { bubbles: true }))

    setTimeout(() => {
      editor.dispatchEvent(new KeyboardEvent('keydown', {
        key: 'Enter',
        code: 'Enter',
        keyCode: 13,
        which: 13,
        bubbles: true,
        cancelable: true
      }))
    }, 300)

    return true
  }

  function base64ToFile(dataUrl, fileName, mimeType) {
    const byteString = atob(dataUrl.split(',')[1] || dataUrl)
    const ab = new ArrayBuffer(byteString.length)
    const ia = new Uint8Array(ab)
    for (let i = 0; i < byteString.length; i++) {
      ia[i] = byteString.charCodeAt(i)
    }
    return new File([ab], fileName, { type: mimeType })
  }

  function uploadFileViaPaste(file) {
    const editor = document.querySelector('#prompt-textarea')
    if (!editor) return false
    editor.focus()
    const dt = new DataTransfer()
    dt.items.add(file)
    const pasteEvent = new ClipboardEvent('paste', {
      clipboardData: dt,
      bubbles: true,
      cancelable: true
    })
    editor.dispatchEvent(pasteEvent)
    return true
  }

  async function uploadFileViaMenu(file) {
    document.querySelectorAll('input[type="file"]').forEach(el => el.dataset.prism = '1')
    const plusBtn = document.querySelector('#composer-plus-btn, [data-testid="composer-plus-btn"]')
    if (!plusBtn) return false
    plusBtn.click()
    await new Promise(r => setTimeout(r, 400))

    const menuItems = document.querySelectorAll('[role="menuitem"]')
    let targetItem = null
    for (const item of menuItems) {
      const text = item.textContent.toLowerCase()
      if (text.includes('photo') || text.includes('file')) {
        targetItem = item
        break
      }
    }
    if (!targetItem) return false
    targetItem.click()
    await new Promise(r => setTimeout(r, 300))

    const fileInput = document.querySelector('input[type="file"]:not([data-prism])')
    if (!fileInput) return false
    fileInput.dataset.prism = '1'

    const dt = new DataTransfer()
    dt.items.add(file)
    try {
      const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'files').set
      setter.call(fileInput, dt.files)
      fileInput.dispatchEvent(new Event('change', { bubbles: true }))
      return true
    } catch (e) {
      console.error('Prism file upload error:', e)
      return false
    }
  }

  async function uploadFile(fileData) {
    const file = base64ToFile(fileData.data, fileData.name, fileData.mimeType)
    if (fileData.mimeType.startsWith('image/')) {
      uploadFileViaPaste(file)
      return
    }
    const uploaded = await uploadFileViaMenu(file)
    if (!uploaded) uploadFileViaPaste(file)
  }

  window.addEventListener('message', async (event) => {
    if (event.source !== window.parent && event.source !== window) return
    if (event.data?.action === 'FILL_PROMPT') {
      if (event.data?.files && event.data.files.length > 0) {
        for (const fileData of event.data.files) {
          await uploadFile(fileData)
          await new Promise(r => setTimeout(r, 200))
        }
      }
      if (event.data?.prompt) {
        if (!fillAndSend(event.data.prompt)) {
          const observer = new MutationObserver(() => {
            if (fillAndSend(event.data.prompt)) observer.disconnect()
          })
          observer.observe(document.body, { childList: true, subtree: true })
          setTimeout(() => observer.disconnect(), 10000)
        }
      }
    }
  })

  parent.postMessage({ action: 'FRAME_STATUS', url: location.href }, '*')
})()
