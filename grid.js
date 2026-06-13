const LLM_CONFIG = {
  chatgpt:    { name: 'ChatGPT',      url: 'https://chatgpt.com' },
  claude:     { name: 'Claude',       url: 'https://claude.ai' },
  gemini:     { name: 'Gemini',       url: 'https://gemini.google.com/app' },
  deepseek:   { name: 'DeepSeek',     url: 'https://chat.deepseek.com' },
  grok:       { name: 'Grok',         url: 'https://grok.com' },
  qwen:       { name: 'Qwen',         url: 'https://chat.qwen.ai' },
  copilot:    { name: 'Copilot',      url: 'https://copilot.microsoft.com' },
  meta:       { name: 'Meta AI',      url: 'https://meta.ai' },
  mistral:    { name: 'Mistral',      url: 'https://chat.mistral.ai/chat' },
  zchat:      { name: 'Z.Chat',       url: 'https://chat.z.ai' },
  yi:         { name: 'Yi',           url: 'https://chat.01.ai' },
  kimi:       { name: 'Kimi',         url: 'https://kimi.moonshot.cn' },
  minimax:    { name: 'MiniMax',      url: 'https://chat.minimax.io' },
  chatglm:    { name: 'ChatGLM',      url: 'https://chatglm.cn' },
  doubao:     { name: 'Doubao',       url: 'https://www.doubao.com/chat' },
  xiaomi:     { name: 'Xiaomi MiMo',  url: 'https://mimo.xiaomi.com' },
  coral:      { name: 'Cohere Coral', url: 'https://coral.cohere.com' },
  phind:      { name: 'Phind',        url: 'https://www.phind.com' },
  huggingchat:{ name: 'HuggingChat',  url: 'https://huggingface.co/chat' },
  deepinfra:  { name: 'DeepInfra',    url: 'https://chat.deepinfra.com' },
  pi:         { name: 'Pi',           url: 'https://pi.ai/talk' },
  character:  { name: 'Character.AI', url: 'https://character.ai' },
  groq:       { name: 'Groq',         url: 'https://groq.com' },
  you:        { name: 'You.com',      url: 'https://you.com/chat' },
  poe:        { name: 'Poe',          url: 'https://poe.com' },
  openrouter: { name: 'OpenRouter',   url: 'https://openrouter.ai/chat' }
}

const grid = document.getElementById('grid')
const promptInput = document.getElementById('prompt-input')
const sendBtn = document.getElementById('send-btn')
const newConvBtn = document.getElementById('new-conversation')
const statusBar = document.getElementById('status-bar')
const llmToggle = document.getElementById('llm-toggle')
const llmMenu = document.getElementById('llm-menu')
const llmCount = document.getElementById('llm-count')
const llmCheckboxes = document.querySelectorAll('#llm-menu input[type="checkbox"]')

let savedOrder = []

function getSelectedLLMs() {
  return Array.from(llmCheckboxes).filter(cb => cb.checked).map(cb => cb.value)
}

function updateCount() {
  const count = getSelectedLLMs().length
  const total = llmCheckboxes.length
  llmCount.textContent = `${count}/${total} LLM${count !== 1 ? 's' : ''}`
}

function setStatus(msg) {
  statusBar.textContent = msg
}

function openLoginTab(url) {
  chrome.tabs.create({ url, active: true })
}

// === Persist ===
function saveSelection(selected) {
  chrome.storage.local.set({ selectedLLMs: selected, updatedAt: Date.now() })
}

function loadSelection(callback) {
  chrome.storage.local.get('selectedLLMs', (result) => {
    callback(result.selectedLLMs || null)
  })
}

function syncOrder() {
  savedOrder = Array.from(grid.querySelectorAll('.frame')).map(f => f.dataset.llm)
}

function applyOrder() {
  const allKeys = Array.from(grid.querySelectorAll('.frame')).map(f => f.dataset.llm)
  allKeys.forEach(key => {
    const f = grid.querySelector(`.frame[data-llm="${key}"]`)
    if (f) f.style.order = savedOrder.indexOf(key)
  })
}

function saveOrder() {
  chrome.storage.local.set({ gridOrder: savedOrder })
}

// === Drag & Drop ===
let dragSrcKey = null

