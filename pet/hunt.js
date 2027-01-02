;(() => {
  'use strict'
  const names = '버섯 바나나 야구공 탁구공 라면봉지 참새 열쇠 단추 양말 우산 도토리 조개 연필 컵 나비 물고기 장갑 시계 당근 사과 리본 로켓 숟가락 네잎클로버'.split(' ')
  const icons = '🍄 🍌 ⚾ 🏓 🍜 🐦 🔑 🔘 🧦 ☂️ 🌰 🐚 ✏️ 🥤 🦋 🐟 🧤 ⌚ 🥕 🍎 🎀 🚀 🥄 🍀'.split(' ')
  const animals = {
    dog: ['강아지', '🐶'], cat: ['고양이', '🐱'], turtle: ['거북이', '🐢'],
    monkey: ['원숭이', '🐵'], rabbit: ['토끼', '🐰'], parrot: ['앵무새', '🦜'],
    lizard: ['도마뱀', '🦎'], chameleon: ['카멜레온', '🦎'], snake: ['뱀', '🐍'], whale: ['고래', '🐳']
  }
  const scenes = {forest: '🌲', park: '🌳', market: '🧺', beach: '🏖️'}
  const el = (tag, cls, text = '') => Object.assign(document.createElement(tag), {className: cls, textContent: text})
  function hash(key) {
    let value = 2166136261
    for (const c of key) value = Math.imul(value ^ c.codePointAt(0), 16777619)
    value = Math.imul(value ^ (value >>> 16), 0x85ebca6b)
    return ((value ^ (value >>> 13)) >>> 0) / 4294967296
  }
  function place(day, i) {
    // 스물네 자리를 섞어 날짜가 같으면 서로 겹치지 않게 놓아요.
    const cells = Array.from({length: 24}, (_, j) => j)
    cells.sort((a, b) => hash(day + '/칸/' + a) - hash(day + '/칸/' + b) || a - b)
    const n = cells[i]
    const jitter = axis => hash(day + '/' + i + '/' + axis) - .5
    return {x: .11 + n % 6 * .156 + jitter('x') * .012,
      y: .23 + Math.floor(n / 6) * .2 + jitter('y') * .02, turn: jitter('기울기') * 24}
  }
  function picture(path, fallback, signal) {
    const wrap = el('span', 'hunt-picture', fallback)
    const img = el('img', '')
    img.alt = ''
    img.addEventListener('load', () => wrap.replaceChildren(img), {once: true, signal})
    img.src = path
    return wrap
  }
  function card({species, level, count}, signal) {
    const [name, emoji] = Object.hasOwn(animals, species) ? animals[species] : ['동물', '🐾']
    const node = el('article', 'hunt-card hunt-tier-' + Math.ceil(level / 2))
    const feet = el('span', 'hunt-feet')
    feet.setAttribute('aria-hidden', 'true')
    for (let i = 0; i < 10; i++) feet.append(el('span', i < level ? 'hunt-filled' : '', '🐾'))
    node.append(el('small', '', '천지창조'), picture('img/char_' + encodeURIComponent(species) + '.png', emoji, signal),
      el('strong', '', name), el('span', '', 'Lv.' + level), feet)
    if (count != null) node.append(el('small', '', count + '장'))
    return node
  }
  function mount(box, api) {
    const root = el('section', 'hunt' + (api.calm ? ' hunt-calm' : ''))
    const signal = api.signal
    const button = (text, click, cls = '') => {
      const node = el('button', cls, text)
      node.type = 'button'
      node.addEventListener('click', click, {signal})
      return node
    }
    function modal(title) {
      const dialog = el('dialog', 'hunt-dialog')
      const heading = el('h2', '', title)
      const close = button('닫기', () => dialog.close())
      const body = el('div', 'hunt-dialog-body')
      dialog.append(heading, body, close)
      dialog.addEventListener('close', () => dialog.remove(), {once: true, signal})
      root.append(dialog)
      return {dialog, body}
    }
    if (!signal?.aborted) box.replaceChildren(root)
    signal?.addEventListener('abort', () => {
      for (const dialog of root.querySelectorAll('dialog[open]')) dialog.close()
      root.inert = true
      root.classList.add('hunt-calm')
    }, {once: true})
    return {root, signal, button, modal}
  }
  function open(box, api) {
    const {root, signal, button, modal} = mount(box, api)
    if (signal?.aborted) return
    const found = new Set(api.found)
    const seen = id => api.spots.filter(s => s.place === id)
    let timer
    signal?.addEventListener('abort', () => clearTimeout(timer), {once: true})
    const sprite = new Image()
    sprite.addEventListener('load', () => root.classList.add('hunt-sprites'), {once: true, signal})
    sprite.src = 'img/hunt_items.webp'
    function icon(obj) {
      const node = el('span', 'hunt-item', icons[obj])
      node.setAttribute('aria-hidden', 'true')
      node.style.backgroundPosition = (obj % 6 * 20) + '% ' + (Math.floor(obj / 6) * 100 / 3) + '%'
      return node
    }
    function pick() {
      clearTimeout(timer)
      root.replaceChildren(el('h1', '', '숨은 카드 찾기'), el('p', '', '오늘의 카드 ' + found.size + '/20'))
      const grid = el('div', 'hunt-places')
      for (const {id, name} of api.places) {
        const tile = button('', () => explore(id, name), 'hunt-place')
        tile.append(picture('img/hunt_' + id + '.webp', scenes[id], signal),
          el('strong', '', name), el('span', '', seen(id).filter(s => found.has(s.i)).length + '/5'))
        grid.append(tile)
      }
      root.append(grid)
    }
    function explore(id, name) {
      const spots = seen(id)
      const targets = new Map()
      const stamps = new Map()
      const scroller = el('div', 'hunt-scroll')
      scroller.tabIndex = 0
      scroller.setAttribute('aria-label', name + ' 그림. 옆으로 밀어서 둘러봐요.')
      const world = el('div', 'hunt-world')
      world.append(picture('img/hunt_' + id + '.webp', scenes[id], signal))
      scroller.append(world)
      const note = el('div', 'hunt-note')
      const list = el('ul', 'hunt-list')
      const status = el('p', 'hunt-status', '옆으로 밀어서 찾아봐요.')
      status.setAttribute('role', 'status')
      const next = button('다른 곳 가기', pick)
      next.hidden = true
      const hint = button('반짝 힌트', () => {
        const spot = spots.find(s => !found.has(s.i))
        const target = targets.get(spot?.i)
        if (!target || busy) return
        scroller.scrollLeft = target.offsetLeft - scroller.clientWidth / 2
        target.classList.remove('hunt-glint')
        void target.offsetWidth
        target.classList.add('hunt-glint')
        status.textContent = names[spot.obj] + '이 있는 곳을 살펴봐요.'
        armHint()
      })
      const bar = el('div', 'hunt-bar')
      bar.append(button('장소 고르기', pick), el('strong', '', name), hint)
      note.append(bar, el('strong', '', '오늘의 쪽지'), list)
      const foot = el('div', 'hunt-foot')
      foot.append(status, next)
      root.replaceChildren(scroller, note, foot)
      let busy = false
      const done = () => spots.every(s => found.has(s.i))
      function armHint() {
        clearTimeout(timer)
        hint.hidden = true
        if (!done()) timer = setTimeout(() => { hint.hidden = false }, 30000)
      }
      function celebrate() {
        if (!done()) return
        status.textContent = '와! 카드 다섯 장을 모두 찾았어요!'
        next.hidden = false
      }
      function stamp(i) {
        stamps.get(i).textContent = '✓'
        stamps.get(i).setAttribute('aria-label', '찾았어요')
      }
      async function collect(i, target) {
        if (busy || found.has(i)) return
        busy = true
        target.disabled = true
        let result
        try {
          result = await api.find(i)
        } catch {
          if (!signal?.aborted && world.isConnected) status.textContent = '한 번 더 눌러 봐요.'
        } finally {
          busy = false
          if (!signal?.aborted) target.disabled = false
        }
        if (!result || signal?.aborted) return
        found.add(i)
        if (!world.isConnected) {
          if (root.querySelector('.hunt-places')) pick()
          return
        }
        target.remove()
        stamp(i)
        armHint()
        status.textContent = '카드를 찾았어요!'
        celebrate()
        api.chime?.()
        const {dialog, body} = modal('카드를 찾았어요!')
        body.append(card(result.card, signal))
        dialog.classList.add('hunt-reveal')
        dialog.showModal()
      }
      function hideItem(key, obj, click) {
        const pos = place(api.day, key)
        const target = button('', () => click(target), 'hunt-target')
        target.setAttribute('aria-label', names[obj])
        target.style.left = pos.x * 100 + '%'
        target.style.top = pos.y * 100 + '%'
        target.style.setProperty('--turn', pos.turn + 'deg')
        target.style.setProperty('--fade', .72 + hash(api.day + '/빛/' + key) * .16)
        target.style.setProperty('--size', (5 + hash(api.day + '/크기/' + key) * 2) + 'cqh')
        target.append(icon(obj))
        world.append(target)
        return target
      }
      for (const {i, obj} of spots) {
        const row = el('li', '', names[obj])
        const mark = el('span', 'hunt-stamp')
        stamps.set(i, mark)
        row.prepend(icon(obj))
        row.append(mark)
        list.append(row)
        if (found.has(i)) stamp(i)
        else targets.set(i, hideItem(i, obj, target => collect(i, target)))
      }
      const decoys = names.map((_, i) => i).filter(i => !spots.some(s => s.obj === i))
      decoys.sort((a, b) => hash(api.day + id + '/' + a) - hash(api.day + id + '/' + b))
      decoys.slice(0, 4).forEach((obj, i) => hideItem(20 + i, obj, () => {
        status.textContent = '이건 쪽지에 없어요'
      }))
      armHint()
      celebrate()
    }
    pick()
  }
  function album(box, api) {
    const {root, signal, button, modal} = mount(box, api)
    if (signal?.aborted) return
    let have = api.have
    function draw() {
      root.replaceChildren(el('h1', '', '카드첩'))
      for (const [species, [name]] of Object.entries(animals)) {
        const section = el('section', 'hunt-album')
        const grid = el('div', 'hunt-slots')
        section.append(el('h2', '', name), grid)
        for (let level = 1; level <= 10; level++) {
          const id = species + '-' + level
          const count = have[id] || 0
          if (count) {
            const slot = button('', () => show(species, level, count, id), 'hunt-slot')
            slot.append(card({species, level, count}, signal))
            grid.append(slot)
          } else {
            const empty = el('div', 'hunt-empty', 'Lv.' + level)
            empty.prepend(el('span', '', animals[species][1]))
            grid.append(empty)
          }
        }
        root.append(section)
      }
    }
    function show(species, level, count, id) {
      const {dialog, body} = modal('내 카드')
      const message = el('p', 'hunt-sale-status')
      message.setAttribute('role', 'status')
      let confirmed = false
      let busy = false
      const sell = button('아이템샵에서 ' + api.worth[level - 1] + ' 크레딧으로 바꾸기', async () => {
        if (busy) return
        if (count === 1 && !confirmed) {
          confirmed = true
          message.textContent = '카드첩에서 없어져요'
          sell.textContent = '한 장 바꾸기'
          return
        }
        busy = true
        for (const control of dialog.querySelectorAll('button')) control.disabled = true
        try {
          const result = await api.sell(id)
          if (signal?.aborted) return
          have = result.have
          api.chime?.()
          dialog.close()
          draw()
        } catch {
          if (!signal?.aborted) message.textContent = '한 번 더 눌러 봐요.'
        } finally {
          busy = false
          if (!signal?.aborted) {
            for (const control of dialog.querySelectorAll('button')) control.disabled = false
          }
        }
      })
      dialog.addEventListener('cancel', event => { if (busy) event.preventDefault() }, {signal})
      body.append(card({species, level, count}, signal), message, sell)
      dialog.showModal()
    }
    draw()
  }
  globalThis.Hunt = {open, card, album, place}
})()
