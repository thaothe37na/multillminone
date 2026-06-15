(function () {
  function findEditor() {
    const selectors = [
      'div[contenteditable="true"][aria-label="Ask Grok anything"]',
      'div[contenteditable="true"][role="textbox"]',
      'div[data-testid="chat-input"] div[contenteditable="true"]',
      'div.ProseMirror',
      'textarea',
      'div[contenteditable="true"]'
    ]
    for (const sel of selectors) {
      const el = document.querySelector(sel)
      if (el) return el
    }
    return null
  }

  function fillAndSend(prompt) {
    const editor = findEditor()
    if (!editor) return false

    editor.focus()

    if (editor.tagName === 'TEXTAREA') {
      editor.value = prompt
      editor.dispatchEvent(new Event('input', { bubbles: true }))
    } else {
      const sel = window.getSelection()
      const range = document.createRange()
      range.selectNodeContents(editor)
      sel.removeAllRanges()
      sel.addRange(range)
      document.execCommand('delete', false)
      document.execCommand('insertText', false, prompt)
      editor.dispatchEvent(new Event('input', { bubbles: true }))
    }

    setTimeout(() => {
      editor.dispatchEvent(new KeyboardEvent('keydown', {
        key: 'Enter', code: 'Enter', keyCode: 13, which: 13,
        bubbles: true, cancelable: true
      }))
      editor.dispatchEvent(new KeyboardEvent('keyup', {
        key: 'Enter', code: 'Enter', keyCode: 13, which: 13,
        bubbles: true, cancelable: true
      }))
    }, 300)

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

