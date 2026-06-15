(function () {
  function findEditor() {
    const container = document.querySelector('[data-testid="chat-input"]')
    if (!container) return null
    const proseMirror = container.querySelector('.ProseMirror')
    return proseMirror || container
  }

  function fillAndSend(prompt) {
    const editor = findEditor()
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
      const sendBtn = document.querySelector('button[aria-label="Send message"]')
      if (sendBtn && !sendBtn.disabled) {
        sendBtn.click()
      } else {
        const opts = { key: 'Enter', code: 'Enter', keyCode: 13, which: 13, bubbles: true, cancelable: true, composed: true }
        editor.dispatchEvent(new KeyboardEvent('keydown', opts))
        editor.dispatchEvent(new KeyboardEvent('keypress', opts))
        editor.dispatchEvent(new KeyboardEvent('keyup', opts))
      }
    }, 500)

    return true
  }

  window.addEventListener('message', (event) => {
    if (event.data?.action === 'FILL_PROMPT' && event.data?.prompt) {
      if (!fillAndSend(event.data.prompt)) {
        const observer = new MutationObserver(() => {
          if (fillAndSend(event.data.prompt)) observer.disconnect()
        })
        observer.observe(document.body, { childList: true, subtree: true })
        setTimeout(() => observer.disconnect(), 10000)
      }
    }
  })

  parent.postMessage({ action: 'FRAME_STATUS', url: location.href }, '*')
})()

