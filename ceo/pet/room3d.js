;(()=>{
  'use strict'
  const sides=['front','right','back','left']
  const labels=['잠자리','부엌','욕실','놀이방']
  const slots={
    bed:['front','침대','🛏️','bed'],wall:['front','벽 장식','🖼️','deco'],
    left:['front','왼쪽 자리','🪴','bed'],right:['front','오른쪽 자리','🧸','bed'],
    fridge:['right','냉장고','🧊','bed'],cook:['right','밥솥','🍚','bed'],
    sink:['back','세면대','🚰','bed'],toilet:['back','화장실','🚽','bed'],tub:['back','욕조','🛁','bed'],
    toybox:['left','장난감 상자','🧸','bed'],hang:['left','매달이 장식','🏮','deco'],
    rug:['floor','깔개','🟪','deco']
  }
  const basics={bed:['straw_bed','지푸라기 잠자리','🌾'],toilet:['outhouse','나무 변소','🪵']}
  const face=slot=>Object.hasOwn(slots,slot)?slots[slot][0]:undefined
  function open(box,api){
    const {signal,items}=api
    if(signal.aborted)return
    const calm=api.calm||matchMedia('(prefers-reduced-motion: reduce)').matches
    let room=api.room||{}, yaw=0, pitch=0, frame=0, drag=null, active='', busy=false
    const listen=(el,event,fn)=>el.addEventListener(event,fn,{signal})
    function add(parent,tag,cls,value){
      const el=document.createElement(tag)
      el.className=cls
      if(value)el.textContent=value
      parent.append(el)
      return el
    }
    function button(parent,cls,value,fn){
      const el=add(parent,'button',cls,value)
      el.type='button'
      listen(el,'click',fn)
      return el
    }
    function picture(parent,url,emoji){
      const fallback=add(parent,'span','r-picture',emoji)
      fallback.setAttribute('aria-hidden','true')
      const img=add(parent,'img','r-picture')
      img.alt=''
      img.draggable=false
      img.hidden=true
      listen(img,'load',()=>{img.hidden=false;fallback.hidden=true})
      listen(img,'error',()=>img.remove())
      img.src=url
    }
    const root=add(box,'section',calm?'room3d r-calm':'room3d')
    root.setAttribute('aria-label','방 꾸미기')
    const view=add(root,'div','r-view')
    view.tabIndex=0
    view.setAttribute('aria-label','끌거나 화살표로 방 둘러보기')
    const camera=add(view,'div','r-camera')
    const walls={}
    for(const side of [...sides,'floor','ceiling']){
      walls[side]=add(camera,'div','r-face r-'+side)
      if(side!=='floor'&&side!=='ceiling')add(walls[side],'div','r-paper')
    }
    for(const [side,detail] of [['right','window'],['back','mirror'],['left','door'],['left','clock'],['right','table']]){
      add(walls[side],'div','r-'+detail).setAttribute('aria-hidden','true')
    }
    const pet=add(camera,'div','r-pet')
    pet.append(api.animal(150))
    const head=add(root,'header','r-head')
    const name=add(head,'strong','r-name',labels[0])
    button(head,'r-button','방 닫기',()=>{stop();api.close()})
    const nav=add(root,'nav','r-nav')
    button(nav,'r-button','← 왼쪽 보기',()=>turn(-90))
    button(nav,'r-button','오른쪽 보기 →',()=>turn(90))
    const sheet=add(root,'section','r-sheet')
    sheet.hidden=true
    sheet.setAttribute('role','dialog')
    sheet.setAttribute('aria-label','물건 고르기')
    const sheetHead=add(sheet,'header','r-sheet-head')
    const title=add(sheetHead,'strong','r-title')
    const finish=button(sheetHead,'r-button','고르기 닫기',dismiss)
    const choices=add(sheet,'div','r-choices')
    const status=add(sheet,'p','r-status')
    status.setAttribute('role','status')
    const targets={}
    for(const [slot,[side,label]] of Object.entries(slots)){
      const target=button(walls[side],'r-slot r-slot-'+slot,'',()=>choose(slot))
      targets[slot]=target
      target.setAttribute('aria-label',label)
    }
    function draw(){
      const theme=room.theme??api.theme
      const palette={castle:'#e5dce5',cabin:'#ecd2a8',space_room:'#dce0f6',sea:'#d0e9e6',tree:'#e3e9c8'}
      root.style.setProperty('--r-wall',palette[theme]||'#faead4')
      const paper=walls.front.firstElementChild
      paper.style.backgroundImage=theme&&/^[\w-]+$/.test(theme)?'url("img/room_'+theme+'.webp")':''
      for(const [slot,target] of Object.entries(targets)){
        const basic=basics[slot]
        const id=room[slot]||basic?.[0]
        const label=items.all[id]?.name||basic?.[1]||slots[slot][1]
        target.replaceChildren()
        target.classList.toggle('r-filled',Boolean(id))
        target.setAttribute('aria-label',id?label+' 바꾸기':label+' 채우기')
        if(id)picture(target,room[slot]?items.img(id):'img/item_'+id+'.webp',room[slot]?slots[slot][2]:basic[2])
        else add(target,'span','r-plus','+').setAttribute('aria-hidden','true')
      }
    }
    function choose(slot){
      if(busy)return
      stop()
      active=slot
      title.textContent=slots[slot][1]
      choices.replaceChildren()
      status.textContent=''
      const list=Object.values(items.all).filter(item=>item.slot===slot)
      const owned=list.filter(item=>Object.hasOwn(api.own,item.id))
      for(const item of owned){
        if(item.id===room[slot])continue
        const option=button(choices,'r-option','',()=>place(item.id,true))
        picture(option,items.img(item.id),slots[slot][2])
        add(option,'span','',item.name)
      }
      if(room[slot])button(choices,'r-button','치우기',()=>place(room[slot],false))
      if(!owned.length)button(choices,'r-button','아이템샵에서 골라요',()=>{
        dismiss()
        api.buy(list[0]?.kind||slots[slot][3])
      })
      view.inert=true
      nav.inert=true
      sheet.hidden=false
      finish.focus()
    }
    function dismiss(){
      if(busy)return
      sheet.hidden=true
      view.inert=false
      nav.inert=false
      targets[active]?.focus({preventScroll:true})
      active=''
    }
    async function place(id,on){
      if(busy)return
      busy=true
      choices.inert=true
      finish.disabled=true
      status.textContent='방을 꾸미는 중이에요.'
      try{
        const next=await api.place(id,on)
        if(signal.aborted)return
        room=next
        draw()
      }catch{
        if(!signal.aborted){
          status.textContent='잠깐 쉬었다가 다시 눌러요.'
          choices.inert=false
          finish.disabled=false
          finish.focus()
        }
        return
      }finally{busy=false}
      choices.inert=false
      finish.disabled=false
      dismiss()
      api.chime?.()
    }
    function paint(){
      camera.style.transform='translateZ(calc(var(--r-depth) - var(--r-back))) rotateX('+pitch+'deg) rotateY('+yaw+'deg)'
      pet.style.transform='translate(-50%,-100%) rotateY('+(-yaw)+'deg)'
    }
    function announce(){
      const index=((Math.round(yaw/90)%4)+4)%4
      name.textContent=labels[index]
      for(const side of sides)walls[side].inert=side!==sides[index]
    }
    function stop(){cancelAnimationFrame(frame);frame=0}
    function turn(amount){
      if(active||drag)return
      stop()
      yaw=Math.round(yaw/90)*90+amount
      paint()
      announce()
    }
    listen(root,'keydown',event=>{
      if(event.key==='Escape'&&active){event.stopPropagation();dismiss()}
      if(!active&&(event.key==='ArrowLeft'||event.key==='ArrowRight')){
        event.preventDefault()
        turn(event.key==='ArrowLeft'?-90:90)
      }
    })
    let suppress=0
    view.addEventListener('click',event=>{
      if(performance.now()<suppress){event.preventDefault();event.stopPropagation()}
    },{signal,capture:true})
    listen(view,'pointerdown',event=>{
      if(drag||event.button!==0)return
      stop()
      drag={id:event.pointerId,x:event.clientX,y:event.clientY,time:performance.now(),speed:0,moved:false}
    })
    listen(root,'pointermove',event=>{
      if(drag?.id!==event.pointerId)return
      const dx=event.clientX-drag.x,dy=event.clientY-drag.y
      if(!drag.moved&&Math.hypot(dx,dy)<5)return
      if(!drag.moved){view.setPointerCapture(drag.id);drag.moved=true}
      const now=performance.now()
      yaw-=dx*.35
      pitch=Math.max(-14,Math.min(14,pitch+dy*.24))
      drag.speed=Math.max(-.22,Math.min(.22,-dx*.35/Math.max(8,now-drag.time)))
      Object.assign(drag,{x:event.clientX,y:event.clientY,time:now})
      paint()
    })
    function release(event){
      if(drag?.id!==event.pointerId)return
      const {speed,time,moved}=drag
      drag=null
      const start=performance.now()
      if(moved)suppress=start+280
      announce()
      if(calm||event.type!=='pointerup'||!moved||start-time>85||Math.abs(speed)<.02)return
      const from=yaw
      function glide(now){
        const t=Math.min(1,(now-start)/260)
        yaw=from+speed*105*(1-(1-t)**3)
        paint()
        if(t<1)frame=requestAnimationFrame(glide)
        else announce()
      }
      frame=requestAnimationFrame(glide)
    }
    for(const event of ['pointerup','pointercancel','lostpointercapture'])listen(window,event,release)
    signal.addEventListener('abort',()=>{stop();drag=null;root.remove()},{once:true})
    draw()
    paint()
    announce()
  }
  globalThis.Room3D={open,face}
})()