function initDragDrop() {
  function disableIframes() {
    grid.querySelectorAll('iframe').forEach(f => { f.style.pointerEvents = 'none' })
  }
  function enableIframes() {
    grid.querySelectorAll('iframe').forEach(f => { f.style.pointerEvents = '' })
  }

  grid.addEventListener('dragstart', (e) => {
    const frame = e.target.closest('.frame')
    if (!frame || e.target.closest('.frame-btn')) return
    dragSrcKey = frame.dataset.llm
    frame.classList.add('dragging')
    e.dataTransfer.effectAllowed = 'move'
    e.dataTransfer.setData('text/plain', dragSrcKey)
    disableIframes()
  })

  grid.addEventListener('dragover', (e) => {
    e.preventDefault()
    if (!dragSrcKey) return
    const target = e.target.closest('.frame')
    if (!target) return
    if (target.dataset.llm === dragSrcKey) return
    e.dataTransfer.dropEffect = 'move'

    const rect = target.getBoundingClientRect()
    const before = e.clientX < rect.left + rect.width / 2

    grid.querySelectorAll('.frame').forEach(f => {
      f.classList.remove('drag-over-left', 'drag-over-right')
    })
    target.classList.add(before ? 'drag-over-left' : 'drag-over-right')
  })

  grid.addEventListener('dragleave', () => {
    grid.querySelectorAll('.frame').forEach(f => {
      f.classList.remove('drag-over-left', 'drag-over-right')
    })
  })

  grid.addEventListener('drop', (e) => {
    e.preventDefault()
    enableIframes()
    grid.querySelectorAll('.frame').forEach(f => {
      f.classList.remove('drag-over-left', 'drag-over-right')
    })
    if (!dragSrcKey) return

    let target = e.target.closest('.frame')
    let before

    if (!target) {
      const frames = grid.querySelectorAll('.frame')
      if (frames.length === 0) return
      let nearest = frames[0], minDist = Infinity
      const cx = e.clientX
      for (const f of frames) {
        const r = f.getBoundingClientRect()
        const d = Math.abs(cx - (r.left + r.width / 2))
        if (d < minDist) { minDist = d; nearest = f }
      }
      target = nearest
      const r = target.getBoundingClientRect()
      before = e.clientX < r.left + r.width / 2
    } else {
      if (target.dataset.llm === dragSrcKey) return
      const r = target.getBoundingClientRect()
      before = e.clientX < r.left + r.width / 2
    }

    const dragKey = dragSrcKey
    const targetKey = target.dataset.llm
    savedOrder = savedOrder.filter(k => k !== dragKey)
    const insertAt = savedOrder.indexOf(targetKey) + (before ? 0 : 1)
    savedOrder.splice(insertAt, 0, dragKey)
    applyOrder()
    saveOrder()

    const dragging = grid.querySelector('.dragging')
    if (dragging) {
      dragging.classList.remove('drop-animate')
      void dragging.offsetWidth
      dragging.classList.add('drop-animate')
      setTimeout(() => dragging.classList.remove('drop-animate'), 500)
    }
  })

  grid.addEventListener('dragend', () => {
    enableIframes()
    grid.querySelectorAll('.frame').forEach(f => {
      f.classList.remove('dragging', 'drag-over-left', 'drag-over-right', 'drop-animate')
    })
    dragSrcKey = null
  })
}

// === Move buttons ===
function moveFrame(frame, dir) {
  const key = frame.dataset.llm
  let idx = savedOrder.indexOf(key)
  if (idx === -1) {
    syncOrder()
    idx = savedOrder.indexOf(key)
    if (idx === -1) return
  }
  const swapIdx = dir === 'left' ? idx - 1 : idx + 1
  if (swapIdx < 0 || swapIdx >= savedOrder.length) return

  ;[savedOrder[idx], savedOrder[swapIdx]] = [savedOrder[swapIdx], savedOrder[idx]]
  applyOrder()

  frame.classList.remove('drop-animate')
  void frame.offsetWidth
  frame.classList.add('drop-animate')
  setTimeout(() => frame.classList.remove('drop-animate'), 500)
  saveOrder()
}

function refreshFrame(frame) {
  const iframe = frame.querySelector('iframe')
  const key = frame.dataset.llm
  const config = LLM_CONFIG[key]
  if (iframe && config) {
    iframe.src = config.url
    frame.dataset.loginRequired = ''
    frame.querySelector('.login-overlay')?.classList.remove('visible')
  }
}

