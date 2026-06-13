(function () {
  const SELECTORS = [
    'textarea[placeholder*="Ask" i]',
    'textarea[placeholder*="Message" i]',
    'textarea[placeholder*="Type" i]',
    'textarea:not([type="hidden"])',
    'div[contenteditable="true"][role="textbox"]',
    'div[contenteditable="true"]:not([style*="display:none"]):not([style*="display: none"])'
  ]

  function findEditor() {
    for (const sel of SELECTORS) {
      const el = document.querySelector(sel)
      if (el && el.offsetParent !== null) return el
    }
    for (const sel of SELECTORS) {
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

  let loginStatusTimer = null

  function reportLoginStatus() {
    const url = location.href
    const title = document.title
    const loginLinks = document.querySelectorAll('[href*="/login"]:not([href*="/login/help"]):not([href*="/login/faq"]), [href*="/signin"]:not([href*="/signin/help"])')
    const hasLoginForm = !!document.querySelector('input[type="email"], input[type="password"], input[name="email"], input[name="password"]')
    const hasSignOut = Array.from(document.querySelectorAll('button, a, [role="button"]'))
      .some(el => {
        if (el.offsetParent === null) return false
        return /(sign\s*out|log\s*out|đăng\s*xuất)/i.test(el.textContent.trim().toLowerCase())
      })
    const hasLoginText = Array.from(document.querySelectorAll('button, a, [role="button"], [role="link"], span, div, [class*="login"], [class*="sign"], [class*="auth"]'))
      .some(el => {
        if (el.offsetParent === null) return false
        const text = el.textContent.trim().toLowerCase()
        return /(log\s*in|sign\s*in|sign\s*up|đăng\s*nhập|đăng\s*k[íý])/i.test(text)
      })
    const hasLoginTextVisible = hasLoginText && !hasSignOut
    const needsLogin = /\/login|\/signin|accounts\.google/i.test(url) ||
      /log\s*in|sign\s*in/i.test(title) ||
      (loginLinks.length > 0 && !hasSignOut) ||
      hasLoginForm ||
      hasLoginTextVisible
    parent.postMessage({ action: 'FRAME_STATUS', status: needsLogin ? 'login_required' : 'ready', url: location.href }, '*')
  }
  setTimeout(reportLoginStatus, 3000)
  window.addEventListener('popstate', reportLoginStatus)

  let lastUrl = location.href
  const mo = new MutationObserver(() => {
    if (location.href !== lastUrl) {
      lastUrl = location.href
      clearTimeout(loginStatusTimer)
      loginStatusTimer = setTimeout(reportLoginStatus, 1500)
    } else {
      clearTimeout(loginStatusTimer)
      loginStatusTimer = setTimeout(reportLoginStatus, 2000)
    }
  })
  mo.observe(document.body, { childList: true, subtree: true })
  setTimeout(() => mo.disconnect(), 30000)
})()
