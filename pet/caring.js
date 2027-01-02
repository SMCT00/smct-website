;(() => {
  'use strict'

  const icons = ['🪥','🧴','🪮','✂️','🩺','💉','💧','🥄','🌡️','🫧','💦','🧻','🥛','📏','🔍','💊','🛍️']
  const furry = ['dog', 'cat', 'rabbit', 'monkey']
  const titles = {brush: '양치', salon: '미용실', exam: '진찰', checkup: '건강 검진'}
  const rooms = {salon: ['spot_salon', '🪞'], exam: ['spot_clinic', '🏥'], checkup: ['spot_clinic', '🏥']}
  const careName = species => ({parrot: '부리 닦기', turtle: '부리 닦기', whale: '수염 빗기'})[species] || '양치'

  function steps(kind, species, ill) {
    const tap = (label, tool, seconds = 2, feedback = '좋아요!') => ({label, tool, seconds, feedback, action: 'tap'})
    const rub = (label, tool, count = 3) => ({label, tool, count, action: 'rub'})
    const heart = {...tap('가슴에 청진기를 2초 대요', 4, 2, '콩닥콩닥'), action: 'hold'}
    const temp = tap('체온계로 열을 재요', 8, 3, '열을 다 쟀어요')
    if (kind === 'brush') {
      const whale = species === 'whale'
      const beak = careName(species) === '부리 닦기'
      return [
        tap(whale ? '빗을 물에 적셔요' : '칫솔에 치약을 짜요', whale ? 2 : 1, 4, whale ? '촉촉해요' : '치약을 짰어요'),
        rub(whale ? '동그라미 세 곳에서 수염을 빗어요' : beak ? '부리 둘레 세 곳을 문질러요' : '입 둘레 세 곳을 문질러요', whale ? 2 : 0),
        tap('컵으로 물을 부어요', 12, 4, '반짝반짝!')
      ]
    }
    if (kind === 'salon') {
      const finish = tap('수건으로 톡톡 닦아요', 11, 4, '보송보송!')
      if (furry.includes(species)) return [
        rub('빗으로 털을 빗어요', 2),
        {label: '삐죽 나온 털 다섯 곳을 잘라요', tool: 3, action: 'snip', count: 5},
        finish
      ]
      if (species === 'parrot') return [rub('깃털을 살살 골라요', 2, 5), finish]
      const part = ({turtle: '등껍질', whale: '등'})[species] || '비늘'
      return [tap('물을 뿌려요', 10, 4, '촉촉해요'), rub(part + '을 솔로 살살 문질러요', 9), finish]
    }
    if (kind === 'exam') {
      const treatment = {
        cold: tap('물약을 한 숟갈 먹어요', 7, 5, '꿀꺽'),
        fever: {...tap('링거를 맞는 동안 5초 꼭 잡아 줘요', 6, 5, '한 방울, 두 방울… 괜찮아'), action: 'hold'},
        tummy: {...tap('장난감 주사를 대고 같이 세요', 5, 4, '따끔, 하나 둘 셋'), action: 'count'}
      }
      return [heart, temp, treatment[ill] || treatment.cold,
        {...tap('약을 받아요', 16, 4, '약을 받았어요'), pharmacy: true},
        {...tap('약을 먹여요', 14, 4, '다 나았어요!'), pharmacy: true}]
    }
    if (kind === 'checkup') return [
      tap('자로 키를 재요', 13, 5, '키를 다 쟀어요'), heart,
      tap(careName(species) === '양치' ? '이를 살펴봐요' : species === 'whale' ? '수염을 살펴봐요' : '부리를 살펴봐요', 14, 5),
      tap('튼튼해요 도장을 찍어요', 16, 3, '튼튼해요!')
    ]
    return []
  }

  function open(box, api) {
    const {kind, species, signal} = api
    const plan = steps(kind, species, api.ill)
    if (!plan.length || signal?.aborted) return

    const life = new AbortController()
    const timers = new Set()
    const listen = (node, type, fn) => node.addEventListener(type, fn, {signal: life.signal})
    const cancel = id => { clearTimeout(id); timers.delete(id) }
    const stop = () => {
      life.abort()
      timers.forEach(clearTimeout)
      timers.clear()
      root.remove()
    }
    const later = (fn, ms) => {
      const id = setTimeout(() => {
        timers.delete(id)
        if (!life.signal.aborted) fn()
      }, ms)
      timers.add(id)
      return id
    }
    const add = (parent, tag, cls, text) => {
      const node = document.createElement(tag)
      node.className = cls
      if (text) node.textContent = text
      parent.append(node)
      return node
    }
    const button = (parent, cls, label) => {
      const node = add(parent, 'button', cls, label)
      node.type = 'button'
      return node
    }
    const picture = (parent, cls, file, fallback) => {
      const wrap = add(parent, 'span', cls, fallback)
      wrap.setAttribute('aria-hidden', 'true')
      const img = add(wrap, 'img', '')
      img.alt = ''
      listen(img, 'load', () => wrap.firstChild.remove())
      listen(img, 'error', () => img.remove())
      img.src = 'img/' + file + '.webp'
      return wrap
    }

    const root = add(box, 'section', 'caring' + (api.calm ? ' caring-calm' : ''))
    if (signal) listen(signal, 'abort', stop)
    const header = add(root, 'header', 'care-header')
    const heading = add(header, 'h2', '', kind === 'brush' ? careName(species) : titles[kind])
    root.setAttribute('aria-label', heading.textContent)
    const quit = button(header, 'care-quit', '그만두기')
    const close = () => { stop(); api.close() }
    listen(quit, 'click', close)
    const dots = add(root, 'div', 'care-dots')
    const marks = plan.map(() => add(dots, 'span', ''))
    const line = add(root, 'p', 'care-line')
    line.setAttribute('role', 'status')
    const stage = add(root, 'div', 'care-stage')
    let room
    if (rooms[kind]) room = picture(stage, 'care-room', ...rooms[kind])
    const pet = add(stage, 'div', 'care-pet')
    pet.append(api.animal('idle', Math.min(210, Math.max(100, Math.round((root.clientWidth || 390) * .54)))))
    if (kind === 'brush') picture(stage, 'care-sink', 'item_k_wood', '🚰')
    const effects = add(stage, 'div', 'care-effects')
    effects.setAttribute('aria-hidden', 'true')
    const targets = add(stage, 'div', 'care-targets')
    const hand = picture(stage, 'care-hand', 'care_tools', icons[0])
    const tray = add(root, 'footer', 'care-tray')
    const hint = add(tray, 'span', 'care-hint')
    let index = 0
    let locked = false
    let pointer
    let holdTimer
    let holdBeat
    let last
    let earned = 0
    let spot
    let spots = []
    let work = 0
    const started = performance.now()

    function showTool(tool) {
      hand.firstChild.nodeType === 3 && hand.firstChild.remove()
      hand.prepend(document.createTextNode(icons[tool]))
      hand.dataset.tool = String(tool)
    }

    function finish() {
      line.textContent = '고마워!'
      effects.textContent = kind === 'checkup' ? '튼튼해요 ✓' : '✨ ✨ ✨'
      pet.replaceChildren(api.animal('love', pet.clientHeight || 100))
      hint.remove()
      const end = button(tray, 'care-end', '닫기')
      listen(end, 'click', close)
      api.chime()
      api.done()
    }

    function advance() {
      locked = true
      targets.replaceChildren()
      hand.hidden = true
      marks[index].className = 'care-done'
      index += 1
      if (index < plan.length) render()
      else later(finish, Math.max(650, 20000 - (performance.now() - started)))
    }

    function release() {
      if (pointer !== undefined && stage.hasPointerCapture(pointer)) stage.releasePointerCapture(pointer)
      pointer = undefined
      last = undefined
      spot = undefined
    }

    function act(node) {
      if (locked || node.disabled) return
      const step = plan[index]
      api.tone(step.action === 'snip' ? 370 : 520, 90)
      if (step.count) {
        if (step.action === 'snip') line.textContent = '사각!'
        node.disabled = true
        node.textContent = step.action === 'snip' ? '🍃' : '✓'
        if (kind === 'brush' || kind === 'salon') {
          earned += 1
          effects.textContent = (kind === 'brush' && species !== 'whale' ? '🫧' : '✨').repeat(earned)
        }
        if (spots.every(item => item.disabled)) {
          locked = true
          later(advance, 550)
        }
        return
      }
      locked = true
      node.disabled = true
      line.textContent = step.action === 'count' ? '따끔' : step.feedback
      if (step.action === 'count') {
        ;['하나', '둘', '셋'].forEach((word, i) => later(() => {
          line.textContent = word
          api.tone(520 + i * 60, 100)
        }, (i + 1) * 1000))
      }
      if (kind === 'salon' && index === plan.length - 1) effects.textContent += '✨'
      if (kind === 'brush' && index === 2) effects.textContent = '✨ ✨ ✨'
      if (kind === 'checkup' && index === 3) effects.textContent = '튼튼해요 ✓'
      later(advance, step.action === 'hold' ? 450 : step.seconds * 1000)
    }

    function beginHold(node) {
      if (holdTimer || locked) return
      const step = plan[index]
      line.textContent = step.feedback
      const beat = () => {
        api.tone(190, 100)
        holdBeat = later(beat, 480)
      }
      beat()
      holdTimer = later(() => {
        holdTimer = undefined
        cancel(holdBeat)
        act(node)
      }, step.seconds * 1000)
    }

    function render() {
      release()
      locked = false
      const step = plan[index]
      if (step.pharmacy && !root.classList.contains('care-pharmacy')) {
        root.classList.add('care-pharmacy')
        room.remove()
        room = picture(stage, 'care-room', 'spot_drug', '🏪')
        stage.prepend(room)
      }
      marks[index].className = 'care-current'
      dots.setAttribute('aria-label', (index + 1) + ' / ' + plan.length)
      line.textContent = step.label
      hint.textContent = step.action === 'rub' ? '꾹 누르고 움직여요' : step.action === 'hold' ? '꾹 누르고 기다려요' : '동그라미를 눌러요'
      showTool(step.tool)
      hand.style.removeProperty('left')
      hand.style.removeProperty('top')
      hand.hidden = false
      spots = Array.from({length: step.count || 1}, (_, i) => {
        const node = button(targets, 'care-spot', step.action === 'snip' ? '〰' : step.count ? '○' : icons[step.tool])
        node.dataset.position = String(step.count ? i + 1 : 0)
        node.setAttribute('aria-label', step.label + (step.count ? ' ' + (i + 1) : ''))
        listen(node, 'click', event => {
          if (locked) return
          if (step.action === 'hold') {
            if (event.detail === 0) beginHold(node)
          } else if (step.action !== 'rub' || event.detail === 0) act(node)
        })
        return node
      })
    }

    function track(event) {
      const bounds = stage.getBoundingClientRect()
      hand.style.left = (event.clientX - bounds.left) + 'px'
      hand.style.top = (event.clientY - bounds.top) + 'px'
    }

    listen(stage, 'pointerdown', event => {
      const node = event.target.closest('.care-spot')
      if (locked || !node || node.disabled || pointer !== undefined || event.button !== 0) return
      const step = plan[index]
      track(event)
      if (step.action !== 'rub' && step.action !== 'hold') return
      pointer = event.pointerId
      stage.setPointerCapture(pointer)
      spot = node
      last = event
      work = 0
      if (step.action === 'hold') beginHold(node)
    })
    listen(stage, 'pointermove', event => {
      if (event.pointerId !== pointer || locked) return
      track(event)
      if (plan[index].action !== 'rub') return
      const next = document.elementFromPoint(event.clientX, event.clientY)?.closest('.care-spot')
      if (next && spots.includes(next) && !next.disabled && next !== spot) {
        spot = next
        work = 0
      }
      const bounds = spot.getBoundingClientRect()
      if (event.clientX >= bounds.left - 20 && event.clientX <= bounds.right + 20 &&
          event.clientY >= bounds.top - 20 && event.clientY <= bounds.bottom + 20) {
        work += Math.hypot(event.clientX - last.clientX, event.clientY - last.clientY)
        if (work >= 75 && !spot.disabled) act(spot)
      }
      last = event
    })
    function endPointer(event) {
      if (event.pointerId !== pointer) return
      if (holdTimer) {
        cancel(holdTimer)
        cancel(holdBeat)
        holdTimer = undefined
        line.textContent = plan[index].label
      }
      release()
    }
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) listen(stage, type, endPointer)
    render()
  }

  globalThis.Caring = {open, steps}
})()