function createFrame(key) {
  const config = LLM_CONFIG[key]
  const frame = document.createElement('div')
  frame.className = 'frame'
  frame.dataset.llm = key
  frame.draggable = true

  const header = document.createElement('div')
  header.className = 'frame-header'
  header.innerHTML = `
    <svg class="drag-handle" width="10" height="14" viewBox="0 0 10 14" fill="currentColor"><circle cx="3" cy="2" r="1.2"/><circle cx="7" cy="2" r="1.2"/><circle cx="3" cy="6" r="1.2"/><circle cx="7" cy="6" r="1.2"/><circle cx="3" cy="10" r="1.2"/><circle cx="7" cy="10" r="1.2"/></svg>
    <button class="frame-btn move-left" title="Sang trái">
      <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><path d="m15 18-6-6 6-6"/></svg>
    </button>
    <span class="indicator" id="indicator-${key}"></span>
    ${config.name}
    <button class="frame-btn move-right" title="Sang phải">
      <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><path d="m9 18 6-6-6-6"/></svg>
    </button>
    <button class="frame-btn refresh-frame" title="Tải lại LLM này">
      <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M21 2v6h-6M3 12a9 9 0 0 1 15.36-5.64L21 8M3 22v-6h6M21 12a9 9 0 0 1-15.36 5.64L3 16"/></svg>
    </button>
    <button class="frame-btn open-tab" title="Mở trong tab mới">
      <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>
    </button>
    <button class="frame-btn close-frame" title="Xóa khỏi grid">
      <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><path d="M18 6 6 18M6 6l12 12"/></svg>
    </button>
  `
  frame.appendChild(header)

  header.querySelector('.move-left').addEventListener('click', (e) => {
    e.stopPropagation(); moveFrame(frame, 'left')
  })
  header.querySelector('.move-right').addEventListener('click', (e) => {
    e.stopPropagation(); moveFrame(frame, 'right')
  })
  header.querySelector('.refresh-frame').addEventListener('click', (e) => {
    e.stopPropagation(); refreshFrame(frame)
  })
  header.querySelector('.close-frame').addEventListener('click', (e) => {
    e.stopPropagation()
    const cb = document.querySelector(`#llm-menu input[value="${key}"]`)
    if (cb) {
      cb.checked = false
      cb.dispatchEvent(new Event('change', { bubbles: true }))
    }
  })
  header.querySelector('.open-tab').addEventListener('click', (e) => {
    e.stopPropagation()
    const url = frame.dataset.currentUrl || iframe.src
    chrome.tabs.create({ url })
  })

  const iframe = document.createElement('iframe')
  iframe.src = config.url
  iframe.setAttribute('loading', 'lazy')
  iframe.addEventListener('load', () => {
    const indicator = document.getElementById(`indicator-${key}`)
    if (indicator) indicator.className = 'indicator loaded'
  })
  frame.appendChild(iframe)

  const overlay = document.createElement('div')
  overlay.className = 'login-overlay'
  overlay.innerHTML = `
    <div class="login-card">
      <button class="login-close" title="Đóng">✕</button>
      <svg class="login-icon" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/><circle cx="12" cy="16" r="1"/><path d="M12 16v-2"/></svg>
      <p class="login-title">Chưa đăng nhập</p>
      <p class="login-desc">Vui lòng đăng nhập ${config.name} để sử dụng</p>
      <button class="login-btn">Mở tab đăng nhập</button>
      <button class="refresh-btn">Đã đăng nhập → Refresh</button>
    </div>
  `
  overlay.querySelector('.login-btn').addEventListener('click', () => {
    openLoginTab(config.url)
  })
  overlay.querySelector('.refresh-btn').addEventListener('click', () => {
    iframe.src = config.url
    overlay.classList.remove('visible')
  })
  overlay.querySelector('.login-close').addEventListener('click', () => {
    overlay.classList.remove('visible')
    frame.dataset.loginRequired = ''
  })
  frame.appendChild(overlay)

  return frame
}

