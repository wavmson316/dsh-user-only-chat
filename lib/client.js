/**
 * dsh-user-only-chat — client half.
 *
 * One icon at the right of the conversation header folds the chat down to the
 * messages you wrote. Double-clicking one of those messages drops the fold and
 * scrolls that turn back into view, so a long session can be scanned by its
 * prompts alone.
 *
 * How the fold works: every chat row is rendered by ui-chat inside a container
 * marked `data-chat-flow`, and each row carries its node kind in
 * `data-chat-flow-kind`. The fold is therefore a stylesheet rule driven by one
 * attribute on <html> — the conversation tree, the Turn machinery and the
 * paging cache stay untouched, and nothing outside this plugin's own control is
 * re-rendered.
 */

window.__ModuleLoader__.load({
  id: 'dsh-user-only-chat',
  factory(require) {
    const React = require('react')
    const h = React.createElement

    /** Durable fold preference; shared by every session in this browser profile. */
    const STORAGE_KEY = 'dsh-user-only-chat:folded'
    /** Attribute on <html> that turns the fold stylesheet on. */
    const ROOT_ATTRIBUTE = 'data-dsh-fold-mine'
    /** Transient attribute marking the row a jump landed on. */
    const FLASH_ATTRIBUTE = 'data-dsh-fold-mine-flash'
    /** Attribute marking a process group that holds nothing of yours. */
    const GROUP_HIDE_ATTRIBUTE = 'data-dsh-fold-mine-hide-group'
    /** Nodes that count as "what I said" and survive the fold. */
    const OWN_KINDS = ['user', 'steering', 'question-reply', 'command-input']

    const keepSelector = kind => `[data-chat-flow-kind="${kind}"]`
    const notKeep = OWN_KINDS.map(kind => `:not(${keepSelector(kind)})`).join('')
    const notHasKeep = OWN_KINDS.map(kind => `:not(:has(${keepSelector(kind)}))`).join('')

    const CSS = [
      /* A kept row is the only thing left of a turn; a hidden process group is
         the container ui-chat wraps around several rows. */
      `html[${ROOT_ATTRIBUTE}] [data-chat-flow] [data-chat-flow-kind]${notKeep} {`,
      '  display: none !important;',
      '}',
      `html[${ROOT_ATTRIBUTE}] [data-chat-flow] [data-step-process]${notHasKeep} {`,
      '  display: none !important;',
      '}',
      /* Group hiding is also marked on the element itself: :has() support and the
         group's nesting depth should not decide whether the fold reads correctly. */
      `[${GROUP_HIDE_ATTRIBUTE}] {`,
      '  display: none !important;',
      '}',
      /* The fold is a reading mode, so it says how to leave it. The inner
         process-group flow is excluded: only the conversation column gets this. */
      `html[${ROOT_ATTRIBUTE}] [data-chat-flow]:not([data-step-process-content])::before {`,
      '  content: "仅显示你的输入 · 双击任意一句展开整段对话";',
      '  display: block;',
      '  margin: 0 4px 10px;',
      '  font-size: 12px;',
      '  line-height: 1.5;',
      '  letter-spacing: 0.01em;',
      '  text-align: right;',
      '  color: var(--dsw-alias-label-secondary);',
      '  opacity: 0.72;',
      '  user-select: none;',
      '}',
      /* A folded prompt is a jump target: give it room and a hover affordance. */
      `html[${ROOT_ATTRIBUTE}] [data-chat-flow-kind="user"] {`,
      '  scroll-margin-block: 32px;',
      '  border-radius: 12px;',
      '  transition: background-color 0.14s ease, box-shadow 0.14s ease;',
      '}',
      `html[${ROOT_ATTRIBUTE}] [data-chat-flow-kind="user"]:hover {`,
      '  background: color-mix(in srgb, var(--dsw-alias-brand-primary) 5%, transparent);',
      '  box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--dsw-alias-brand-primary) 22%, transparent);',
      '}',
      /* Floating "double-click" affordance; position is written by the pointer pass. */
      '.dsh-fold-mine-hint {',
      '  position: fixed;',
      '  z-index: 2147483000;',
      '  display: inline-flex;',
      '  align-items: center;',
      '  gap: 5px;',
      '  padding: 4px 9px 4px 7px;',
      '  border: 1px solid var(--dsw-alias-border-l1);',
      '  border-radius: 999px;',
      '  background: var(--dsw-alias-bg-overlay);',
      '  color: var(--dsw-alias-label-primary);',
      '  box-shadow: 0 6px 18px rgba(0, 0, 0, 0.16);',
      '  font-size: 12px;',
      '  line-height: 1.4;',
      '  white-space: nowrap;',
      '  pointer-events: none;',
      '  opacity: 0;',
      '  transform: translateY(2px);',
      '  transition: opacity 0.12s ease, transform 0.12s ease;',
      '}',
      '.dsh-fold-mine-hint[data-show] {',
      '  opacity: 1;',
      '  transform: translateY(0);',
      '}',
      '.dsh-fold-mine-hint svg {',
      '  width: 13px;',
      '  height: 13px;',
      '  color: var(--dsw-alias-brand-primary);',
      '  flex: none;',
      '}',
      /* The landing flash after a double-click jump. */
      `[${FLASH_ATTRIBUTE}] {`,
      '  border-radius: 12px;',
      '  animation: dsh-fold-mine-flash 1.7s ease-out;',
      '}',
      '@keyframes dsh-fold-mine-flash {',
      '  0% { background: color-mix(in srgb, var(--dsw-alias-brand-primary) 9%, transparent); }',
      '  55% { background: color-mix(in srgb, var(--dsw-alias-brand-primary) 4%, transparent); }',
      '  100% { background: transparent; }',
      '}',
      '.dsh-fold-mine-button {',
      '  flex: none;',
      '  display: inline-flex;',
      '  align-items: center;',
      '  justify-content: center;',
      '  width: 28px;',
      '  height: 28px;',
      '  padding: 0;',
      '  border: 0;',
      '  border-radius: 8px;',
      '  background: transparent;',
      '  color: var(--dsw-alias-label-secondary);',
      '  cursor: pointer;',
      '  transition: background-color 0.15s ease, color 0.15s ease;',
      '}',
      '.dsh-fold-mine-button:hover {',
      '  background: var(--dsw-alias-bg-layer-2);',
      '  color: var(--dsw-alias-label-primary);',
      '}',
      '.dsh-fold-mine-button:active .dsh-fold-mine-icon {',
      '  transform: scale(0.92);',
      '}',
      '.dsh-fold-mine-button:focus-visible {',
      '  outline: 2px solid var(--dsw-alias-brand-primary);',
      '  outline-offset: 1px;',
      '}',
      '.dsh-fold-mine-button[data-active] {',
      '  color: var(--dsw-alias-brand-primary);',
      '  background: color-mix(in srgb, var(--dsw-alias-brand-primary) 9%, transparent);',
      '}',
      '.dsh-fold-mine-button[data-active]:hover {',
      '  background: color-mix(in srgb, var(--dsw-alias-brand-primary) 15%, transparent);',
      '}',
      '.dsh-fold-mine-icon {',
      '  display: block;',
      '  width: 15px;',
      '  height: 15px;',
      '  flex: none;',
      '  transition: transform 0.16s cubic-bezier(0.2, 0.9, 0.3, 1.2);',
      '}',
      '.dsh-fold-mine-button:hover .dsh-fold-mine-icon {',
      '  transform: scale(1.08);',
      '}',
    ].join('\n')

    /* Visible copy: the UI language decides it once at load. */
    const ZH = /^zh/i.test(typeof navigator === 'undefined' ? '' : navigator.language ?? '')
    const COPY_TEXT = {
      foldTitle: ZH ? '只看我的输入：折叠所有回复' : 'Only my messages: fold every reply away',
      unfoldTitle: ZH ? '恢复完整对话' : 'Show the whole conversation',
      hint: ZH ? '双击展开这一轮' : 'Double-click to open this turn',
    }

    /* ── fold state ──────────────────────────────────────────────────────── */

    let folded = readPreference()
    const listeners = new Set()

    function readPreference() {
      try {
        return window.localStorage.getItem(STORAGE_KEY) === 'on'
      } catch {
        return false
      }
    }

    function writePreference() {
      try {
        window.localStorage.setItem(STORAGE_KEY, folded ? 'on' : 'off')
      } catch {
        /* A private window without storage keeps the in-memory fold. */
      }
    }

    function paint() {
      if (typeof document === 'undefined') return
      const root = document.documentElement
      if (root === null) return
      if (folded) root.setAttribute(ROOT_ATTRIBUTE, '')
      else root.removeAttribute(ROOT_ATTRIBUTE)
      if (folded) startWatchingGroups()
      else {
        stopWatchingGroups()
        hideHint()
      }
    }

    /* ── process groups ──────────────────────────────────────────────────── */

    /**
     * ui-chat wraps a Turn's process rows in a group whose header stays visible
     * when only its members are hidden. The group is marked explicitly instead
     * of relying on :has(), and a live observer keeps the marks honest while a
     * Turn streams in new rows.
     */
    let groupObserver = null
    let groupSyncQueued = false

    function keepInside(node) {
      for (const kind of OWN_KINDS) {
        if (node.querySelector(`[data-chat-flow-kind="${kind}"]`) !== null) return true
      }
      return false
    }

    function syncGroups() {
      if (typeof document === 'undefined') return
      const groups = document.querySelectorAll('[data-step-process]')
      for (const group of groups) {
        if (folded && !keepInside(group)) group.setAttribute(GROUP_HIDE_ATTRIBUTE, '')
        else group.removeAttribute(GROUP_HIDE_ATTRIBUTE)
      }
    }

    function scheduleGroupSync() {
      if (groupSyncQueued) return
      groupSyncQueued = true
      window.requestAnimationFrame(() => {
        groupSyncQueued = false
        syncGroups()
      })
    }

    function startWatchingGroups() {
      if (typeof document === 'undefined' || document.body === null) return
      syncGroups()
      if (groupObserver !== null || typeof MutationObserver === 'undefined') return
      groupObserver = new MutationObserver(scheduleGroupSync)
      groupObserver.observe(document.body, { childList: true, subtree: true })
    }

    function stopWatchingGroups() {
      if (groupObserver !== null) {
        groupObserver.disconnect()
        groupObserver = null
      }
      if (typeof document === 'undefined') return
      for (const group of document.querySelectorAll(`[${GROUP_HIDE_ATTRIBUTE}]`)) {
        group.removeAttribute(GROUP_HIDE_ATTRIBUTE)
      }
    }

    function subscribe(listener) {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    }

    function setFolded(next) {
      if (folded === next) return
      folded = next
      writePreference()
      paint()
      for (const listener of Array.from(listeners)) {
        try {
          listener()
        } catch {
          /* One stale listener must not break the toggle. */
        }
      }
    }

    /* ── jump back to a folded message ───────────────────────────────────── */

    const flashTimers = new WeakMap()

    function flash(row) {
      row.setAttribute(FLASH_ATTRIBUTE, '')
      const previous = flashTimers.get(row)
      if (previous !== undefined) window.clearTimeout(previous)
      flashTimers.set(row, window.setTimeout(() => {
        flashTimers.delete(row)
        row.removeAttribute(FLASH_ATTRIBUTE)
      }, 1800))
    }

    /* ── land on that Turn ───────────────────────────────────────────────── */

    /**
     * Scrolling the row into view is not enough. The unfold changes the content
     * height for several frames, and Chat's own follow policy writes the tail
     * while the answer is still streaming, so a single scrollIntoView is undone.
     * The row is therefore placed against its scrollport a few times until the
     * writing sticks, and the landing is read back by geometry, not by key.
     */
    const LAND_ATTEMPTS = 5
    const LAND_INTERVAL = 110

    function userRowByKey(key) {
      if (key === '') return null
      for (const row of document.querySelectorAll('[data-chat-flow-kind="user"]')) {
        if (row.getAttribute('data-chat-node-key') === key) return row
      }
      return null
    }

    function scrollportOf(row) {
      const marked = row.closest('[data-conversation-scroll]')
      if (marked !== null) return marked
      let element = row.parentElement
      while (element !== null) {
        const overflow = window.getComputedStyle(element).overflowY
        if ((overflow === 'auto' || overflow === 'scroll')
          && element.scrollHeight > element.clientHeight + 1) return element
        element = element.parentElement
      }
      return null
    }

    /** @returns whether the row already sits where the jump wants it. */
    function placeRow(row) {
      const scroller = scrollportOf(row)
      if (scroller === null) {
        row.scrollIntoView({ block: 'start' })
        return true
      }
      const box = scroller.getBoundingClientRect()
      const contentTop = row.getBoundingClientRect().top - box.top + scroller.scrollTop
      /* Leave a little air above the prompt so the answer reads as one unit;
         the row keeps itself in view when the Turn is taller than the port. */
      const lead = Math.min(72, scroller.clientHeight * 0.16)
      const limit = Math.max(0, scroller.scrollHeight - scroller.clientHeight)
      const desired = Math.max(0, Math.min(limit, contentTop - lead))
      if (Math.abs(scroller.scrollTop - desired) < 2) return true
      scroller.scrollTop = desired
      return false
    }

    let landToken = 0

    function landOnTurn(key, row) {
      const token = ++landToken
      let attempt = 0
      const step = () => {
        if (token !== landToken) return
        const target = row instanceof Element && row.isConnected ? row : userRowByKey(key)
        if (target === null) return
        const settled = placeRow(target)
        if (settled || attempt >= LAND_ATTEMPTS) {
          flash(target)
          return
        }
        attempt += 1
        window.setTimeout(step, LAND_INTERVAL)
      }
      /* Two frames: the unfold has to reach layout before the first measurement. */
      window.requestAnimationFrame(() => {
        window.requestAnimationFrame(step)
      })
    }

    function onDoubleClick(event) {
      if (!folded) return
      const target = event.target
      if (!(target instanceof Element)) return
      const row = target.closest('[data-chat-flow-kind="user"]')
      if (row === null) return
      leaveFold(row)
    }

    /**
     * A plain dblclick is not reliable here: the first press opens the text
     * selection surface above the message, so the second press lands on that
     * surface and the row never receives the double click. Two presses on the
     * same row are therefore detected at pointerdown, and the hit test below
     * also sees rows underneath an overlay.
     *
     * The row is compared by its stable node key, never by element identity: the
     * first press re-renders the flow, so the second press can reach a new
     * element for the very same message.
     */
    let lastPress = { key: '', time: 0, x: 0, y: 0 }

    function rowKeyOf(row) {
      return row.getAttribute('data-chat-node-key')
        ?? row.getAttribute('data-chat-flow-key')
        ?? ''
    }

    function rowAtPoint(x, y) {
      const stack = typeof document.elementsFromPoint === 'function'
        ? document.elementsFromPoint(x, y)
        : [document.elementFromPoint(x, y)].filter(element => element !== null)
      for (const element of stack) {
        const row = element.closest === undefined ? null : element.closest('[data-chat-flow-kind="user"]')
        if (row !== null) return row
      }
      return null
    }

    let sawPointer = false

    function onPointerDown(event) {
      /* One press must count once: mousedown is only the fallback for a client
         that never delivers pointer events. */
      if (event.type === 'pointerdown') sawPointer = true
      else if (sawPointer) return
      if (!folded) return
      const row = rowAtPoint(event.clientX, event.clientY)
      if (row === null) {
        lastPress = { key: '', time: 0, x: 0, y: 0 }
        return
      }
      const key = rowKeyOf(row)
      const now = Date.now()
      const sameRow = key !== '' && key === lastPress.key
      const near = Math.abs(event.clientX - lastPress.x) < 8 && Math.abs(event.clientY - lastPress.y) < 8
      if (sameRow && near && now - lastPress.time < 450) {
        lastPress = { key: '', time: 0, x: 0, y: 0 }
        leaveFold(row)
        return
      }
      lastPress = { key, time: now, x: event.clientX, y: event.clientY }
    }

    function leaveFold(row) {
      const key = rowKeyOf(row)
      setFolded(false)
      landOnTurn(key, row)
      /* The first press of the gesture left a text selection behind. */
      try {
        const selection = window.getSelection()
        if (selection !== null) selection.removeAllRanges()
      } catch {
        /* Selection cleanup is cosmetic. */
      }
    }

    /* ── hover affordance ────────────────────────────────────────────────── */

    /**
     * A folded row is a jump target, and nothing on screen says so. A small pill
     * follows the row under the pointer and names the gesture. It is our own
     * fixed element, so the conversation tree never sees it.
     */
    let hintElement = null
    let hintFrame = 0
    let hintKey = ''
    let hintPoint = { x: 0, y: 0 }

    const HINT_MARKUP = '<svg viewBox="0 0 16 16" aria-hidden="true">'
      + '<circle cx="8" cy="8" r="2" fill="currentColor"/>'
      + '<circle cx="8" cy="8" r="5.4" fill="none" stroke="currentColor" stroke-width="1.1"'
      + ' stroke-linecap="round" stroke-dasharray="2.1 2.5"/></svg>'
      + `<span>${COPY_TEXT.hint}</span>`

    function ensureHint() {
      if (hintElement !== null && hintElement.isConnected) return hintElement
      if (typeof document === 'undefined' || document.body === null) return null
      hintElement = document.createElement('div')
      hintElement.className = 'dsh-fold-mine-hint'
      hintElement.setAttribute('aria-hidden', 'true')
      hintElement.innerHTML = HINT_MARKUP
      document.body.appendChild(hintElement)
      return hintElement
    }

    function hideHint() {
      hintKey = ''
      if (hintElement !== null && hintElement.isConnected) hintElement.removeAttribute('data-show')
    }

    function placeHint(row) {
      const element = ensureHint()
      if (element === null) return
      /* The row may be partially scrolled away; anchor on the visible part. */
      const box = row.getBoundingClientRect()
      element.setAttribute('data-show', '')
      const width = element.offsetWidth
      const height = element.offsetHeight
      const left = Math.max(8, Math.min(window.innerWidth - width - 8, box.right - width))
      const above = box.top - height - 8
      const top = above >= 8
        ? above
        : Math.min(window.innerHeight - height - 8, box.bottom + 8)
      element.style.left = `${Math.round(left)}px`
      element.style.top = `${Math.round(top)}px`
    }

    function refreshHint() {
      if (!folded || typeof document === 'undefined') {
        hideHint()
        return
      }
      const row = rowAtPoint(hintPoint.x, hintPoint.y)
      if (row === null) {
        hideHint()
        return
      }
      const key = rowKeyOf(row)
      if (key === hintKey && hintElement !== null && hintElement.hasAttribute('data-show')) return
      hintKey = key
      placeHint(row)
    }

    function onPointerMove(event) {
      if (!folded) return
      hintPoint = { x: event.clientX, y: event.clientY }
      if (hintFrame !== 0) return
      hintFrame = window.requestAnimationFrame(() => {
        hintFrame = 0
        refreshHint()
      })
    }

    /* ── header control ──────────────────────────────────────────────────── */

    /**
     * Two chevrons around a compression line: the fold mark people already read as
     * "collapse / expand". Unfolded, the chevrons point at the line; folded, they
     * turn outward and the line drops, so the state is legible at 15px without any
     * label next to it.
     */
    function FoldIcon({ folded }) {
      const common = {
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: 1.6,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
      }
      return h('svg', {
        className: 'dsh-fold-mine-icon',
        viewBox: '0 0 16 16',
        'aria-hidden': 'true',
        focusable: 'false',
      },
      h('polyline', {
        ...common,
        points: folded ? '4.6 6.2 8 3.1 11.4 6.2' : '4.6 3.1 8 6.2 11.4 3.1',
      }),
      folded
        ? null
        : h('line', { ...common, x1: 5.1, y1: 8, x2: 10.9, y2: 8, strokeWidth: 1.95 }),
      h('polyline', {
        ...common,
        points: folded ? '4.6 9.8 8 12.9 11.4 9.8' : '4.6 12.9 8 9.8 11.4 12.9',
      }))
    }

    function FoldButton() {
      const [active, setActive] = React.useState(folded)
      React.useEffect(() => {
        setActive(folded)
        return subscribe(() => {
          setActive(folded)
        })
      }, [])
      const title = active ? COPY_TEXT.unfoldTitle : COPY_TEXT.foldTitle
      return h('button', {
        type: 'button',
        className: 'dsh-fold-mine-button',
        'data-active': active ? '' : undefined,
        'aria-pressed': active,
        'aria-label': title,
        title,
        onClick: () => {
          setFolded(!folded)
        },
      }, h(FoldIcon, { folded: active }))
    }

    /* ── plugin entry ────────────────────────────────────────────────────── */

    const inject = ['slots']

    function apply(ctx) {
      ctx.effect(() => {
        if (typeof document === 'undefined') return () => {}
        /* A superseded build left its own debug strip behind; drop it here. */
        for (const element of document.querySelectorAll('body > div')) {
          const style = element.getAttribute('style') ?? ''
          if (style.includes('2147483647') && style.includes('monospace')) element.remove()
        }
        const style = document.createElement('style')
        style.dataset.plugin = 'dsh-user-only-chat'
        style.textContent = CSS
        document.head.appendChild(style)
        return () => {
          style.remove()
        }
      }, 'dsh-user-only-chat: styles')

      ctx.effect(() => {
        paint()
        document.addEventListener('pointerdown', onPointerDown, true)
        document.addEventListener('mousedown', onPointerDown, true)
        document.addEventListener('pointermove', onPointerMove, true)
        document.addEventListener('dblclick', onDoubleClick, true)
        /* Any scroll moves the row away from the pill's frozen coordinates. */
        document.addEventListener('scroll', hideHint, true)
        window.addEventListener('resize', hideHint)
        return () => {
          document.removeEventListener('pointerdown', onPointerDown, true)
          document.removeEventListener('mousedown', onPointerDown, true)
          document.removeEventListener('pointermove', onPointerMove, true)
          document.removeEventListener('dblclick', onDoubleClick, true)
          document.removeEventListener('scroll', hideHint, true)
          window.removeEventListener('resize', hideHint)
          if (hintFrame !== 0) window.cancelAnimationFrame(hintFrame)
          hintFrame = 0
          if (hintElement !== null) {
            hintElement.remove()
            hintElement = null
          }
          stopWatchingGroups()
          document.documentElement.removeAttribute(ROOT_ATTRIBUTE)
        }
      }, 'dsh-user-only-chat: fold state')

      ctx.effect(() => ctx.slots.inject('conversation.session.header.utilities', () => ctx.slots.register({
        name: 'conversation.session.header.utilities',
        id: 'dsh-user-only-chat',
        order: 10,
        label: () => '只看我的输入',
      }, FoldButton)), 'dsh-user-only-chat: header button')
    }

    return { inject, apply }
  },
})