function updateGrid() {
  const selected = getSelectedLLMs()
  const selectedSet = new Set(selected)
  const existing = {}

  Array.from(grid.querySelectorAll('.frame')).forEach(frame => {
    existing[frame.dataset.llm] = frame
  })

  Object.keys(existing).forEach(key => {
    if (!selectedSet.has(key)) {
      existing[key].remove()
      delete existing[key]
    }
  })

  const added = []
  selected.forEach(key => {
    if (!existing[key]) {
      grid.appendChild(createFrame(key))
      added.push(key)
    }
  })

  savedOrder = savedOrder.filter(k => selectedSet.has(k)).concat(added)
  applyOrder()
  saveOrder()

  updateCount()
  setStatus(selected.length > 0 ? `Đã tải ${selected.length} LLM${selected.length !== 1 ? 's' : ''}` : 'Chọn ít nhất 1 LLM')
}

function sendPrompt() {
  const prompt = promptInput.value.trim()
  if (!prompt) {
    setStatus('Nhập prompt trước khi gửi')
    return
  }

  const frames = grid.querySelectorAll('.frame')
  if (frames.length === 0) {
    setStatus('Chọn ít nhất 1 LLM')
    return
  }

  setStatus('Đang gửi prompt đến các LLM...')
  sendBtn.disabled = true

  frames.forEach(frame => {
    if (frame.dataset.loginRequired) return

    const key = frame.dataset.llm
    const indicator = document.getElementById(`indicator-${key}`)
    if (indicator) indicator.className = 'indicator sending'

    const iframe = frame.querySelector('iframe')
    if (iframe?.contentWindow) {
      try {
        iframe.contentWindow.postMessage({ action: 'FILL_PROMPT', prompt }, '*')
      } catch (e) {
        console.error('postMessage error:', e)
      }
    }
  })

  promptInput.value = ''
  promptInput.focus()

  setTimeout(() => {
    sendBtn.disabled = false
    setStatus(`Đã gửi đến ${frames.length} LLM${frames.length !== 1 ? 's' : ''}`)
  }, 500)
}

function newConversation() {
  grid.querySelectorAll('.frame').forEach(frame => {
    const key = frame.dataset.llm
    const config = LLM_CONFIG[key]
    if (config) {
      frame.querySelector('iframe').src = config.url
      frame.dataset.loginRequired = ''
      frame.querySelector('.login-overlay')?.classList.remove('visible')
    }
  })
  setStatus('Đã tạo conversation mới')
}

// Listen for FRAME_STATUS from iframe content scripts
window.addEventListener('message', (event) => {
  if (event.data?.action === 'FRAME_STATUS') {
    const iframe = Array.from(grid.querySelectorAll('iframe'))
      .find(f => f.contentWindow === event.source)
    if (!iframe) return

    const frame = iframe.closest('.frame')
    if (!frame) return

    if (event.data.url) {
      frame.dataset.currentUrl = event.data.url
    }

    const overlay = frame.querySelector('.login-overlay')
    if (!overlay) return

    if (event.data.status === 'login_required') {
      frame.dataset.loginRequired = 'true'
      overlay.classList.add('visible')
    } else {
      frame.dataset.loginRequired = ''
      overlay.classList.remove('visible')
    }
  }
})

// Dropdown toggle
llmToggle.addEventListener('click', (e) => {
  e.stopPropagation()
  llmMenu.classList.toggle('open')
  llmToggle.classList.toggle('open')
})

document.addEventListener('click', (e) => {
  if (!llmToggle.contains(e.target) && !llmMenu.contains(e.target)) {
    llmMenu.classList.remove('open')
    llmToggle.classList.remove('open')
  }
})

llmMenu.querySelectorAll('.dropdown-item').forEach(item => {
  item.addEventListener('click', (e) => {
    if (e.target.tagName !== 'INPUT') {
      const cb = item.querySelector('input[type="checkbox"]')
      if (cb) {
        cb.checked = !cb.checked
        cb.dispatchEvent(new Event('change', { bubbles: true }))
      }
    }
  })
})

llmCheckboxes.forEach(cb => {
  cb.addEventListener('change', () => {
    saveSelection(getSelectedLLMs())
    updateGrid()
  })
})

sendBtn.addEventListener('click', sendPrompt)

promptInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault()
    sendPrompt()
  }
})

newConvBtn.addEventListener('click', newConversation)

initDragDrop()

// Init
chrome.storage.local.get('gridOrder', (result) => {
  savedOrder = result.gridOrder || []
  loadSelection((selected) => {
    if (selected && selected.length > 0) {
      llmCheckboxes.forEach(cb => {
        cb.checked = selected.includes(cb.value)
      })
    }
    updateGrid()
  })
})
