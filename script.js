const monthNames=['January','February','March','April','May','June','July','August','September','October','November','December'];
const dowNames=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
const shiftChoices=[
  {val:'', label:'NONE'},
  {val:'DAYOFF', label:'DAYOFF'},
  {val:'MORNING SHIFT (7AM-4PM)', label:'MORNING SHIFT (7AM-4PM)'},
  {val:'SWING SHIFT (3PM-12MN)', label:'SWING SHIFT (3PM-12MN)'},
  {val:'STRAIGHT-DUTY (7AM-12MN)', label:'STRAIGHT-DUTY (7AM-12MN)'}
];
const taskOptions=[
  'Roving and monitoring the assigned area',
  'Inspecting facilities',
  'Minor electrical repairs',
  'Grass-cutting and cleaning of the assigned area',
  'Minor repair of water faucets',
  'Watering plants',
  'Watering vegetables',
  'Cleaning the front and backyard surroundings',
  'Cleaning gutters',
  'Tree Branch Trimming',
  'Water Pipe Repair',
  'Roof Repair',
  'Canal Repair',
  'Canal Cleaning',
  'Vegetable & Ornamental Planting',
  'Public CR Cleaning',
  'Soil Cultivation',
  'Weed Removal',
  'Garden Maintenance',
  'Pathway Clearing',
  'Facility Repair',
  'Drainage Maintenance',
  'Debris Disposal',
  'Garbage Bin Repair',
  'Waste Segregation & Disposal',
  'Garbage Area Cleaning',
  'CCTV Maintenance',
  'CCTV Monitoring',
  'Computer Maintenance',
  'Computer Repair',
  'Printer Maintenance',
  'Printer Repair',
  'IT & Network Support',
  'Technical Support',
];
const taskOptionsLowerSet=new Set(taskOptions.map(t=>t.toLowerCase()));

let totalCalendarPages=1;
let pendingPageCount=2;
let currentPreviewZoom='fit';
let currentPreviewViewport='desktop';

function escapeHTML(str){
  return String(str??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

function readJSON(k,fallback){
  try{
    const raw=localStorage.getItem(k);
    return raw?JSON.parse(raw):fallback;
  }catch{
    return fallback;
  }
}

function closeAllOpenPickers(){
  document.querySelectorAll('.taskpick.dropdown-open, .shift-pick.dropdown-open').forEach(p=>{
    p.classList.remove('dropdown-open','align-left-edge');
    p.closest('.day')?.classList.remove('dropdown-open');
    const tl=p.querySelector('.tasklist');
    if(tl){
      tl.style.display='none';
      tl.style.top='';
      tl.style.bottom='';
      tl.style.transform='';
    }
    const sm=p.querySelector('.shift-menu');
    if(sm){
      sm.style.display='none';
      sm.style.top='';
      sm.style.bottom='';
      sm.style.transform='';
    }
  });
}

function syncThemeUI(){
  const isDark=document.body.classList.contains('theme-dark');
  const iconEl=document.getElementById('themeToggleIcon');
  const labelEl=document.getElementById('themeToggleLabel');
  if(iconEl){
    iconEl.innerHTML=isDark
      ?'<circle cx="12" cy="12" r="5"></circle><line x1="12" y1="1" x2="12" y2="3"></line><line x1="12" y1="21" x2="12" y2="23"></line><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line><line x1="1" y1="12" x2="3" y2="12"></line><line x1="21" y1="12" x2="23" y2="12"></line><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line>'
      :'<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path>';
  }
  if(labelEl) labelEl.textContent=isDark?'Light':'Dark';
}

function toggleThemeMode(){
  const root=document.documentElement;
  root.classList.add('theme-instant-switch');
  document.body.classList.toggle('theme-dark');
  const isDark=document.body.classList.contains('theme-dark');
  localStorage.setItem('workplan-theme',isDark?'dark':'light');
  syncThemeUI();
  requestAnimationFrame(()=>requestAnimationFrame(()=>root.classList.remove('theme-instant-switch')));
}

(function initTheme(){
  const savedTheme=localStorage.getItem('workplan-theme');
  document.body.classList.toggle('theme-dark',savedTheme==='dark');
  syncThemeUI();
})();

function syncPageSelectorUI(){
  const valEl=document.getElementById('selectedPageCountVal');
  const btnLbl=document.getElementById('createCalBtnLabel');
  const tagEl=document.getElementById('newCalendarLeftTag');
  const tagLbl=document.getElementById('newCalendarLeftTagLabel');

  if(valEl) valEl.textContent=String(pendingPageCount);
  if(btnLbl){
    btnLbl.textContent=pendingPageCount===1
      ?'Use 1 Workplan Page'
      :'Create '+pendingPageCount+' Workplans';
  }
  document.querySelectorAll('#pageCountPills .page-count-pill').forEach(btn=>{
    btn.classList.toggle('active',Number(btn.dataset.pages)===pendingPageCount);
  });
  if(tagEl){
    tagEl.classList.toggle('is-active',totalCalendarPages>1);
  }
  if(tagLbl){
    tagLbl.textContent=totalCalendarPages>1
      ?totalCalendarPages+' Workplans'
      :'New Workplan';
  }
  syncWp1BarVisibility();
}

function toggleNewCalPopover(e){
  if(e) e.stopPropagation();
  const pop=document.getElementById('newCalPopover');
  const tag=document.getElementById('newCalendarLeftTag');
  if(!pop) return;
  const willOpen=!pop.classList.contains('open');
  if(willOpen){
    pendingPageCount=Math.max(2,totalCalendarPages||2);
    syncPageSelectorUI();
    pop.classList.add('open');
    if(tag) tag.setAttribute('aria-expanded','true');
  }else{
    pop.classList.remove('open');
    if(tag) tag.setAttribute('aria-expanded','false');
  }
}

function closeNewCalPopover(){
  const pop=document.getElementById('newCalPopover');
  const tag=document.getElementById('newCalendarLeftTag');
  if(pop) pop.classList.remove('open');
  if(tag) tag.setAttribute('aria-expanded','false');
}

function selectPageCount(count){
  pendingPageCount=Math.max(1,Math.min(6,Number(count)||1));
  syncPageSelectorUI();
}

function stepPageCount(delta){
  pendingPageCount=Math.max(1,Math.min(6,pendingPageCount+delta));
  syncPageSelectorUI();
}

function getMonthYearSelectOptionsHTML(selectedYear){
  let html='';
  for(let y=2020;y<=2040;y++){
    html+='<option value="'+y+'"'+(Number(selectedYear)===y?' selected':'')+'>'+y+'</option>';
  }
  return html;
}

function getMonthSelectOptionsHTML(selectedMonth){
  return monthNames.map((name,idx)=>
    '<option value="'+idx+'"'+(Number(selectedMonth)===idx?' selected':'')+'>'+name+'</option>'
  ).join('');
}

function updateCalendarSeparatorMonth(idx){
  const mSel=document.getElementById('month'+idx);
  const ySel=document.getElementById('year'+idx);
  const pillEl=document.getElementById('calSepMonthPill'+idx);
  if(!mSel||!ySel||!pillEl) return;
  pillEl.textContent=monthNames[+mSel.value].toUpperCase()+' '+(+ySel.value);
}

function key(slot=1){
  if(slot>1){
    const yEl=document.getElementById('year'+slot);
    const mEl=document.getElementById('month'+slot);
    return 'workplan-cal'+slot+'-'+(yEl?yEl.value:'')+'-'+(mEl?mEl.value:'');
  }
  return 'workplan-'+document.getElementById('year').value+'-'+document.getElementById('month').value;
}

function customTasksKey(slot=1){
  if(slot>1){
    const yEl=document.getElementById('year'+slot);
    const mEl=document.getElementById('month'+slot);
    return 'workplan-custom-tasks-cal'+slot+'-'+(yEl?yEl.value:'')+'-'+(mEl?mEl.value:'');
  }
  return 'workplan-custom-tasks-'+document.getElementById('year').value+'-'+document.getElementById('month').value;
}

function buildExtraCalendarSections(customSlotStates=null){
  const container=document.getElementById('extraCalendarsContainer');
  if(!container) return;

  const prevState=customSlotStates||{};
  if(!customSlotStates){
    container.querySelectorAll('.extra-cal-section').forEach(sec=>{
      const idx=Number(sec.dataset.calIndex);
      prevState[idx]={
        month:document.getElementById('month'+idx)?.value,
        year:document.getElementById('year'+idx)?.value
      };
    });
  }

  const baseM=+document.getElementById('month').value;
  const baseY=+document.getElementById('year').value;
  const frag=document.createDocumentFragment();
  const indicesToRender=[];

  for(let idx=2;idx<=totalCalendarPages;idx++){
    const offsetMonths=idx-1;
    const defaultTotalM=baseY*12+baseM+offsetMonths;
    const defaultY=Math.floor(defaultTotalM/12);
    const defaultM=defaultTotalM%12;

    const chosenY=prevState[idx]?.year??defaultY;
    const chosenM=prevState[idx]?.month??defaultM;
    const initialMonthText=monthNames[Number(chosenM)].toUpperCase()+' '+chosenY;

    const sec=document.createElement('section');
    sec.className='extra-cal-section';
    sec.id='extraCalendarSection'+idx;
    sec.dataset.calIndex=String(idx);
    sec.setAttribute('aria-label','Workplan #'+idx);

    sec.innerHTML=
      '<div class="cal-month-separator" id="calMonthSeparator'+idx+'">'+
        '<div class="cal-sep-left">'+
          '<span class="cal-sep-tag">WORKPLAN #'+idx+'</span>'+
          '<span class="cal-sep-month-pill" id="calSepMonthPill'+idx+'">'+initialMonthText+'</span>'+
        '</div>'+
        '<div class="extra-cal-banner-actions">'+
          '<button type="button" class="btn-modern-soft" onclick="clearCalendarSlot('+idx+')">Reset #'+idx+'</button>'+
          '<button type="button" class="btn-mini-danger" onclick="removeCalendarSlot('+idx+')">Remove</button>'+
        '</div>'+
      '</div>'+
      '<div class="dashboard-bar">'+
        '<div class="controls">'+
          '<label>Month<select id="month'+idx+'" onchange="renderExtraCalendar('+idx+')">'+getMonthSelectOptionsHTML(chosenM)+'</select></label>'+
          '<label>Year<select id="year'+idx+'" onchange="renderExtraCalendar('+idx+')">'+getMonthYearSelectOptionsHTML(chosenY)+'</select></label>'+
          
        '</div>'+
        '<div class="stats-strip" aria-label="Workplan #'+idx+' Summary">'+
          '<div class="stat-item"><span class="stat-label">Days</span><span class="stat-value" id="statTotalDays'+idx+'">30</span></div>'+
          '<div class="stat-item"><span class="stat-label">Scheduled</span><span class="stat-value is-blue" id="statScheduled'+idx+'">0</span></div>'+
          '<div class="stat-item"><span class="stat-label">Dayoffs</span><span class="stat-value is-red" id="statDayoffs'+idx+'">0</span></div>'+
          '<div class="stat-item"><span class="stat-label">Open</span><span class="stat-value is-muted" id="statOpen'+idx+'">30</span></div>'+
        '</div>'+
      '</div>'+
      '<div class="sheet-card">'+
        '<div class="sheet-title-bar">'+
          '<div class="monthtitle" id="title'+idx+'"></div>'+
          '<button type="button" class="btn-sheet-scanner-ico" onclick="openScheduleScannerForSlot('+idx+')" title="Scan schedule for Sheet #'+idx+' (based on selected Month & Year)" aria-label="Scan schedule for Sheet #'+idx+'">'+
            '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 7V5a2 2 0 0 1 2-2h2"></path><path d="M17 3h2a2 2 0 0 1 2 2v2"></path><path d="M21 17v2a2 2 0 0 1-2 2h-2"></path><path d="M7 21H5a2 2 0 0 1-2-2v-2"></path><line x1="7" y1="12" x2="17" y2="12"></line></svg>'+
          '</button>'+
        '</div>'+
        '<div class="calendar-scroll"><div class="calendar" id="calendar'+idx+'"></div></div>'+
        '<div class="signatures" id="signatures'+idx+'"></div>'+
      '</div>';

    frag.append(sec);
    indicesToRender.push(idx);
  }

  container.replaceChildren(frag);
  indicesToRender.forEach(idx=>renderExtraCalendar(idx));
  syncWp1BarVisibility();
}

function applySelectedCalendarPages(){
  totalCalendarPages=Math.max(1,Math.min(6,pendingPageCount));
  localStorage.setItem('workplan-total-pages',String(totalCalendarPages));
  closeNewCalPopover();
    closeScheduleScanner();
  syncPageSelectorUI();
  buildExtraCalendarSections();

  if(totalCalendarPages>1){
    document.getElementById('extraCalendarSection2')?.scrollIntoView({behavior:'smooth',block:'start'});
    showResetToast(totalCalendarPages+' workplan pages ready.');
  }else{
    showResetToast('Single workplan active.');
  }
}

function removeCalendarSlot(removedIdx){
  if(removedIdx<=1||totalCalendarPages<=1) return;

  const remainingSlots=[];
  for(let i=2;i<=totalCalendarPages;i++){
    if(i===removedIdx) continue;
    const mVal=document.getElementById('month'+i)?.value??'0';
    const yVal=document.getElementById('year'+i)?.value??String(new Date().getFullYear());
    const dataKey='workplan-cal'+i+'-'+yVal+'-'+mVal;
    const customKey='workplan-custom-tasks-cal'+i+'-'+yVal+'-'+mVal;
    remainingSlots.push({
      month:mVal,
      year:yVal,
      data:localStorage.getItem(dataKey),
      customTasks:localStorage.getItem(customKey)
    });
  }

  for(let i=2;i<=6;i++){
    const mEl=document.getElementById('month'+i);
    const yEl=document.getElementById('year'+i);
    if(mEl&&yEl){
      localStorage.removeItem('workplan-cal'+i+'-'+yEl.value+'-'+mEl.value);
      localStorage.removeItem('workplan-custom-tasks-cal'+i+'-'+yEl.value+'-'+mEl.value);
    }
  }

  totalCalendarPages=Math.max(1,totalCalendarPages-1);
  localStorage.setItem('workplan-total-pages',String(totalCalendarPages));
  pendingPageCount=Math.max(2,totalCalendarPages||2);

  const reindexedStates={};
  remainingSlots.forEach((slotObj,idxOffset)=>{
    const newSlotNum=idxOffset+2;
    reindexedStates[newSlotNum]={
      month:slotObj.month,
      year:slotObj.year
    };
    const newDataKey='workplan-cal'+newSlotNum+'-'+slotObj.year+'-'+slotObj.month;
    const newCustomKey='workplan-custom-tasks-cal'+newSlotNum+'-'+slotObj.year+'-'+slotObj.month;
    if(slotObj.data!==null){
      localStorage.setItem(newDataKey,slotObj.data);
    }
    if(slotObj.customTasks!==null){
      localStorage.setItem(newCustomKey,slotObj.customTasks);
    }
  });

  syncPageSelectorUI();
  buildExtraCalendarSections(reindexedStates);
  showResetToast('Workplan #'+removedIdx+' removed.');
}

function getAllTaskOptions(savedCustomTasks){
  const extras=Array.isArray(savedCustomTasks)?savedCustomTasks:[];
  const merged=[...taskOptions];
  const seenLower=new Set(taskOptionsLowerSet);
  extras.forEach(item=>{
    if(typeof item==='string'){
      const trimmed=item.trim();
      const lower=trimmed.toLowerCase();
      if(trimmed&&!seenLower.has(lower)){
        seenLower.add(lower);
        merged.push(trimmed);
      }
    }
  });
  return merged;
}

function isCustomTask(taskText){
  const trimmed=(taskText||'').trim().toLowerCase();
  if(!trimmed) return false;
  return !taskOptionsLowerSet.has(trimmed);
}

function getEffectiveOffset(y,m){
  return new Date(y,m,1).getDay();
}

function getDaysInMonth(y,m){
  return new Date(y,m+1,0).getDate();
}

function computeTaskFontPx(text){
  if(!text||!text.trim()) return 11.2;
  const lines=text.split('\n').reduce((n,line)=>n+Math.max(1,Math.ceil(line.length/26)),0);
  if(lines>=15) return 7.6;
  if(lines>=12) return 8.2;
  if(lines>=9) return 9.0;
  if(lines>=6) return 9.8;
  if(lines>=4) return 10.6;
  return 11.4;
}

function getHeaderSafeTop(){
  const hdr=document.querySelector('header');
  if(!hdr) return 10;
  const r=hdr.getBoundingClientRect();
  return Math.max(10,Math.round(r.bottom+8));
}

function isBottomCalendarRow(el){
  const dayEl=el&&el.closest?el.closest('.day[data-day]'):null;
  if(!dayEl) return false;
  const calEl=dayEl.closest('.calendar');
  if(calEl){
    const days=[...calEl.querySelectorAll('.day[data-day]')];
    const idx=days.indexOf(dayEl);
    if(idx>=0&&days.length-idx<=7) return true;
  }
  const d=Number(dayEl.dataset.day||0);
  return d>=25;
}

function positionShiftMenu(toggleEl,menuEl,pickWrap,dayCell){
  if(!toggleEl||!menuEl) return;
  if(pickWrap) pickWrap.classList.remove('align-left-edge');
  menuEl.style.left='0';
  menuEl.style.right='auto';
  menuEl.style.transform='';
  menuEl.style.display='flex';

  const rect=toggleEl.getBoundingClientRect();
  const safeTop=getHeaderSafeTop();
  const safeBottom=window.innerHeight-10;
  const spaceAbove=Math.max(0,rect.top-safeTop-4);
  const spaceBelow=Math.max(0,safeBottom-rect.bottom-4);
  const isBottomRow=isBottomCalendarRow(dayCell||toggleEl);
  const openUpward=isBottomRow||(spaceBelow<190&&spaceAbove>spaceBelow+50);

  if(openUpward){
    menuEl.style.top='auto';
    menuEl.style.bottom='calc(100% + 4px)';
    menuEl.style.maxHeight=Math.max(160,Math.min(240,spaceAbove||240))+'px';
  }else{
    menuEl.style.bottom='auto';
    menuEl.style.top='calc(100% + 4px)';
    menuEl.style.maxHeight=Math.max(160,Math.min(240,spaceBelow||240))+'px';
  }

  const menuW=Math.min(menuEl.offsetWidth||185,Math.max(150,window.innerWidth-20));
  const margin=10;
  const rightOverflow=(rect.left+menuW)-(window.innerWidth-margin);

  if(rightOverflow>0&&pickWrap){
    const rightAlignedLeft=rect.right-menuW;
    if(rightAlignedLeft>=margin){
      pickWrap.classList.add('align-left-edge');
      menuEl.style.left='auto';
      menuEl.style.right='0';
    }else{
      const clampedLeft=Math.max(margin,Math.min(rect.left,window.innerWidth-menuW-margin));
      const shiftLeft=clampedLeft-rect.left;
      menuEl.style.transform='translateX('+Math.round(shiftLeft)+'px)';
    }
  }

  if(pickWrap) pickWrap.classList.add('dropdown-open');
  if(dayCell) dayCell.classList.add('dropdown-open');
}

function refreshOpenShiftMenusPosition(){
  document.querySelectorAll('.shift-pick.dropdown-open').forEach(function(p){
    const toggle=p.querySelector('.shift-toggle');
    const menu=p.querySelector('.shift-menu');
    if(!toggle||!menu) return;
    positionShiftMenu(toggle,menu,p,p.closest('.day'));
  });
}
function positionTaskDropdown(toggleEl,listEl,pickWrap){
  if(!toggleEl||!listEl||!pickWrap) return;
  pickWrap.classList.remove('align-left-edge');
  listEl.style.left='0';
  listEl.style.right='auto';
  listEl.style.transform='';

  const rect=toggleEl.getBoundingClientRect();
  const safeTop=getHeaderSafeTop();
  const safeBottom=window.innerHeight-10;
  const spaceAbove=Math.max(0,rect.top-safeTop-5);
  const spaceBelow=Math.max(0,safeBottom-rect.bottom-5);
  const isBottomRow=isBottomCalendarRow(pickWrap||toggleEl);
  const openUpward=isBottomRow||(spaceBelow<220&&spaceAbove>spaceBelow+60);

  if(openUpward){
    listEl.style.top='auto';
    listEl.style.bottom='calc(100% + 5px)';
    listEl.style.maxHeight=Math.max(180,Math.min(310,spaceAbove||310))+'px';
  }else{
    listEl.style.bottom='auto';
    listEl.style.top='calc(100% + 5px)';
    listEl.style.maxHeight=Math.max(180,Math.min(310,spaceBelow||310))+'px';
  }

  const menuW=Math.min(296,window.innerWidth-20);
  listEl.style.width=menuW+'px';

  const margin=10;
  const rightOverflow=(rect.left+menuW)-(window.innerWidth-margin);

  if(rightOverflow>0){
    const rightAlignedLeft=rect.right-menuW;
    if(rightAlignedLeft>=margin){
      pickWrap.classList.add('align-left-edge');
      listEl.style.left='auto';
      listEl.style.right='0';
    }else{
      const clampedLeft=Math.max(margin,Math.min(rect.left,window.innerWidth-menuW-margin));
      const shiftLeft=clampedLeft-rect.left;
      listEl.style.transform='translateX('+Math.round(shiftLeft)+'px)';
    }
  }
}

function syncWp1BarVisibility(){
  const wp1Bar=document.getElementById('wp1ActionBar');
  if(!wp1Bar) return;
  wp1Bar.classList.toggle('is-visible',totalCalendarPages>1);
}

function updateDashboardStatsForContainer(calId,ids){
  const calEl=document.getElementById(calId);
  if(!calEl) return;
  const dayCells=calEl.querySelectorAll('.day[data-day]');
  const total=dayCells.length;
  let scheduled=0;
  let dayoffs=0;

  dayCells.forEach(cell=>{
    const shiftVal=(cell.querySelector('.shift-select')?.value||'').toUpperCase();
    const taVal=(cell.querySelector('textarea')?.value||'').trim().toUpperCase();
    if(shiftVal==='DAYOFF'||taVal==='OFF'){
      dayoffs++;
    }else if(shiftVal!==''||taVal!==''){
      scheduled++;
    }
  });

  const open=Math.max(0,total-scheduled-dayoffs);
  const elTotal=document.getElementById(ids.total);
  const elSched=document.getElementById(ids.scheduled);
  const elOff=document.getElementById(ids.dayoffs);
  const elOpen=document.getElementById(ids.open);
  if(elTotal) elTotal.textContent=total;
  if(elSched) elSched.textContent=scheduled;
  if(elOff) elOff.textContent=dayoffs;
  if(elOpen) elOpen.textContent=open;
}

let _dashStatsRafId=0;
let _lastDashStatsCache=Object.create(null);

function flushDashboardStatsNow(){
  _dashStatsRafId=0;
  const containers=[{
    cid:'calendar',
    ids:{total:'statTotalDays',scheduled:'statScheduled',dayoffs:'statDayoffs',open:'statOpen'}
  }];
  for(let idx=2;idx<=totalCalendarPages;idx++){
    containers.push({
      cid:'calendar'+idx,
      ids:{total:'statTotalDays'+idx,scheduled:'statScheduled'+idx,dayoffs:'statDayoffs'+idx,open:'statOpen'+idx}
    });
  }
  containers.forEach(({cid,ids})=>{
    const cal=document.getElementById(cid);
    if(!cal) return;
    const days=[...cal.querySelectorAll('.day[data-day]')];
    const total=days.length;
    let scheduled=0,dayoffs=0;
    days.forEach(d=>{
      const sel=d.querySelector('.shift-select');
      const v=sel?String(sel.value||'').toUpperCase():'';
      const taVal=(d.querySelector('textarea')?.value||'').trim().toUpperCase();
      if(v==='DAYOFF'||taVal==='OFF') dayoffs++;
      else if(v!==''||taVal!=='') scheduled++;
    });
    const open=Math.max(0,total-scheduled-dayoffs);
    const sig=total+'|'+scheduled+'|'+dayoffs+'|'+open;
    if(_lastDashStatsCache[cid]===sig) return;
    _lastDashStatsCache[cid]=sig;
    const elTotal=document.getElementById(ids.total);
    const elSched=document.getElementById(ids.scheduled);
    const elOff=document.getElementById(ids.dayoffs);
    const elOpen=document.getElementById(ids.open);
    if(elTotal) elTotal.textContent=total;
    if(elSched) elSched.textContent=scheduled;
    if(elOff) elOff.textContent=dayoffs;
    if(elOpen) elOpen.textContent=open;
  });
  syncWp1BarVisibility();
}

function updateDashboardStats(){
  if(_dashStatsRafId) return;
  const raf=typeof requestAnimationFrame==='function'?requestAnimationFrame:fn=>setTimeout(fn,0);
  _dashStatsRafId=raf(flushDashboardStatsNow);
}

function getShiftColorMeta(val){
  const v=String(val||'').toUpperCase();
  if(v==='DAYOFF') return {key:'red',name:'Red',swatch:'#dc2626',bg:'rgba(239,68,68,0.14)',border:'rgba(220,38,38,0.45)',text:'#b91c1c'};
  if(v.includes('MORNING')) return {key:'blue',name:'Blue',swatch:'#2563eb',bg:'rgba(59,130,246,0.14)',border:'rgba(37,99,235,0.45)',text:'#1d4ed8'};
  if(v.includes('SWING')) return {key:'amber',name:'Amber',swatch:'#d97706',bg:'rgba(245,158,11,0.16)',border:'rgba(217,119,6,0.48)',text:'#b45309'};
  if(v.includes('STRAIGHT')) return {key:'purple',name:'Purple',swatch:'#7c3aed',bg:'rgba(139,92,246,0.16)',border:'rgba(124,58,237,0.48)',text:'#6d28d9'};
  return {key:'slate',name:'Slate',swatch:'#64748b',bg:'rgba(100,116,139,0.12)',border:'rgba(100,116,139,0.32)',text:'#475569'};
}

function formatShiftWithColorName(val){
  if(!val) return 'SHIFT';
  return val;
}

function setShiftUI(cell,val){
  if(!cell) return;
  const hidden=cell.querySelector('.shift-select');
  const toggle=cell.querySelector('.shift-toggle');
  const meta=getShiftColorMeta(val);
  if(hidden) hidden.value=val;
  if(toggle){
    toggle.textContent=formatShiftWithColorName(val)+' ▾';
    toggle.title=val?`${val} — Color: ${meta.name}`:'Choose shift';
    toggle.dataset.shiftColor=meta.key;
    toggle.classList.toggle('is-dayoff',val.toUpperCase()==='DAYOFF');
    toggle.classList.remove('shift-color-blue','shift-color-amber','shift-color-purple','shift-color-red','shift-color-slate');
    toggle.classList.add('shift-color-'+meta.key);
  }
  cell.dataset.shiftColor=meta.key;
  cell.querySelectorAll('.shift-menu-item').forEach(btn=>{
    btn.classList.toggle('active',btn.dataset.val===val);
  });
}

function applyDayoffAppearance(shiftEl,taEl){
  const isDayoff=(shiftEl.value||'').toUpperCase()==='DAYOFF';
  shiftEl.classList.toggle('is-dayoff',isDayoff);
  if(isDayoff){
    taEl.classList.remove('task-note-hidden');
    taEl.value='OFF';
    taEl.style.color='red';
    taEl.style.fontWeight='700';
    taEl.style.textAlign='center';
  }else if(taEl.value.trim().toUpperCase()==='OFF'){
    taEl.value='';
    taEl.style.color='';
    taEl.style.fontWeight='';
    taEl.style.textAlign=document.getElementById('textAlign').value||'left';
    taEl.classList.add('task-note-hidden');
  }
}

function createTaskOptionRow(taskText,isChecked,slot=1){
  const custom=isCustomTask(taskText);
  const lab=document.createElement('label');
  if(custom) lab.className='is-custom-task-row';

  const cb=document.createElement('input');
  cb.type='checkbox';
  cb.value=taskText;
  cb.checked=Boolean(isChecked);

  if(!custom){
    const txtSpan=document.createElement('span');
    txtSpan.className='custom-task-text';
    txtSpan.textContent=taskText;
    lab.append(cb,txtSpan);
    return lab;
  }

  const leftWrap=document.createElement('span');
  leftWrap.className='custom-task-check-wrap';
  const txtSpan=document.createElement('span');
  txtSpan.className='custom-task-text';
  txtSpan.textContent=taskText;
  leftWrap.append(cb,txtSpan);

  const actions=document.createElement('span');
  actions.className='custom-task-actions';

  const editBtn=document.createElement('button');
  editBtn.type='button';
  editBtn.className='custom-item-action-btn custom-item-edit-btn';
  editBtn.title='Edit custom task';
  editBtn.textContent='✎';
  editBtn.onclick=(e)=>{
    e.preventDefault();
    e.stopPropagation();
    openInlineEditCustomTask(lab,cb.value,slot);
  };

  const delBtn=document.createElement('button');
  delBtn.type='button';
  delBtn.className='custom-item-action-btn custom-item-del-btn';
  delBtn.title='Delete custom task';
  delBtn.textContent='✕';
  delBtn.onclick=(e)=>{
    e.preventDefault();
    e.stopPropagation();
    deleteCustomTaskEverywhere(cb.value,slot);
  };

  actions.append(editBtn,delBtn);
  lab.append(leftWrap,actions);
  return lab;
}

function openInlineEditCustomTask(labelEl,oldTaskText,slot=1){
  const parent=labelEl.parentNode;
  if(!parent) return;

  const wasChecked=Boolean(labelEl.querySelector('input[type="checkbox"]')?.checked);

  const editRow=document.createElement('div');
  editRow.className='custom-inline-edit-row';
  editRow.onclick=(e)=>e.stopPropagation();

  const input=document.createElement('input');
  input.type='text';
  input.className='custom-inline-edit-input';
  input.value=oldTaskText;

  const saveBtn=document.createElement('button');
  saveBtn.type='button';
  saveBtn.className='custom-inline-save-btn';
  saveBtn.textContent='Save';

  const cancelBtn=document.createElement('button');
  cancelBtn.type='button';
  cancelBtn.className='custom-inline-cancel-btn';
  cancelBtn.textContent='✕';

  const commitEdit=()=>{
    const newVal=input.value.trim();
    if(!newVal){
      input.focus();
      return;
    }
    if(newVal.toLowerCase()!==oldTaskText.toLowerCase()){
      const currentCustomList=readJSON(customTasksKey(slot),[]);
      const duplicateExists=getAllTaskOptions(currentCustomList).some(
        t=>t.toLowerCase()===newVal.toLowerCase()&&t.toLowerCase()!==oldTaskText.toLowerCase()
      );
      if(duplicateExists){
        showResetToast('Task already exists.');
        input.focus();
        return;
      }
    }
    renameCustomTaskEverywhere(oldTaskText,newVal,slot,wasChecked,editRow);
  };

  saveBtn.onclick=(e)=>{
    e.stopPropagation();
    commitEdit();
  };
  cancelBtn.onclick=(e)=>{
    e.stopPropagation();
    const restored=createTaskOptionRow(oldTaskText,wasChecked,slot);
    if(editRow.parentNode) editRow.parentNode.replaceChild(restored,editRow);
  };
  input.onkeydown=(e)=>{
    if(e.key==='Enter'){
      e.preventDefault();
      e.stopPropagation();
      commitEdit();
    }else if(e.key==='Escape'){
      e.preventDefault();
      e.stopPropagation();
      cancelBtn.click();
    }
  };

  editRow.append(input,saveBtn,cancelBtn);
  parent.replaceChild(editRow,labelEl);
  input.focus();
  input.select();
}

function renameCustomTaskEverywhere(oldText,newText,slot=1,wasChecked=false,activeEditRow=null){
  const oldLower=oldText.trim().toLowerCase();
  const currentCustomList=readJSON(customTasksKey(slot),[]);
  const updatedCustomList=currentCustomList.map(item=>
    item.trim().toLowerCase()===oldLower?newText:item
  );
  localStorage.setItem(customTasksKey(slot),JSON.stringify(updatedCustomList));

  const calEl=document.getElementById(slot>1?'calendar'+slot:'calendar');
  calEl?.querySelectorAll('.day[data-day]').forEach(dayCell=>{
    const itemsWrap=dayCell.querySelector('.task-checkbox-items');
    if(itemsWrap){
      if(activeEditRow&&activeEditRow.parentNode===itemsWrap){
        itemsWrap.replaceChild(createTaskOptionRow(newText,wasChecked,slot),activeEditRow);
      }
      itemsWrap.querySelectorAll('label').forEach(lab=>{
        const cb=lab.querySelector('input[type="checkbox"]');
        const txt=lab.querySelector('.custom-task-text');
        if(cb&&cb.value.trim().toLowerCase()===oldLower){
          const checkedState=cb.checked;
          cb.value=newText;
          cb.checked=checkedState;
          if(txt) txt.textContent=newText;
        }
      });
    }

    const ta=dayCell.querySelector('textarea');
    if(ta&&!ta.classList.contains('task-note-hidden')&&ta.value.trim().toUpperCase()!=='OFF'){
      const mode=dayCell.dataset.caseMode||'upper';
      const formattedNew=applyCaseByMode(newText,mode);
      let changed=false;
      const updatedLines=ta.value.split('\n').map(line=>{
        const stripped=line.replace(/^-+/,'').trim();
        if(stripped.toLowerCase()===oldLower){
          changed=true;
          return (line.startsWith('-')?'-':'')+formattedNew;
        }
        return line;
      });
      if(changed) ta.value=updatedLines.join('\n');
    }

    const checkedCount=dayCell.querySelectorAll('.task-checkbox-items input[type="checkbox"]:checked').length;
    const tgl=dayCell.querySelector('.tasktoggle');
    if(tgl) tgl.textContent=checkedCount?'Choose task ('+checkedCount+' selected) ▼':'Choose task ▼';
  });

  saveLocal();
  showResetToast('Custom task updated.');
}

function deleteCustomTaskEverywhere(taskText,slot=1){
  const targetLower=taskText.trim().toLowerCase();
  const currentCustomList=readJSON(customTasksKey(slot),[]);
  const filteredCustomList=currentCustomList.filter(
    item=>item.trim().toLowerCase()!==targetLower
  );
  localStorage.setItem(customTasksKey(slot),JSON.stringify(filteredCustomList));

  const calEl=document.getElementById(slot>1?'calendar'+slot:'calendar');
  calEl?.querySelectorAll('.day[data-day]').forEach(dayCell=>{
    const itemsWrap=dayCell.querySelector('.task-checkbox-items');
    if(itemsWrap){
      itemsWrap.querySelectorAll('label').forEach(lab=>{
        const cb=lab.querySelector('input[type="checkbox"]');
        if(cb&&cb.value.trim().toLowerCase()===targetLower) lab.remove();
      });
    }

    const ta=dayCell.querySelector('textarea');
    if(ta&&!ta.classList.contains('task-note-hidden')&&ta.value.trim().toUpperCase()!=='OFF'){
      const lines=ta.value.split('\n');
      const remainingLines=lines.filter(line=>line.replace(/^-+/,'').trim().toLowerCase()!==targetLower);
      if(remainingLines.length!==lines.length){
        ta.value=remainingLines.join('\n');
        if(!ta.value.trim()) ta.classList.add('task-note-hidden');
      }
    }

    const checkedCount=dayCell.querySelectorAll('.task-checkbox-items input[type="checkbox"]:checked').length;
    const tgl=dayCell.querySelector('.tasktoggle');
    if(tgl) tgl.textContent=checkedCount?'Choose task ('+checkedCount+' selected) ▼':'Choose task ▼';
  });

  saveLocal();
  showResetToast('Custom task deleted.');
}

function applyCaseByMode(str,mode){
  if(mode==='lower') return str.toLowerCase();
  if(mode==='autocap'){
    return str.toLowerCase().replace(/(^|[\s\-\/(\[])([a-z])/g,(m,sep,ch)=>sep+ch.toUpperCase());
  }
  return str.toUpperCase();
}

function renderCalendarInto({monthId,yearId,titleId,calId,slot}){
  const m=+document.getElementById(monthId).value;
  const y=+document.getElementById(yearId).value;
  const offset=getEffectiveOffset(y,m);
  const daysInMonth=getDaysInMonth(y,m);

  document.getElementById(titleId).innerHTML='WORKPLAN for the Month of <span class="monthtitle-period"><strong>'+monthNames[m].toUpperCase()+'</strong> '+y+'</span>';

  const cal=document.getElementById(calId);
  const frag=document.createDocumentFragment();

  dowNames.forEach(d=>{
    const el=document.createElement('div');
    el.className='dow';
    el.textContent=d;
    frag.append(el);
  });

  const saved=readJSON(key(slot),{});
  const savedCustomTasks=readJSON(customTasksKey(slot),[]);
  const availableTasks=getAllTaskOptions(savedCustomTasks);

  for(let i=0;i<offset;i++){
    const filler=document.createElement('div');
    filler.className='day filler';
    frag.append(filler);
  }

  for(let day=1;day<=daysInMonth;day++){
    const cell=document.createElement('div');
    const dowIndex=(offset+day-1)%7;
    cell.className='day'+((dowIndex===0||dowIndex===6)?' is-weekend':'');
    cell.dataset.day=day;

    const n=document.createElement('div');
    n.className='daynum';
    n.contentEditable='true';
    n.textContent=saved[day]?.number??day;
    n.oninput=()=>saveLocal();

    const headrow=document.createElement('div');
    headrow.className='dayhead';
    headrow.append(n);

    const shiftWrap=document.createElement('div');
    shiftWrap.className='shift-pick';

    const shift=document.createElement('input');
    shift.type='hidden';
    shift.className='shift-select';
    const rawSavedShift=saved[day]?.shift||'';
    shift.value=rawSavedShift.toUpperCase()==='DAYOFF'?'DAYOFF':rawSavedShift;

    const shiftToggle=document.createElement('button');
    shiftToggle.type='button';
    shiftToggle.className='shift-toggle';
    shiftToggle.textContent=(shift.value||'SHIFT')+' ▾';
    shiftToggle.title=shift.value||'Choose shift';
    shiftToggle.classList.toggle('is-dayoff',shift.value==='DAYOFF');

    const shiftMenu=document.createElement('div');
    shiftMenu.className='shift-menu';

    const hasShiftBoxBelow=(day+7)<=daysInMonth;
    let shiftIncludeBelowCb=null;
    if(hasShiftBoxBelow){
      const shiftStickyHdr=document.createElement('div');
      shiftStickyHdr.className='shift-sticky-header';
      shiftStickyHdr.onclick=(e)=>e.stopPropagation();

      const shiftBelowBar=document.createElement('label');
      shiftBelowBar.className='shift-include-below-bar';

      shiftIncludeBelowCb=document.createElement('input');
      shiftIncludeBelowCb.type='checkbox';
      shiftIncludeBelowCb.className='shift-include-below-cb';
      shiftIncludeBelowCb.style.cssText='margin:0;accent-color:var(--accent);cursor:pointer;';
      shiftIncludeBelowCb.checked=typeof saved[day]?.shiftIncludeBelow==='boolean'
        ?saved[day].shiftIncludeBelow
        :(day<=7);
      shiftIncludeBelowCb.onchange=(e)=>{
        e.stopPropagation();
        saveLocal();
      };

      const shiftBelowTxt=document.createElement('span');
      shiftBelowTxt.textContent=(day<=7)
        ?'Auto-include boxes below (column)'
        :'Include succeeding boxes below';
      shiftBelowBar.append(shiftIncludeBelowCb,shiftBelowTxt);
      shiftStickyHdr.append(shiftBelowBar);
      shiftMenu.append(shiftStickyHdr);
    }

    shiftChoices.forEach(ch=>{
      const cMeta=getShiftColorMeta(ch.val);
      const item=document.createElement('button');
      item.type='button';
      item.className='shift-menu-item'+(ch.val==='DAYOFF'?' is-dayoff-opt':'')+(shift.value===ch.val?' active':'');
      item.dataset.val=ch.val;
      const dot=document.createElement('span');
      dot.className='shift-color-dot';
      dot.style.background=cMeta.swatch;
      const lbl=document.createElement('span');
      lbl.textContent=ch.label;
      item.append(dot,lbl);
      item.onclick=(e)=>{
        e.stopPropagation();
        shift.value=ch.val;
        shiftWrap.classList.remove('dropdown-open');
        cell.classList.remove('dropdown-open');
        shiftMenu.style.display='none';
        if(typeof shift.onchange==='function') shift.onchange();
      };
      shiftMenu.append(item);
    });

    shiftToggle.onclick=(e)=>{
      e.stopPropagation();
      const willOpen=!shiftWrap.classList.contains('dropdown-open');
      closeAllOpenPickers();
      if(willOpen){
        shiftWrap.classList.add('dropdown-open');
        cell.classList.add('dropdown-open');
        shiftMenu.style.display='flex';
        positionShiftMenu(shiftToggle,shiftMenu,shiftWrap,cell);
        requestAnimationFrame(()=>positionShiftMenu(shiftToggle,shiftMenu,shiftWrap,cell));
      }
    };

    shiftWrap.append(shift,shiftToggle,shiftMenu);

    const pick=document.createElement('div');
    pick.className='taskpick';

    const summary=document.createElement('button');
    summary.type='button';
    summary.className='tasktoggle';
    const initialSelected=saved[day]?.selectedTasks||[];
    summary.textContent=initialSelected.length?'Choose task ('+initialSelected.length+' selected) ▼':'Choose task ▼';
    pick.append(summary);

    const list=document.createElement('div');
    list.className='tasklist';
    list.style.display='none';
    pick.append(list);

    const caseModes=['upper','lower','autocap'];
    let caseMode=saved[day]?.caseMode&&caseModes.includes(saved[day].caseMode)?saved[day].caseMode:'upper';
    cell.dataset.caseMode=caseMode;

    const stickyHeader=document.createElement('div');
    stickyHeader.className='task-sticky-header';

    const topBar=document.createElement('div');
    topBar.className='task-top-bar';

    const caseBtn=document.createElement('button');
    caseBtn.type='button';
    caseBtn.className='case-toggle-btn';
    caseBtn.title='Cycle UPPERCASE / LOWERCASE / AUTOCAPITALIZE';

    function syncCaseBtnUI(){
      caseBtn.classList.remove('is-upper','is-lower','is-autocap');
      if(caseMode==='lower'){
        caseBtn.classList.add('is-lower');
        caseBtn.textContent='LOWERCASE';
      }else if(caseMode==='autocap'){
        caseBtn.classList.add('is-autocap');
        caseBtn.textContent='AUTOCAPITALIZE';
      }else{
        caseBtn.classList.add('is-upper');
        caseBtn.textContent='UPPERCASE';
      }
    }
    syncCaseBtnUI();

    const clearBtn=document.createElement('button');
    clearBtn.type='button';
    clearBtn.className='clear-tasks-btn';
    clearBtn.textContent='Clear';

    const apply=document.createElement('button');
    apply.type='button';
    apply.className='apply-btn';
    apply.textContent='Apply';

    topBar.append(caseBtn,clearBtn,apply);
    stickyHeader.append(topBar);

    const hasBoxBelow=(day+7)<=daysInMonth;
    let includeBelowCb=null;
    if(hasBoxBelow){
      const belowBar=document.createElement('label');
      belowBar.className='include-below-bar';
      includeBelowCb=document.createElement('input');
      includeBelowCb.type='checkbox';
      includeBelowCb.className='include-below-cb';
      includeBelowCb.checked=typeof saved[day]?.includeBelow==='boolean'
        ?saved[day].includeBelow
        :(day<=7);
      includeBelowCb.onchange=()=>saveLocal();
      const belowTxt=document.createElement('span');
      belowTxt.className='custom-task-text';
      belowTxt.textContent=(day<=7)
        ?'Auto-include boxes below (column)'
        :'Include succeeding boxes below';
      belowBar.append(includeBelowCb,belowTxt);
      stickyHeader.append(belowBar);
    }

    list.append(stickyHeader);

    summary.onclick=(e)=>{
      e.stopPropagation();
      const isHidden=list.style.display==='none';
      closeAllOpenPickers();
      if(isHidden){
        list.style.display='block';
        pick.classList.add('dropdown-open');
        cell.classList.add('dropdown-open');
        positionTaskDropdown(summary,list,pick);
        requestAnimationFrame(()=>positionTaskDropdown(summary,list,pick));
      }
    };

    const itemsContainer=document.createElement('div');
    itemsContainer.className='task-checkbox-items';
    const taskRowsFrag=document.createDocumentFragment();
    availableTasks.forEach(task=>{
      taskRowsFrag.append(createTaskOptionRow(task,initialSelected.includes(task),slot));
    });
    itemsContainer.append(taskRowsFrag);
    list.append(itemsContainer);

    const limitNotice=document.createElement('div');
    limitNotice.className='dropdown-limit-notice';
    limitNotice.textContent='Maximum of 7 tasks only.';
    list.append(limitNotice);

    const customAddRow=document.createElement('div');
    customAddRow.className='custom-task-add-row';

    const customInput=document.createElement('input');
    customInput.type='text';
    customInput.className='custom-task-input';
    customInput.placeholder='Add custom task…';

    const customAddBtn=document.createElement('button');
    customAddBtn.type='button';
    customAddBtn.className='custom-task-btn';
    customAddBtn.textContent='+ Add';

    function addCustomTask(){
      const rawCustom=customInput.value.trim();
      if(!rawCustom) return;
      const checkedCount=itemsContainer.querySelectorAll('input[type="checkbox"]:checked').length;
      if(checkedCount>=7){
        showResetToast('Maximum of 7 tasks only.');
        return;
      }

      const existingRow=[...itemsContainer.querySelectorAll('input[type="checkbox"]')].find(
        c=>c.value.toLowerCase()===rawCustom.toLowerCase()
      );

      if(existingRow){
        existingRow.checked=true;
      }else{
        const currentCustomList=readJSON(customTasksKey(slot),[]);
        if(!currentCustomList.some(t=>t.toLowerCase()===rawCustom.toLowerCase())){
          currentCustomList.push(rawCustom);
          localStorage.setItem(customTasksKey(slot),JSON.stringify(currentCustomList));
        }
        cal.querySelectorAll('.day[data-day]').forEach(otherDay=>{
          const otherItems=otherDay.querySelector('.task-checkbox-items');
          if(!otherItems) return;
          const matchCb=[...otherItems.querySelectorAll('input[type="checkbox"]')].find(
            c=>c.value.toLowerCase()===rawCustom.toLowerCase()
          );
          if(!matchCb){
            otherItems.append(createTaskOptionRow(rawCustom,otherDay===cell,slot));
          }else if(otherDay===cell){
            matchCb.checked=true;
          }
        });
      }

      customInput.value='';
      const newCount=itemsContainer.querySelectorAll('input[type="checkbox"]:checked').length;
      summary.textContent=newCount?'Choose task ('+newCount+' selected) ▼':'Choose task ▼';
      saveLocal();
    }

    customAddBtn.onclick=(e)=>{
      e.stopPropagation();
      addCustomTask();
    };
    customInput.onkeydown=(e)=>{
      if(e.key==='Enter'){
        e.preventDefault();
        addCustomTask();
      }
    };

    customAddRow.append(customInput,customAddBtn);
    list.append(customAddRow);

    const ta=document.createElement('textarea');
    ta.placeholder='Shift / task / notes…';
    ta.value=saved[day]?.text||'';
    if(shift.value==='DAYOFF'||ta.value.trim().toUpperCase()==='OFF'){
      ta.value='OFF';
      ta.style.color='red';
      ta.style.fontWeight='700';
      ta.style.textAlign='center';
    }else if(!ta.value.trim()){
      ta.classList.add('task-note-hidden');
    }

    function applyTaskCaseNow(){
      const currentAlign=document.getElementById('textAlign').value||'left';
      const applyBelow=hasBoxBelow&&includeBelowCb?includeBelowCb.checked:false;
      const step=applyBelow?7:(daysInMonth+1);

      for(let targetDay=day;targetDay<=daysInMonth;targetDay+=step){
        const targetCell=cal.querySelector('.day[data-day="'+targetDay+'"]');
        const targetTa=targetCell?.querySelector('textarea');
        if(!targetTa) continue;
        targetCell.dataset.caseMode=caseMode;
        const currentVal=targetTa.value.trim();
        if(!currentVal||currentVal.toUpperCase()==='OFF') continue;

        targetTa.value=currentVal.split('\n').map(line=>applyCaseByMode(line,caseMode)).join('\n');
        targetTa.classList.remove('task-note-hidden');
        targetTa.style.color='';
        targetTa.style.fontWeight='';
        targetTa.style.textAlign=currentAlign;
      }
      saveLocal();
    }

    caseBtn.onclick=(e)=>{
      e.stopPropagation();
      const nextIdx=(caseModes.indexOf(caseMode)+1)%caseModes.length;
      caseMode=caseModes[nextIdx];
      cell.dataset.caseMode=caseMode;
      syncCaseBtnUI();
      applyTaskCaseNow();
    };

    clearBtn.onclick=(e)=>{
      e.stopPropagation();
      itemsContainer.querySelectorAll('input[type="checkbox"]').forEach(c=>{c.checked=false;});
      summary.textContent='Choose task ▼';
      if(ta.value.trim().toUpperCase()!=='OFF'){
        ta.value='';
        ta.classList.add('task-note-hidden');
      }
      saveLocal();
    };

    shift.onchange=()=>{
      const val=shift.value;
      const fillColumn=hasShiftBoxBelow&&shiftIncludeBelowCb?shiftIncludeBelowCb.checked:false;
      const step=fillColumn?7:(daysInMonth+1);
      for(let targetDay=day;targetDay<=daysInMonth;targetDay+=step){
        const targetCell=cal.querySelector('.day[data-day="'+targetDay+'"]');
        const targetShift=targetCell?.querySelector('.shift-select');
        const targetTa=targetCell?.querySelector('textarea');
        if(targetShift&&targetTa){
          setShiftUI(targetCell,val);
          applyDayoffAppearance(targetShift,targetTa);
          if(val==='DAYOFF'){
            targetCell.querySelectorAll('.task-checkbox-items input[type="checkbox"]').forEach(b=>{b.checked=false;});
            const tgl=targetCell.querySelector('.tasktoggle');
            if(tgl) tgl.textContent='Choose task ▼';
          }
        }
      }
      saveLocal();
    };

    apply.onclick=()=>{
      const raw=[...itemsContainer.querySelectorAll('input[type="checkbox"]:checked')].map(c=>c.value);
      const selected=raw.map(t=>applyCaseByMode(t,caseMode));
      const currentAlign=document.getElementById('textAlign').value||'left';

      if(selected.length){
        const bundle=selected.map(t=>'-'+t).join('\n');
        const applyBelow=hasBoxBelow&&includeBelowCb?includeBelowCb.checked:false;
        const step=applyBelow?7:(daysInMonth+1);
        for(let targetDay=day;targetDay<=daysInMonth;targetDay+=step){
          const targetCell=cal.querySelector('.day[data-day="'+targetDay+'"]');
          const target=targetCell?.querySelector('textarea');
          const targetShiftVal=(targetCell?.querySelector('.shift-select')?.value||'').toUpperCase();
          if(target){
            const existing=target.value.trim().toUpperCase();
            const isDayOff=targetShiftVal==='DAYOFF'||existing==='OFF'||existing.split(/\r?\n/).some(line=>line.trim()==='OFF');
            if(targetDay!==day&&isDayOff) continue;

            if(targetDay===day&&targetShiftVal==='DAYOFF'){
              setShiftUI(targetCell,'');
            }

            targetCell.dataset.caseMode=caseMode;
            target.classList.remove('task-note-hidden');
            target.value=bundle;
            target.style.color='';
            target.style.fontWeight='';
            target.style.textAlign=currentAlign;

            const targetToggle=targetCell.querySelector('.tasktoggle');
            if(targetToggle) targetToggle.textContent='Choose task ('+raw.length+' selected) ▼';

            targetCell.querySelectorAll('.task-checkbox-items input[type="checkbox"]').forEach(box=>{
              box.checked=raw.some(sel=>sel.toLowerCase()===box.value.toLowerCase());
            });
          }
        }
      }else{
        ta.value='';
        ta.style.color='';
        ta.style.fontWeight='';
        ta.style.textAlign=currentAlign;
        ta.classList.add('task-note-hidden');
        summary.textContent='Choose task ▼';
      }

      list.style.display='none';
      pick.classList.remove('dropdown-open','align-left-edge');
      cell.classList.remove('dropdown-open');
      saveLocal();
    };

    ta.oninput=()=>{
      ta.classList.remove('task-note-hidden');
      const isOff=ta.value.trim().toUpperCase()==='OFF';
      ta.style.color=isOff?'red':'';
      ta.style.fontWeight=isOff?'700':'';
      ta.style.textAlign=isOff?'center':(document.getElementById('textAlign').value||'left');
      saveLocal();
    };

    headrow.append(shiftWrap);
    cell.append(headrow,pick,ta);
    frag.append(cell);
  }

  const totalCells=offset+daysInMonth;
  const trailingCount=(7-(totalCells%7))%7;
  for(let i=0;i<trailingCount;i++){
    const filler=document.createElement('div');
    filler.className='day filler';
    frag.append(filler);
  }

  cal.replaceChildren(frag);
}

function renderSignaturesInto(sigContainerId){
  const sig=document.getElementById(sigContainerId);
  if(!sig) return;
  sig.innerHTML=
    '<div class="signature"><div contenteditable="true" oninput="saveSignatures()">Prepared by:</div><div class="name" contenteditable="true" oninput="handleSignatoryNameInput(this)">FULLNAME</div><div class="role" contenteditable="true" oninput="saveSignatures()">Position</div></div>'+
    '<div class="signature"><div contenteditable="true" oninput="saveSignatures()">Noted by:</div><div class="name" contenteditable="true" oninput="handleSignatoryNameInput(this)">DIVINA P. SILOS</div><div class="role" contenteditable="true" oninput="saveSignatures()">Center Head</div></div>';

  const savedSig=readJSON('workplan-signatures',[['Prepared by:','FULLNAME','Position'],['Noted by:','DIVINA P. SILOS','Center Head']]);
  if(Array.isArray(savedSig[0])){
    sig.querySelectorAll('.signature').forEach((f,i)=>
      f.querySelectorAll('[contenteditable]').forEach((el,j)=>{
        const defaultVal=(i===0&&j===1)?'FULLNAME':((i===0&&j===2)?'Position':((i===1&&j===1)?'DIVINA P. SILOS':el.textContent));
        const val=savedSig[i]?.[j]||defaultVal;
        el.textContent=(j===1)?val.toUpperCase():val;
      })
    );
  }
}

function syncAllSignatureBlocks(sourceEl){
  const allSigs=document.querySelectorAll('.signatures');
  if(!sourceEl) return;
  const sourceSigCard=sourceEl.closest('.signature');
  const allCardsInSource=sourceSigCard?Array.from(sourceSigCard.parentElement.children):[];
  const cardIdx=sourceSigCard?allCardsInSource.indexOf(sourceSigCard):-1;
  const editablesInCard=sourceSigCard?Array.from(sourceSigCard.querySelectorAll('[contenteditable]')):[];
  const fieldIdx=editablesInCard.indexOf(sourceEl);

  if(cardIdx>=0&&fieldIdx>=0){
    allSigs.forEach(sigGroup=>{
      const targetCard=sigGroup.children[cardIdx];
      const targetEditables=targetCard?targetCard.querySelectorAll('[contenteditable]'):[];
      const targetEl=targetEditables[fieldIdx];
      if(targetEl&&targetEl!==sourceEl&&targetEl.textContent!==sourceEl.textContent){
        targetEl.textContent=sourceEl.textContent;
      }
    });
  }
}

function renderExtraCalendar(idx){
  updateCalendarSeparatorMonth(idx);
  renderCalendarInto({
    monthId:'month'+idx,
    yearId:'year'+idx,
    titleId:'title'+idx,
    calId:'calendar'+idx,
    slot:idx
  });
  renderSignaturesInto('signatures'+idx);
  const savedAlign=localStorage.getItem('workplan-text-align')||'left';
  document.querySelectorAll('#calendar'+idx+' .day textarea').forEach(t=>{
    if(t.value.trim().toUpperCase()!=='OFF') t.style.textAlign=savedAlign;
  });
  updateDashboardStats();
}

function render(){
  renderCalendarInto({
    monthId:'month',
    yearId:'year',
    titleId:'title',
    calId:'calendar',
    slot:1
  });

  let sig=document.getElementById('signatures');
  if(!sig){
    sig=document.createElement('div');
    sig.id='signatures';
    sig.className='signatures';
    document.getElementById('calendar').closest('.sheet-card').appendChild(sig);
  }
  renderSignaturesInto('signatures');

  const savedAlign=localStorage.getItem('workplan-text-align')||'left';
  const alignEl=document.getElementById('textAlign');
  if(alignEl) alignEl.value=savedAlign;
  syncTextAlignTap(savedAlign);
  document.documentElement.style.setProperty('--workplan-align',savedAlign);
  document.querySelectorAll('.day textarea').forEach(t=>{
    if(t.value.trim().toUpperCase()!=='OFF') t.style.textAlign=savedAlign;
  });

  buildExtraCalendarSections();
  updateDashboardStats();
}

function handleSignatoryNameInput(el){
  if(!el) return;
  const upper=el.textContent.toUpperCase();
  if(el.textContent!==upper){
    const sel=window.getSelection();
    let offset=0;
    if(sel&&sel.rangeCount>0){
      const range=sel.getRangeAt(0);
      if(el.contains(range.startContainer)) offset=range.startOffset;
    }
    el.textContent=upper;
    if(sel&&el.firstChild){
      const pos=Math.min(offset,el.firstChild.length||0);
      const newRange=document.createRange();
      newRange.setStart(el.firstChild,pos);
      newRange.collapse(true);
      sel.removeAllRanges();
      sel.addRange(newRange);
    }
  }
  syncAllSignatureBlocks(el);
  saveSignatures();
}

function saveSignatures(){
  const sig=document.querySelectorAll('#signatures .signature');
  localStorage.setItem('workplan-signatures',JSON.stringify(Array.from(sig,s=>Array.from(s.children,c=>c.textContent))));
}

function serializeCalendarCells(calSelector){
  const saved={};
  document.querySelectorAll(calSelector).forEach(c=>{
    const ta=c.querySelector('textarea');
    const belowBox=c.querySelector('.include-below-cb');
    const shiftBelowBox=c.querySelector('.shift-include-below-cb');
    saved[c.dataset.day]={
      number:c.querySelector('.daynum').textContent,
      text:ta.value,
      selectedTasks:Array.from(c.querySelectorAll('.task-checkbox-items input[type="checkbox"]:checked'),x=>x.value),
      shift:c.querySelector('.shift-select')?.value||'',
      caseMode:c.dataset.caseMode||'upper',
      includeBelow:belowBox?belowBox.checked:undefined,
      shiftIncludeBelow:shiftBelowBox?shiftBelowBox.checked:undefined
    };
  });
  return saved;
}

function saveLocal(){
  localStorage.setItem(key(1),JSON.stringify(serializeCalendarCells('#calendar .day[data-day]')));
  for(let idx=2;idx<=totalCalendarPages;idx++){
    if(document.querySelector('#calendar'+idx+' .day[data-day]')){
      localStorage.setItem(key(idx),JSON.stringify(serializeCalendarCells('#calendar'+idx+' .day[data-day]')));
    }
  }
  updateDashboardStats();
}

function showResetToast(msg){
  const toast=document.getElementById('taskLimitToast');
  if(!toast) return;
  toast.textContent=msg;
  toast.classList.add('show');
  clearTimeout(window.__resetToastTimer);
  window.__resetToastTimer=setTimeout(()=>toast.classList.remove('show'),2200);
}

function openConfirmDialog({title,desc,onConfirm}){
  const overlay=document.getElementById('resetConfirmOverlay');
  const titleEl=document.getElementById('resetConfirmTitle');
  const descEl=document.getElementById('resetConfirmDesc');
  const cancelBtn=document.getElementById('resetCancelBtn');
  const confirmBtn=document.getElementById('resetConfirmBtn');
  if(!overlay||!cancelBtn||!confirmBtn){
    onConfirm();
    return;
  }
  if(titleEl) titleEl.textContent=title;
  if(descEl) descEl.textContent=desc;
  overlay.classList.add('open');
  const cleanup=()=>{
    overlay.classList.remove('open');
    cancelBtn.onclick=null;
    confirmBtn.onclick=null;
    overlay.onclick=null;
  };
  cancelBtn.onclick=cleanup;
  overlay.onclick=(e)=>{if(e.target===overlay) cleanup();};
  confirmBtn.onclick=()=>{
    cleanup();
    onConfirm();
  };
}

function clearAllPages(){
  const count=totalCalendarPages;
  openConfirmDialog({
    title:count>1?'Reset all '+count+' workplans?':'Reset schedule?',
    desc:count>1
      ?'This will clear all saved shifts and tasks across all '+count+' active workplan pages.'
      :'This will clear all saved shifts and tasks for the selected month.',
    onConfirm:()=>{
      localStorage.removeItem(key(1));
      for(let idx=2;idx<=totalCalendarPages;idx++){
        localStorage.removeItem(key(idx));
      }
      render();
      showResetToast(count>1?'All '+count+' workplans reset.':'Month schedule reset.');
    }
  });
}

function clearCalendarSlot(idx){
  openConfirmDialog({
    title:'Reset Workplan #'+idx+'?',
    desc:'This will clear all saved shifts and tasks for Workplan #'+idx+'.',
    onConfirm:()=>{
      localStorage.removeItem(key(idx));
      if(idx===1){
        renderCalendarInto({
          monthId:'month',
          yearId:'year',
          titleId:'title',
          calId:'calendar',
          slot:1
        });
        const savedAlign=localStorage.getItem('workplan-text-align')||'left';
        document.querySelectorAll('#calendar .day textarea').forEach(t=>{
          if(t.value.trim().toUpperCase()!=='OFF') t.style.textAlign=savedAlign;
        });
        updateDashboardStats();
      }else{
        renderExtraCalendar(idx);
      }
      showResetToast('Workplan #'+idx+' reset.');
    }
  });
}

function syncTextAlignTap(val){
  document.querySelectorAll('#textAlignTap button').forEach(btn=>{
    btn.classList.toggle('active',btn.dataset.align===val);
  });
}

function setTextAlignTap(val){
  const hidden=document.getElementById('textAlign');
  if(hidden) hidden.value=val;
  syncTextAlignTap(val);
  applyAlign();
}

function applyAlign(){
  const a=document.getElementById('textAlign').value;
  document.documentElement.style.setProperty('--workplan-align',a);
  document.querySelectorAll('.day textarea').forEach(t=>{
    if(t.value.trim().toUpperCase()!=='OFF') t.style.textAlign=a;
  });
  localStorage.setItem('workplan-text-align',a);
  if(document.getElementById('a4PreviewModal')?.classList.contains('open')){
    buildA4PreviewSheet();
    updatePreviewScale();
  }
}

function buildSheetMarkup(titleId='title',calId='calendar',sigId='signatures'){
  const titleHTML=document.getElementById(titleId)?.innerHTML||'';
  const align=document.getElementById('textAlign').value||'left';

  const cells=Array.from(document.querySelectorAll('#'+calId+' .day'));
  const totalWeeks=Math.max(1,Math.ceil(cells.length/7));

  let gridHTML=dowNames.map(d=>'<div class="pv-dow">'+d+'</div>').join('');

  cells.forEach(cell=>{
    if(cell.classList.contains('filler')){
      gridHTML+='<div class="pv-cell"></div>';
      return;
    }
    const num=cell.querySelector('.daynum')?.textContent||'';
    const rawShiftVal=cell.querySelector('.shift-select')?.value||'';
    const isDayoffShift=rawShiftVal.toUpperCase()==='DAYOFF';
    const shiftVal=isDayoffShift?'':rawShiftVal;
    const ta=cell.querySelector('textarea');
    let rawText=(ta&&!ta.classList.contains('task-note-hidden'))?ta.value.replace(/\n\n+/g,'\n').trim():'';
    if(isDayoffShift&&!rawText) rawText='OFF';
    const isOff=isDayoffShift||rawText.toUpperCase()==='OFF';
    const totalChars=rawText.length;
    const lineCount=rawText?rawText.split('\n').reduce((n,line)=>n+Math.max(1,Math.ceil(line.length/26)),0):0;
    let fontPx=computeTaskFontPx(rawText);
    if(!isOff&&rawText){
      if(totalChars>360||lineCount>14) fontPx=Math.max(7.2,fontPx-0.6);
      else if(totalChars>220||lineCount>10) fontPx=Math.max(7.8,fontPx-0.4);
      else if(totalChars<=120&&lineCount<=4) fontPx=Math.min(11.8,fontPx+0.5);

      const activeRows=Math.max(1,totalWeeks);
      const taskCount=rawText.split('\n').filter(l=>l.trim()).length;
      if(taskCount<=7&&activeRows<=5){
        fontPx=Math.max(fontPx,lineCount<=10?10.0:8.8);
      }else if(taskCount<=7){
        fontPx=Math.max(fontPx,8.5);
      }
    }

    const effectiveAlign=isOff?'center':align;
    const lineHeight=isOff?'1.1':(lineCount>=9?'1.08':'1.14');
    const sidePad=isOff?'0px':(effectiveAlign==='center'?'2px':'5px');

    const safeNum=escapeHTML(num);
    const safeShift=escapeHTML(shiftVal);
    const safeBody=escapeHTML(rawText);

    gridHTML+='<div class="pv-cell">'+
      '<div class="pv-head">'+
        '<span class="pv-num">'+safeNum+'</span>'+
        (safeShift?'<span class="pv-shift pv-shift-'+getShiftColorMeta(shiftVal).key+'">'+safeShift+'</span>':'')+
      '</div>'+
      (safeBody?'<div class="pv-body'+(isOff?' is-off':'')+'" data-base-font="'+fontPx+'" data-base-lh="'+lineHeight+'" style="font-size:'+fontPx+'px;line-height:'+lineHeight+';text-align:'+effectiveAlign+';padding-left:'+sidePad+';padding-right:'+sidePad+';"><div class="pv-body-inner" style="text-align:'+effectiveAlign+';">'+safeBody+'</div></div>':'')+
    '</div>';
  });

  const sigEls=document.querySelectorAll('#'+sigId+' .signature');
  let sigHTML='';
  sigEls.forEach(s=>{
    const parts=s.querySelectorAll('[contenteditable]');
    const lbl=escapeHTML(parts[0]?.textContent||'');
    const nm=escapeHTML(parts[1]?.textContent||'');
    const rl=escapeHTML(parts[2]?.textContent||'');
    sigHTML+='<div class="pv-sig"><div>'+lbl+'</div><div class="pv-sig-name">'+nm+'</div><div>'+rl+'</div></div>';
  });

  return '<div class="pv-title">'+titleHTML+'</div>'+
    '<div class="pv-grid" style="grid-template-rows:7mm repeat('+totalWeeks+',minmax(0,1fr))">'+gridHTML+'</div>'+
    '<div class="pv-sigs">'+sigHTML+'</div>';
}

function getActiveCalendarSheetsData(){
  const list=[{titleId:'title',calId:'calendar',sigId:'signatures'}];
  for(let idx=2;idx<=totalCalendarPages;idx++){
    list.push({titleId:'title'+idx,calId:'calendar'+idx,sigId:'signatures'+idx});
  }
  return list;
}

function buildAllPrintSheetsMarkup(){
  return getActiveCalendarSheetsData().map((s,i)=>{
    const sheetMarkup='<div class="a4-sheet">'+buildSheetMarkup(s.titleId,s.calId,s.sigId)+'</div>';
    return i===0?sheetMarkup:'<div class="print-page-break">'+sheetMarkup+'</div>';
  }).join('');
}

function collectSheetStyleCSS(){
  let css='';
  for(const sheet of document.styleSheets){
    try{
      for(const rule of sheet.cssRules){
        if(rule.type===CSSRule.MEDIA_RULE&&rule.media&&rule.media.mediaText.includes('print')) continue;
        css+=rule.cssText+'\n';
      }
    }catch{}
  }
  css+=`
    *, *::before, *::after { box-sizing: border-box !important; }
    .a4-sheet {
      width: 297mm !important;
      height: 210mm !important;
      padding: 4.5mm 5.5mm !important;
      background: #ffffff !important;
      color: #111111 !important;
      overflow: hidden !important;
    }
    .a4-sheet .pv-grid {
      border-top: 0.5px solid #444 !important;
      border-left: 0.5px solid #444 !important;
      overflow: hidden !important;
    }
    .a4-sheet .pv-dow,
    .a4-sheet .pv-cell {
      border-right: 0.5px solid #444 !important;
      border-bottom: 0.5px solid #444 !important;
      box-sizing: border-box !important;
      overflow: hidden !important;
      max-width: 100% !important;
      min-width: 0 !important;
      min-height: 0 !important;
    }
    .a4-sheet .pv-body {
      overflow: hidden !important;
      max-width: 100% !important;
      min-height: 0 !important;
      overflow-wrap: break-word !important;
      word-break: break-word !important;
    }
    .a4-sheet .pv-body-inner {
      overflow: hidden !important;
      max-width: 100% !important;
      overflow-wrap: break-word !important;
      word-break: break-word !important;
    }
  `;
  return css;
}

function rasterizeSheetToCanvas(sheetEl,styleCSS,renderW,renderH){
  return new Promise(resolve=>{
    const clone=sheetEl.cloneNode(true);
    clone.style.position='static';
    clone.style.left='auto';
    clone.style.top='auto';
    clone.style.transform='none';
    clone.style.margin='0';
    clone.style.boxShadow='none';
    clone.style.width='297mm';
    clone.style.height='210mm';
    clone.style.boxSizing='border-box';
    clone.style.overflow='hidden';

    const scaleRatio=(renderW/1122.5197).toFixed(6);
    const xhtml=
      `<svg xmlns="http://www.w3.org/2000/svg" width="${renderW}" height="${renderH}" viewBox="0 0 ${renderW} ${renderH}">`+
      `<foreignObject x="0" y="0" width="297mm" height="210mm" transform="scale(${scaleRatio})">`+
      `<div xmlns="http://www.w3.org/1999/xhtml" style="width:297mm;height:210mm;background:#ffffff;overflow:hidden;box-sizing:border-box;">`+
      `<style>${styleCSS}</style>`+
      clone.outerHTML+
      `</div></foreignObject></svg>`;

    const svgBlob=new Blob([xhtml],{type:'image/svg+xml;charset=utf-8'});
    const url=URL.createObjectURL(svgBlob);
    const img=new Image();
    img.decoding='async';

    let settled=false;
    const finish=canvasOut=>{
      if(settled) return;
      settled=true;
      URL.revokeObjectURL(url);
      resolve(canvasOut);
    };

    const timer=setTimeout(()=>finish(null),3000);

    img.onload=()=>{
      clearTimeout(timer);
      try{
        const canvas=document.createElement('canvas');
        canvas.width=renderW;
        canvas.height=renderH;
        const ctx=canvas.getContext('2d');
        ctx.fillStyle='#ffffff';
        ctx.fillRect(0,0,renderW,renderH);
        ctx.drawImage(img,0,0,renderW,renderH);

        const sample=ctx.getImageData(Math.floor(renderW*0.5),Math.floor(renderH*0.25),1,1).data;
        if(sample[0]===255&&sample[1]===255&&sample[2]===255){
          const edgeSample=ctx.getImageData(Math.floor(renderW*0.14),Math.floor(renderH*0.14),1,1).data;
          if(edgeSample[0]===255&&edgeSample[1]===255&&edgeSample[2]===255){
            return finish(null);
          }
        }
        finish(canvas);
      }catch{
        finish(null);
      }
    };

    img.onerror=()=>{
      clearTimeout(timer);
      finish(null);
    };

    img.src=url;
  });
}

function drawFallbackSheetOntoCanvas(sheetEl,renderW,renderH){
  const canvas=document.createElement('canvas');
  canvas.width=renderW;
  canvas.height=renderH;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#ffffff';
  ctx.fillRect(0,0,renderW,renderH);

  const sheetRect=sheetEl.getBoundingClientRect();
  const sx=renderW/Math.max(1,sheetRect.width);
  const sy=renderH/Math.max(1,sheetRect.height);

  const titleEl=sheetEl.querySelector('.pv-title');
  if(titleEl){
    const tRect=titleEl.getBoundingClientRect();
    const fSize=Math.max(14,(parseFloat(getComputedStyle(titleEl).fontSize)||13.3)*sy*1.15);
    ctx.fillStyle='#111111';
    ctx.font=`700 ${fSize.toFixed(1)}px Inter, Arial, sans-serif`;
    ctx.textAlign='center';
    ctx.textBaseline='middle';
    ctx.fillText(
      (titleEl.textContent||'').replace(/\s+/g,' ').trim(),
      (tRect.left-sheetRect.left+tRect.width/2)*sx,
      (tRect.top-sheetRect.top+tRect.height/2)*sy
    );
  }

  const gridEl=sheetEl.querySelector('.pv-grid');
  if(gridEl){
    const gRect=gridEl.getBoundingClientRect();
    const gx=(gRect.left-sheetRect.left)*sx;
    const gy=(gRect.top-sheetRect.top)*sy;
    const gw=gRect.width*sx;
    const gh=gRect.height*sy;

    ctx.strokeStyle='#444444';
    ctx.lineWidth=Math.max(1,0.75*sx);
    ctx.strokeRect(gx,gy,gw,gh);

    gridEl.querySelectorAll('.pv-dow').forEach(dowEl=>{
      const dRect=dowEl.getBoundingClientRect();
      const dx=(dRect.left-sheetRect.left)*sx;
      const dy=(dRect.top-sheetRect.top)*sy;
      const dw=dRect.width*sx;
      const dh=dRect.height*sy;
      ctx.strokeRect(dx,dy,dw,dh);

      const fSize=Math.max(10,(parseFloat(getComputedStyle(dowEl).fontSize)||10.6)*sy*1.1);
      ctx.fillStyle='#111111';
      ctx.font=`600 ${fSize.toFixed(1)}px Inter, Arial, sans-serif`;
      ctx.textAlign='center';
      ctx.textBaseline='middle';
      ctx.fillText((dowEl.textContent||'').trim(),dx+dw/2,dy+dh/2);
    });

    gridEl.querySelectorAll('.pv-cell').forEach(cellEl=>{
      const cRect=cellEl.getBoundingClientRect();
      const cx=(cRect.left-sheetRect.left)*sx;
      const cy=(cRect.top-sheetRect.top)*sy;
      const cw=cRect.width*sx;
      const ch=cRect.height*sy;

      ctx.strokeStyle='#444444';
      ctx.lineWidth=Math.max(1,0.75*sx);
      ctx.strokeRect(cx,cy,cw,ch);

      const numEl=cellEl.querySelector('.pv-num');
      const shiftEl=cellEl.querySelector('.pv-shift');
      const bodyEl=cellEl.querySelector('.pv-body');
      const innerEl=bodyEl?(bodyEl.querySelector('.pv-body-inner')||bodyEl):null;

      if(numEl&&numEl.textContent.trim()){
        const nRect=numEl.getBoundingClientRect();
        const nSize=Math.max(9.5,(parseFloat(getComputedStyle(numEl).fontSize)||9.6)*sy*1.1);
        ctx.fillStyle='#111111';
        ctx.font=`600 ${nSize.toFixed(1)}px Inter, Arial, sans-serif`;
        ctx.textAlign='left';
        ctx.textBaseline='top';
        ctx.fillText(numEl.textContent.trim(),(nRect.left-sheetRect.left)*sx,(nRect.top-sheetRect.top)*sy);
      }

      if(shiftEl&&shiftEl.textContent.trim()){
        const sRect=shiftEl.getBoundingClientRect();
        const sSize=Math.max(8,(parseFloat(getComputedStyle(shiftEl).fontSize)||6.9)*sy*1.1);
        ctx.fillStyle='#2563eb';
        ctx.font=`italic 600 ${sSize.toFixed(1)}px Inter, Arial, sans-serif`;
        ctx.textAlign='center';
        ctx.textBaseline='top';
        ctx.fillText(
          shiftEl.textContent.trim(),
          (sRect.left-sheetRect.left+sRect.width/2)*sx,
          (sRect.top-sheetRect.top)*sy
        );
      }

      if(bodyEl&&innerEl){
        const rawText=(innerEl.textContent||'').trim();
        if(rawText){
          const isOff=bodyEl.classList.contains('is-off');
          const bSize=Math.max(8.5,(parseFloat(bodyEl.style.fontSize||getComputedStyle(bodyEl).fontSize)||10)*sy*1.12);
          const lineH=Math.max(bSize*1.08,(parseFloat(bodyEl.style.lineHeight||getComputedStyle(bodyEl).lineHeight)||bSize*1.14)*sy);
          const alignVal=isOff?'center':((bodyEl.style.textAlign||getComputedStyle(bodyEl).textAlign||'left').toLowerCase());

          const bRect=bodyEl.getBoundingClientRect();
          const boxX=(bRect.left-sheetRect.left)*sx+4;
          const boxY=(bRect.top-sheetRect.top)*sy+2;
          const boxW=Math.max(16,bRect.width*sx-8);
          const boxH=Math.max(12,bRect.height*sy-4);

          ctx.save();
          ctx.beginPath();
          ctx.rect(cx+1,cy+1,Math.max(1,cw-2),Math.max(1,ch-2));
          ctx.clip();

          ctx.fillStyle=isOff?'#ff0000':'#111111';
          ctx.font=`${isOff?'700':'400'} ${bSize.toFixed(1)}px Inter, Arial, sans-serif`;
          ctx.textBaseline='top';

          const wrappedLines=[];
          rawText.split('\n').forEach(srcLine=>{
            const clean=srcLine.trim();
            if(!clean) return;
            let current='';
            for(const ch of clean){
              const candidate=current+ch;
              if(ctx.measureText(candidate).width>boxW&&current.length>0){
                wrappedLines.push(current);
                current=ch;
              }else{
                current=candidate;
              }
            }
            if(current) wrappedLines.push(current);
          });

          const totalTextH=wrappedLines.length*lineH;
          const startY=boxY+Math.max(0,(boxH-totalTextH)/2);

          wrappedLines.forEach((ln,idxLine)=>{
            let drawX=boxX;
            ctx.textAlign='left';
            if(alignVal==='center'){
              drawX=boxX+boxW/2;
              ctx.textAlign='center';
            }else if(alignVal==='right'){
              drawX=boxX+boxW;
              ctx.textAlign='right';
            }
            ctx.fillText(ln,drawX,startY+idxLine*lineH);
          });
          ctx.restore();
        }
      }
    });
  }

  sheetEl.querySelectorAll('.pv-sig').forEach(sigEl=>{
    if(sigEl.children.length>=3){
      [0,1,2].forEach(idxC=>{
        const el=sigEl.children[idxC];
        const r=el.getBoundingClientRect();
        const txt=(el.textContent||'').trim();
        if(!txt) return;
        const fSize=Math.max(10.5,(parseFloat(getComputedStyle(el).fontSize)||10.9)*sy*1.12);
        const cx=(r.left-sheetRect.left+r.width/2)*sx;
        const cy=(r.top-sheetRect.top+r.height/2)*sy;
        ctx.fillStyle='#111111';
        ctx.font=`${idxC===1?'700':'400'} ${fSize.toFixed(1)}px Inter, Arial, sans-serif`;
        ctx.textAlign='center';
        ctx.textBaseline='middle';
        ctx.fillText(txt,cx,cy);
        if(idxC===1){
          const textW=ctx.measureText(txt).width;
          ctx.strokeStyle='#111111';
          ctx.lineWidth=Math.max(1,0.9*sx);
          ctx.beginPath();
          ctx.moveTo(cx-textW/2,cy+fSize*0.62);
          ctx.lineTo(cx+textW/2,cy+fSize*0.62);
          ctx.stroke();
        }
      });
    }
  });

  return canvas;
}

function canvasToJpegBytes(canvas){
  return new Promise(resolve=>{
    canvas.toBlob(blob=>{
      if(!blob) return resolve(null);
      blob.arrayBuffer().then(buf=>resolve(new Uint8Array(buf))).catch(()=>resolve(null));
    },'image/jpeg',0.94);
  });
}

function concatUint8Arrays(chunks){
  const totalLen=chunks.reduce((sum,c)=>sum+c.length,0);
  const out=new Uint8Array(totalLen);
  let offset=0;
  for(const c of chunks){
    out.set(c,offset);
    offset+=c.length;
  }
  return out;
}

async function generateWorkplanPdfBlob(){
  const pageW=841.89;
  const pageH=595.28;
  const renderW=1684;
  const renderH=1191;

  const measureHost=document.createElement('div');
  measureHost.style.cssText='position:fixed;left:-99999px;top:0;width:297mm;visibility:hidden;pointer-events:none;';
  const sheetsData=getActiveCalendarSheetsData();
  const sheetElements=sheetsData.map(s=>{
    const el=document.createElement('div');
    el.className='a4-sheet';
    el.style.position='relative';
    el.style.transform='none';
    el.innerHTML=buildSheetMarkup(s.titleId,s.calId,s.sigId);
    measureHost.append(el);
    return el;
  });
  document.body.append(measureHost);
  sheetElements.forEach(el=>fitPreviewSheetTextSizes(el));

  const styleCSS=collectSheetStyleCSS();
  const renderedPages=[];

  for(const sheetEl of sheetElements){
    let canvas=await rasterizeSheetToCanvas(sheetEl,styleCSS,renderW,renderH);
    if(!canvas){
      canvas=drawFallbackSheetOntoCanvas(sheetEl,renderW,renderH);
    }
    const jpegBytes=await canvasToJpegBytes(canvas);
    if(jpegBytes){
      renderedPages.push({jpegBytes,w:renderW,h:renderH});
    }
  }

  document.body.removeChild(measureHost);

  const encoder=new TextEncoder();
  const parts=[];
  const offsets=[0];
  let byteLen=0;

  const pushChunk=u8=>{
    parts.push(u8);
    byteLen+=u8.length;
  };
  const pushStr=s=>pushChunk(encoder.encode(s));

  const objects=[];
  const allocId=()=>{
    objects.push(null);
    return objects.length;
  };

  const catalogId=allocId();
  const pagesId=allocId();
  const pageEntries=[];

  for(const rp of renderedPages){
    const imgId=allocId();
    const contentId=allocId();
    const pageId=allocId();
    pageEntries.push({imgId,contentId,pageId,w:rp.w,h:rp.h,jpegBytes:rp.jpegBytes});
  }

  pushStr('%PDF-1.4\n');

  const writeObj=(id,headerStr,binaryBody,footerStr='')=>{
    offsets[id]=byteLen;
    pushStr(`${id} 0 obj\n${headerStr}`);
    if(binaryBody) pushChunk(binaryBody);
    pushStr(`${footerStr}\nendobj\n`);
  };

  writeObj(catalogId,`<< /Type /Catalog /Pages ${pagesId} 0 R >>`);
  writeObj(pagesId,`<< /Type /Pages /Kids [${pageEntries.map(p=>`${p.pageId} 0 R`).join(' ')}] /Count ${pageEntries.length} >>`);

  for(const pe of pageEntries){
    const streamCmd=`q ${pageW.toFixed(2)} 0 0 ${pageH.toFixed(2)} 0 0 cm /Im1 Do Q\n`;
    const streamCmdBytes=encoder.encode(streamCmd);

    writeObj(
      pe.imgId,
      `<< /Type /XObject /Subtype /Image /Width ${pe.w} /Height ${pe.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${pe.jpegBytes.length} >>\nstream\n`,
      pe.jpegBytes,
      '\nendstream'
    );

    writeObj(
      pe.contentId,
      `<< /Length ${streamCmdBytes.length} >>\nstream\n`,
      streamCmdBytes,
      'endstream'
    );

    writeObj(
      pe.pageId,
      `<< /Type /Page /Parent ${pagesId} 0 R /MediaBox [0 0 ${pageW.toFixed(2)} ${pageH.toFixed(2)}] `+
      `/Resources << /XObject << /Im1 ${pe.imgId} 0 R >> >> /Contents ${pe.contentId} 0 R >>`
    );
  }

  const xrefStart=byteLen;
  let xrefStr=`xref\n0 ${objects.length+1}\n0000000000 65535 f \n`;
  for(let i=1;i<=objects.length;i++){
    xrefStr+=`${String(offsets[i]).padStart(10,'0')} 00000 n \n`;
  }
  pushStr(xrefStr+`trailer\n<< /Size ${objects.length+1} /Root ${catalogId} 0 R >>\nstartxref\n${xrefStart}\n%%EOF`);

  return new Blob([concatUint8Arrays(parts)],{type:'application/pdf'});
}

function downloadPdfFallback(blob,fileName){
  const url=URL.createObjectURL(blob);
  const a=document.createElement('a');
  a.href=url;
  a.download=fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(()=>URL.revokeObjectURL(url),4000);
}

async function sendFromPreview(){
  const primaryTitle=(document.getElementById('title')?.textContent||'Workplan_Schedule').trim();
  const baseName=primaryTitle.replace(/[^a-z0-9]+/gi,'_').replace(/^_|_$/g,'')||'Workplan_Schedule';
  const fileName=baseName+'.pdf';

  const pdfBlob=await generateWorkplanPdfBlob();
  const pdfFile=new File([pdfBlob],fileName,{type:'application/pdf'});

  try{
    if(navigator.canShare&&navigator.canShare({files:[pdfFile]})&&navigator.share){
      await navigator.share({
        title:primaryTitle,
        files:[pdfFile]
      });
      showResetToast('PDF ready to send ('+fileName+').');
      return;
    }
  }catch(err){
    if(err&&err.name==='AbortError') return;
  }

  downloadPdfFallback(pdfBlob,fileName);
  showResetToast('PDF downloaded ('+fileName+') — ready to attach & send.');
}

function fitPreviewSheetTextSizes(root){
  if(!root) return;
  root.querySelectorAll('.pv-body').forEach(body=>{
    const cell=body.closest('.pv-cell');
    if(!cell||cell.classList.contains('pv-empty-row-cell')) return;
    const inner=body.querySelector('.pv-body-inner')||body;
    const head=cell.querySelector('.pv-head');
    const cellStyles=getComputedStyle(cell);
    const padTop=parseFloat(cellStyles.paddingTop)||0;
    const padBot=parseFloat(cellStyles.paddingBottom)||0;
    const padLeft=parseFloat(cellStyles.paddingLeft)||0;
    const padRight=parseFloat(cellStyles.paddingRight)||0;
    const headH=head?head.getBoundingClientRect().height:0;
    const availableH=Math.max(10,cell.clientHeight-padTop-padBot-headH-2);
    const availableW=Math.max(18,cell.clientWidth-padLeft-padRight-2);

    const basePx=parseFloat(body.dataset.baseFont||body.style.fontSize)||10.5;
    const baseLh=body.dataset.baseLh||body.style.lineHeight||'1.14';
    let currentPx=basePx;
    const minPx=body.classList.contains('is-off')?8.5:Math.min(basePx,7.6);

    body.style.fontSize=currentPx+'px';
    body.style.lineHeight=baseLh;

    let guard=0;
    while(guard<120&&currentPx>minPx){
      if(inner.scrollHeight<=availableH&&inner.scrollWidth<=availableW) break;
      currentPx=Math.max(minPx,+(currentPx-0.15).toFixed(2));
      body.style.fontSize=currentPx+'px';
      guard++;
    }
    if(inner.scrollHeight>availableH) body.style.lineHeight='1.05';
    body.dataset.fittedFont=String(currentPx);
    body.dataset.fittedLh=body.style.lineHeight;
  });
}

function buildA4PreviewSheet(){
  const listEl=document.getElementById('previewSheetsList');
  if(!listEl) return;
  const frag=document.createDocumentFragment();

  getActiveCalendarSheetsData().forEach((s,i)=>{
    const scaler=document.createElement('div');
    scaler.className='preview-scaler';
    scaler.id='previewScaler_'+i;

    const sheet=document.createElement('div');
    sheet.className='a4-sheet';
    sheet.id='a4SheetMount_'+i;
    sheet.innerHTML=buildSheetMarkup(s.titleId,s.calId,s.sigId);

    scaler.append(sheet);
    frag.append(scaler);
    fitPreviewSheetTextSizes(sheet);
  });

  listEl.replaceChildren(frag);
}

function updatePreviewScale(){
  const modal=document.getElementById('a4PreviewModal');
  if(!modal.classList.contains('open')) return;
  const stage=document.getElementById('previewStage');
  const frame=document.getElementById('previewDeviceFrame');

  const isPhoneSim=currentPreviewViewport==='phone'&&window.innerWidth>800;
  stage.classList.toggle('is-phone-sim',isPhoneSim);
  frame.classList.toggle('phone-mode',isPhoneSim);

  const sheets=document.querySelectorAll('#previewSheetsList .a4-sheet');
  if(!sheets.length) return;

  const sheetW=sheets[0].offsetWidth||1122.5;
  const sheetH=sheets[0].offsetHeight||793.7;
  let scale=1;

  if(currentPreviewZoom==='fit'){
    const container=isPhoneSim?frame:stage;
    const padX=isPhoneSim?24:36;
    const padY=isPhoneSim?44:36;
    const availW=Math.max(220,container.clientWidth-padX);
    const availH=Math.max(180,container.clientHeight-padY);
    scale=Math.min(availW/sheetW,availH/sheetH,1.15);
  }else{
    scale=Number(currentPreviewZoom)||1;
  }

  sheets.forEach(sheet=>{
    const scaler=sheet.parentElement;
    sheet.style.transform='scale('+scale+')';
    if(scaler){
      scaler.style.width=Math.round(sheetW*scale)+'px';
      scaler.style.height=Math.round(sheetH*scale)+'px';
    }
  });
}

function setPreviewViewport(vp){
  currentPreviewViewport=vp;
  document.querySelectorAll('#previewViewportControls button').forEach(btn=>{
    btn.classList.toggle('active',btn.dataset.vp===vp);
  });
  updatePreviewScale();
}

function setPreviewZoom(z){
  currentPreviewZoom=z;
  document.querySelectorAll('#previewZoomControls button').forEach(btn=>{
    btn.classList.toggle('active',String(btn.dataset.zoom)===String(z));
  });
  updatePreviewScale();
}

function openA4Preview(){
  closeNewCalPopover();
  buildA4PreviewSheet();
  const modal=document.getElementById('a4PreviewModal');
  modal.classList.add('open');
  setPreviewViewport('desktop');
  setPreviewZoom('fit');
}

function closeA4Preview(){
  document.getElementById('a4PreviewModal').classList.remove('open');
}

function prepareExactPrintWrapper(){
  const wrapper=document.getElementById('printSheetWrapper');
  if(!wrapper) return;

  const existingPreviewSheets=document.querySelectorAll('#previewSheetsList .a4-sheet');
  if(existingPreviewSheets.length>0&&document.getElementById('a4PreviewModal')?.classList.contains('open')){
    const frag=document.createDocumentFragment();
    existingPreviewSheets.forEach((pvSheet,i)=>{
      const clonedSheet=pvSheet.cloneNode(true);
      clonedSheet.removeAttribute('id');
      clonedSheet.style.position='relative';
      clonedSheet.style.top='auto';
      clonedSheet.style.left='auto';
      clonedSheet.style.transform='none';
      clonedSheet.style.margin='0';
      clonedSheet.style.boxShadow='none';
      if(i===0){
        frag.append(clonedSheet);
      }else{
        const pageBreak=document.createElement('div');
        pageBreak.className='print-page-break';
        pageBreak.append(clonedSheet);
        frag.append(pageBreak);
      }
    });
    wrapper.replaceChildren(frag);
    wrapper.removeAttribute('style');
    return;
  }

  wrapper.style.cssText='display:block;position:fixed;left:-99999px;top:0;width:297mm;visibility:hidden;pointer-events:none;';
  wrapper.innerHTML=buildAllPrintSheetsMarkup();
  fitPreviewSheetTextSizes(wrapper);

  wrapper.querySelectorAll('.pv-body').forEach(body=>{
    const fittedFont=body.dataset.fittedFont||body.dataset.baseFont||parseFloat(body.style.fontSize);
    const fittedLh=body.dataset.fittedLh||body.dataset.baseLh||body.style.lineHeight;
    if(fittedFont) body.style.fontSize=fittedFont+'px';
    if(fittedLh) body.style.lineHeight=fittedLh;
  });

  wrapper.removeAttribute('style');
}

function triggerExactPrint(){
  closeNewCalPopover();
  prepareExactPrintWrapper();
  requestAnimationFrame(()=>{
    window.print();
  });
}

function printFromPreview(){
  prepareExactPrintWrapper();
  closeA4Preview();
  requestAnimationFrame(()=>{
    window.print();
  });
}

  const unlockMobileAudio=()=>{
    try{
      if(typeof headerAudioCtx!=='undefined'&&headerAudioCtx&&headerAudioCtx.state==='suspended'){
        headerAudioCtx.resume().catch(()=>{});
      }
    }catch(_){}
  };
  document.addEventListener('touchstart',unlockMobileAudio,{passive:true,once:true});
  document.addEventListener('pointerdown',unlockMobileAudio,{passive:true,once:true});
window.addEventListener('resize',()=>{
  updatePreviewScale();
  document.querySelectorAll('.taskpick.dropdown-open').forEach(p=>{
    const tgl=p.querySelector('.tasktoggle');
    const tl=p.querySelector('.tasklist');
    if(tgl&&tl&&tl.style.display!=='none') positionTaskDropdown(tgl,tl,p);
  });
});

document.addEventListener('keydown',e=>{
  if(e.key==='Escape'){
    closeA4Preview();
    closeNewCalPopover();
  }
});

document.addEventListener('click',function(event){
  if(!event.target.closest('#newCalPopover')&&!event.target.closest('#newCalendarLeftTag')){
    closeNewCalPopover();
  }
  if(!event.target.closest('.taskpick')){
    document.querySelectorAll('.taskpick.dropdown-open').forEach(function(p){
      p.classList.remove('dropdown-open','align-left-edge');
      p.closest('.day')?.classList.remove('dropdown-open');
      const list=p.querySelector('.tasklist');
      if(list){
        list.style.display='none';
        list.style.transform='';
      }
    });
  }
  if(!event.target.closest('.shift-pick')){
    document.querySelectorAll('.shift-pick.dropdown-open').forEach(function(p){
      p.classList.remove('dropdown-open');
      p.closest('.day')?.classList.remove('dropdown-open');
      const sm=p.querySelector('.shift-menu');
      if(sm) sm.style.display='none';
    });
  }
});

let _openDropdownScrollRaf=0;
window.addEventListener('scroll',function(e){
  if(e.target&&e.target.closest&&(e.target.closest('.shift-menu')||e.target.closest('.tasklist'))) return;
  if(_openDropdownScrollRaf) return;
  const openShifts=document.querySelectorAll('.shift-pick.dropdown-open');
  const openTasks=document.querySelectorAll('.taskpick.dropdown-open');
  if(!openShifts.length&&!openTasks.length) return;
  _openDropdownScrollRaf=requestAnimationFrame(function(){
    _openDropdownScrollRaf=0;
    openShifts.forEach(function(p){
      const toggle=p.querySelector('.shift-toggle');
      const menu=p.querySelector('.shift-menu');
      if(!toggle||!menu) return;
      positionShiftMenu(toggle,menu,p,p.closest('.day'));
    });
    openTasks.forEach(function(p){
      const tgl=p.querySelector('.tasktoggle');
      const tl=p.querySelector('.tasklist');
      if(tgl&&tl&&tl.style.display!=='none') positionTaskDropdown(tgl,tl,p);
    });
  });
},{passive:true,capture:true});

(function(){
  let activeTip=null;
  let hideTimer=null;

  function removeTip(){
    if(hideTimer){
      clearTimeout(hideTimer);
      hideTimer=null;
    }
    if(activeTip&&activeTip.parentNode){
      activeTip.parentNode.removeChild(activeTip);
    }
    activeTip=null;
  }

  function showAboveCheckbox(cb){
    removeTip();
    const row=cb.closest('label')||cb;
    const tip=document.createElement('div');
    tip.className='task-click-limit-tip';
    tip.textContent='Maximum of 7 tasks only.';
    tip.style.cssText='position:fixed;z-index:100000;background:#dc2626;color:#ffffff;font-size:11px;font-weight:600;padding:4px 8px;border-radius:6px;box-shadow:0 6px 16px rgba(15,23,42,0.25);pointer-events:none;white-space:nowrap;transform:translate(-50%,-100%);';
    document.body.appendChild(tip);

    const rect=row.getBoundingClientRect();
    let left=rect.left+Math.min(rect.width*0.5,70);
    const tipW=tip.offsetWidth||135;
    left=Math.max(8+tipW/2,Math.min(window.innerWidth-8-tipW/2,left));
    let top=rect.top-6;
    if(top<28){
      top=rect.bottom+6;
      tip.style.transform='translate(-50%,0)';
    }
    tip.style.left=left+'px';
    tip.style.top=top+'px';
    activeTip=tip;

    hideTimer=setTimeout(removeTip,1800);
  }

  document.addEventListener('change',function(e){
    const cb=e.target;
    if(!cb.matches('.task-checkbox-items input[type="checkbox"]')||!cb.checked) return;
    const itemsWrap=cb.closest('.task-checkbox-items');
    if(itemsWrap&&itemsWrap.querySelectorAll('input[type="checkbox"]:checked').length>7){
      cb.checked=false;
      showAboveCheckbox(cb);
    }
  });

  document.addEventListener('scroll',removeTip,true);
  window.addEventListener('resize',removeTip);
})();

window.addEventListener('beforeprint',function(){
  const wrapper=document.getElementById('printSheetWrapper');
  if(wrapper&&!wrapper.innerHTML.trim()){
    prepareExactPrintWrapper();
  }
});
window.addEventListener('afterprint',function(){
  const wrapper=document.getElementById('printSheetWrapper');
  if(wrapper){
    wrapper.innerHTML='';
    wrapper.removeAttribute('style');
  }
});

(function init(){
  try{
    const now=new Date();
    const ySel=document.getElementById('year');
    const mSel=document.getElementById('month');
    if(ySel&&[...ySel.options].some(o=>Number(o.value)===now.getFullYear())){
      ySel.value=String(now.getFullYear());
    }
    if(mSel) mSel.value=String(now.getMonth());

    const savedPages=Number(localStorage.getItem('workplan-total-pages')||'1');
    totalCalendarPages=(savedPages>=1&&savedPages<=6)?savedPages:1;
    pendingPageCount=Math.max(2,totalCalendarPages||2);
    if(typeof syncPageSelectorUI==='function') syncPageSelectorUI();

    render();
  }catch(err){
    try{
      if(typeof renderCalendarInto==='function'){
        renderCalendarInto({monthId:'month',yearId:'year',titleId:'title',calId:'calendar',slot:1});
      }
    }catch(_){}
  }
})();


/* ================= SCHEDULE PARSER & CALENDAR SYNC ================= */
const SCANNER_STORAGE_KEY='workplan-scanner-cfg';
const SCANNER_MODELS={
  online_vision_free:[
    {id:'openai-large',label:'High-Accuracy Vision (Recommended)'},
    {id:'gemini',label:'Gemini Vision Grid Reader'},
    {id:'openai',label:'Standard Vision Reader'},
    {id:'qwen-coder',label:'Structured Cell Parser'}
  ],
  offline_ocr_fallback:[
    {id:'smart-grid-ocr',label:'Local Tesseract OCR'}
  ]
};

const SCANNER_TARGET_NAME_KEY='workplan-ai-scanner-target-name';
const SCANNER_POSITION_KEY='workplan-ai-scanner-position';
let scannerImageBase64=null;
let scannerImageMime='image/jpeg';
let scannedScheduleRows=[];
let _scannerNameDebounceTimer=null;

function getScannerTargetName(){
  const inp=document.getElementById('scannerTargetNameInput');
  if(inp&&inp.value.trim()) return inp.value.trim();
  return String(localStorage.getItem(SCANNER_TARGET_NAME_KEY)||'').trim();
}

function getScannerFirstName(rawName){
  const full=String(rawName||getScannerTargetName()||'').trim();
  if(!full) return '';
  const cleaned=full.replace(/[,]+.*$/,'').trim();
  const parts=cleaned.split(/\s+/).filter(Boolean);
  return parts.length?parts[0]:cleaned;
}

function saveScannerTargetName(){
  const val=(document.getElementById('scannerTargetNameInput')?.value||'').trim();
  localStorage.setItem(SCANNER_TARGET_NAME_KEY,val);
  const titleEl=document.getElementById('scannerResultsTitle');
  const firstName=getScannerFirstName(val);
  const labelName=firstName||val;
  if(titleEl&&scannedScheduleRows.length){
    titleEl.textContent=labelName?`Parsed Schedule — ${labelName}`:'Parsed Schedule';
  }
}

function onScannerTargetNameInput(){
  saveScannerTargetName();
}

function syncScannerTargetNameInput(){
  const inp=document.getElementById('scannerTargetNameInput');
  const savedName=String(localStorage.getItem(SCANNER_TARGET_NAME_KEY)||'').trim();
  if(inp){
    inp.value=savedName;
  }
}

function loadScannerConfig(){
  const cfg=readJSON(SCANNER_STORAGE_KEY,{provider:'online_vision_free',model:'openai-large'});
  const provEl=document.getElementById('scannerProviderSelect');
  const normalizedProv=SCANNER_MODELS[cfg.provider]?cfg.provider:'online_vision_free';
  if(provEl) provEl.value=normalizedProv;
  populateScannerModels(normalizedProv,cfg.model);
  updateScannerProviderHelp(normalizedProv);
  return {provider:normalizedProv,model:cfg.model||SCANNER_MODELS[normalizedProv][0].id};
}

function populateScannerModels(provider,selectedModel){
  const modelEl=document.getElementById('scannerModelSelect');
  if(!modelEl) return;
  const list=SCANNER_MODELS[provider]||SCANNER_MODELS.online_vision_free;
  modelEl.innerHTML=list.map(m=>`<option value="${m.id}">${m.label}</option>`).join('');
  if(selectedModel&&list.some(m=>m.id===selectedModel)){
    modelEl.value=selectedModel;
  }
}

function updateScannerProviderHelp(provider){
  const note=document.getElementById('scannerHelpNote');
  if(!note) return;
  if(provider==='offline_ocr_fallback'){
    note.textContent='Runs Tesseract OCR locally in the browser.';
  }else{
    note.textContent='Reads month first, scans column-by-column down each day (1 -> 8 -> 15 -> 22 -> 29, then 2 -> 9..., etc.), matches name per box (2x = Straight Duty; 1x = Shift time; 0x = Auto OFF), and sets shift in the workplan.';
  }
}

function triggerAutoScanIfImageReady(){
  if(scannerImageBase64){
    runAiScheduleScan();
  }
}

function onScannerProviderChange(autoTrigger=false){
  const provider=document.getElementById('scannerProviderSelect')?.value||'online_vision_free';
  populateScannerModels(provider);
  updateScannerProviderHelp(provider);
  saveScannerSettings();
  if(autoTrigger) triggerAutoScanIfImageReady();
}

function onScannerModelChange(){
  saveScannerSettings();
  triggerAutoScanIfImageReady();
}

function saveScannerSettings(){
  const provider=document.getElementById('scannerProviderSelect')?.value||'online_vision_free';
  const model=document.getElementById('scannerModelSelect')?.value||SCANNER_MODELS[provider][0].id;
  localStorage.setItem(SCANNER_STORAGE_KEY,JSON.stringify({provider,model}));
}

function toggleScannerSettings(forceOpen){
  const panel=document.getElementById('scannerSettingsPanel');
  const btn=document.getElementById('toggleScannerSettingsBtn');
  if(!panel) return;
  const nextState=typeof forceOpen==='boolean'?forceOpen:!panel.classList.contains('open');
  panel.classList.toggle('open',nextState);
  if(btn) btn.classList.toggle('active',nextState);
}

function populateScannerTargetSlots(preserveSlot=null){
  const sel=document.getElementById('scannerTargetSlotSelect');
  if(!sel) return;
  const prevVal=preserveSlot!=null?String(preserveSlot):sel.value;
  let opts='';
  for(let idx=1;idx<=totalCalendarPages;idx++){
    const mEl=document.getElementById(idx===1?'month':'month'+idx);
    const yEl=document.getElementById(idx===1?'year':'year'+idx);
    const mName=mEl?monthNames[Number(mEl.value)]:'';
    const yVal=yEl?yEl.value:'';
    opts+=`<option value="${idx}">Sheet #${idx} — ${mName} ${yVal}</option>`;
  }
  sel.innerHTML=opts;
  if(prevVal&&[...sel.options].some(o=>o.value===prevVal)){
    sel.value=prevVal;
  }
}

function getSlotMonthYearMeta(slot=1){
  const mEl=document.getElementById(slot===1?'month':'month'+slot);
  const yEl=document.getElementById(slot===1?'year':'year'+slot);
  const mIdx=mEl?Number(mEl.value):new Date().getMonth();
  const yVal=yEl?Number(yEl.value):new Date().getFullYear();
  return {
    slot,
    monthIndex:mIdx,
    monthName:monthNames[mIdx]||'',
    year:yVal,
    daysInMonth:getDaysInMonth(yVal,mIdx),
    monthLabel:`${monthNames[mIdx]||''} ${yVal}`
  };
}

function updateScannerModalHeaderForSlot(slot=1){
  const meta=getSlotMonthYearMeta(slot);
  const titleEl=document.getElementById('scannerModalTitle');
  const subEl=document.getElementById('scannerModalSubtitle')||document.querySelector('#scheduleScannerModal .scanner-subtitle');
  if(titleEl){
    titleEl.textContent=`Schedule Scanner — ${meta.monthLabel}`;
  }
  if(subEl){
    subEl.textContent=`Roster reader for ${meta.monthLabel} (${meta.daysInMonth} days) • Horizontal name, shift & ink check`;
  }
}

let _activeScannerSlot=1;

function getActiveScannerSlot(){
  return Math.max(1,Math.min(totalCalendarPages,Number(_activeScannerSlot)||1));
}

function openScheduleScannerForSlot(slot=1){
  openScheduleScanner(slot);
}

function openScheduleScanner(targetSlot=1){
  closeNewCalPopover();
  closeAllOpenPickers();
  loadScannerConfig();
  const safeSlot=Math.max(1,Math.min(totalCalendarPages,Number(targetSlot)||1));
  _activeScannerSlot=safeSlot;
  updateScannerModalHeaderForSlot(safeSlot);
  syncScannerTargetNameInput();
  toggleScannerSettings(false);
  document.getElementById('scheduleScannerModal')?.classList.add('open');
}

function closeScheduleScanner(){
  stopLiveCameraStream();
  document.getElementById('scheduleScannerModal')?.classList.remove('open');
}

let _scannerMediaStream=null;

function isMobileOrTouchDevice(){
  return /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent||'')||(navigator.maxTouchPoints>1&&window.innerWidth<=900);
}

async function openScannerCamera(){
  const camInp=document.getElementById('scannerCameraInput');
  if(isMobileOrTouchDevice()&&camInp){
    camInp.value='';
    camInp.click();
    return;
  }
  if(navigator.mediaDevices&&typeof navigator.mediaDevices.getUserMedia==='function'){
    try{
      stopLiveCameraStream();
      const stream=await navigator.mediaDevices.getUserMedia({
        video:{facingMode:{ideal:'environment'},width:{ideal:1920},height:{ideal:1080}},
        audio:false
      });
      _scannerMediaStream=stream;
      const box=document.getElementById('scannerLiveCameraBox');
      const vid=document.getElementById('scannerCameraVideo');
      if(vid){
        vid.srcObject=stream;
        await vid.play().catch(()=>{});
      }
      if(box) box.style.display='flex';
      return;
    }catch(err){
      // Fallback to native file/camera input if webcam permission denied or unavailable
    }
  }
  if(camInp){
    camInp.value='';
    camInp.click();
  }
}

function stopLiveCameraStream(){
  if(_scannerMediaStream){
    _scannerMediaStream.getTracks().forEach(t=>t.stop());
    _scannerMediaStream=null;
  }
  const vid=document.getElementById('scannerCameraVideo');
  if(vid) vid.srcObject=null;
  const box=document.getElementById('scannerLiveCameraBox');
  if(box) box.style.display='none';
}

function captureLiveCameraFrame(){
  const vid=document.getElementById('scannerCameraVideo');
  if(!vid||!vid.videoWidth) return;
  const canvas=document.createElement('canvas');
  canvas.width=vid.videoWidth;
  canvas.height=vid.videoHeight;
  const ctx=canvas.getContext('2d');
  if(!ctx) return;
  ctx.drawImage(vid,0,0,canvas.width,canvas.height);
  stopLiveCameraStream();
  canvas.toBlob(blob=>{
    if(!blob) return;
    const stamp=new Date().toISOString().slice(0,19).replace(/[:T]/g,'-');
    const file=new File([blob],`camera-schedule-${stamp}.jpg`,{type:'image/jpeg'});
    loadScannerImageFile(file);
  },'image/jpeg',0.92);
}

function handleScannerCameraCapture(e){
  const file=e.target?.files?.[0];
  if(file){
    loadScannerImageFile(file);
  }
}

function toggleScannedResultsDrawer(forceOpen){
  const wrap=document.getElementById('scannerResultsDrawerBody');
  const btn=document.getElementById('toggleResultsDrawerBtn');
  if(!wrap) return;
  const willCollapse=typeof forceOpen==='boolean'?!forceOpen:!wrap.classList.contains('is-collapsed');
  wrap.classList.toggle('is-collapsed',willCollapse);
  if(btn) btn.textContent=willCollapse?'Show ▼':'Hide ▲';
}


function setScannerStatus(msg,isError=false,showSpinner=false){
  const bar=document.getElementById('scannerStatusBar');
  const txt=document.getElementById('scannerStatusText');
  const spn=document.getElementById('scannerSpinner');
  if(!bar||!txt) return;
  bar.style.display='flex';
  bar.classList.toggle('is-error',isError);
  if(spn) spn.style.display=showSpinner?'inline-block':'none';
  txt.textContent=msg;
}

function hideScannerStatus(){
  const bar=document.getElementById('scannerStatusBar');
  if(bar) bar.style.display='none';
}

function applyLightSharpen(ctx,w,h){
  try{
    const imgData=ctx.getImageData(0,0,w,h);
    const d=imgData.data;
    const copy=new Uint8ClampedArray(d);
    const amt=0.35;
    for(let y=1;y<h-1;y++){
      const row=y*w*4;
      for(let x=1;x<w-1;x++){
        const idx=row+x*4;
        for(let c=0;c<3;c++){
          const center=copy[idx+c];
          const neighbors=(
            copy[idx-4+c]+copy[idx+4+c]+
            copy[idx-w*4+c]+copy[idx+w*4+c]
          )*0.25;
          const val=center+(center-neighbors)*amt;
          d[idx+c]=val<0?0:(val>255?255:val);
        }
      }
    }
    ctx.putImageData(imgData,0,0);
  }catch(e){}
}

function prepareHighClarityScheduleImage(dataUrl){
  return new Promise(resolve=>{
    const img=new Image();
    img.onload=()=>{
      try{
        const maxSide=2048;
        const minSide=1200;
        let w=img.naturalWidth||img.width||1200;
        let h=img.naturalHeight||img.height||1200;
        const longest=Math.max(w,h);
        if(longest>maxSide){
          const scale=maxSide/longest;
          w=Math.max(1,Math.round(w*scale));
          h=Math.max(1,Math.round(h*scale));
        }else if(longest<minSide){
          const scale=minSide/longest;
          w=Math.max(1,Math.round(w*scale));
          h=Math.max(1,Math.round(h*scale));
        }
        const canvas=document.createElement('canvas');
        canvas.width=w;
        canvas.height=h;
        const ctx=canvas.getContext('2d');
        if(!ctx){
          resolve(dataUrl);
          return;
        }
        ctx.fillStyle='#ffffff';
        ctx.fillRect(0,0,w,h);
        ctx.imageSmoothingEnabled=true;
        ctx.imageSmoothingQuality='high';
        ctx.filter='contrast(1.25) brightness(1.04) saturate(1.08)';
        ctx.drawImage(img,0,0,w,h);
        ctx.filter='none';
        if(w*h<=2600000){
          applyLightSharpen(ctx,w,h);
        }
        const outUrl=canvas.toDataURL('image/jpeg',0.92);
        resolve(outUrl||dataUrl);
      }catch(e){
        resolve(dataUrl);
      }
    };
    img.onerror=()=>resolve(dataUrl);
    img.src=dataUrl;
  });
}


function notifyMonthRejectEnglish(message){
  const text=String(message||'').trim();
  if(!text) return;
  setScannerStatus(text,true,false);
  try{
    if(typeof document!=='undefined'){
      let el=document.getElementById('scheduleMonthRejectAlert');
      if(!el){
        el=document.createElement('div');
        el.id='scheduleMonthRejectAlert';
        el.setAttribute('role','alert');
        el.style.cssText=[
          'position:fixed',
          'top:20px',
          'right:20px',
          'z-index:99999',
          'max-width:380px',
          'padding:11px 14px',
          'border-radius:10px',
          'background:var(--surface,#ffffff)',
          'color:var(--text,#0f172a)',
          'border:1px solid var(--border,#e2e8f0)',
          'border-left:3.5px solid #dc2626',
          'font-family:inherit',
          'font-size:12.5px',
          'font-weight:400',
          'line-height:1.45',
          'letter-spacing:-0.01em',
          'box-shadow:0 10px 25px -5px rgba(15,23,42,0.12)',
          'display:none'
        ].join(';');
        document.body.appendChild(el);
      }
      el.textContent=text;
      el.style.display='block';
      clearTimeout(el._t);
      el._t=setTimeout(()=>{ el.style.display='none'; },5000);
    }
  }catch(_){}
}


function parseDetectedMonthIndexFuzzy(rawText){
  const direct=parseDetectedMonthIndex(rawText);
  if(direct>=0&&direct<=11) return direct;
  const norm=String(rawText||'')
    .toUpperCase()
    .replace(/0/g,'O')
    .replace(/1/g,'I')
    .replace(/5/g,'S')
    .replace(/[^A-Z0-9\s-]/g,' ');
  const patterns=[
    /\bJAN(?:UARY|UAR|URY)?\b/,
    /\bFEB(?:RUARY|RUAR|URY)?\b/,
    /\bMAR(?:CH)?\b/,
    /\bAPR(?:IL)?\b/,
    /\bMAY\b/,
    /\bJUN(?:E)?\b/,
    /\bJUL(?:Y)?\b/,
    /\bAUG(?:UST)?\b/,
    /\bSEP(?:TEMBER|TEMBR|T)?\b/,
    /\bOCT(?:OBER|OBR)?\b/,
    /\bNOV(?:EMBER|EMBR|MBER)?\b/,
    /\bDEC(?:EMBER|EMBR|MBER)?\b/
  ];
  for(let i=0;i<patterns.length;i++){
    if(patterns[i].test(norm)) return i;
  }
  return -1;
}

function cropTopBandDataUrl(dataUrl,ratio=0.30){
  return new Promise(resolve=>{
    const img=new Image();
    img.onload=()=>{
      try{
        const w=img.naturalWidth||img.width||1000;
        const h=img.naturalHeight||img.height||1000;
        const cropH=Math.max(140,Math.round(h*ratio));
        const c=document.createElement('canvas');
        c.width=w;
        c.height=cropH;
        const ctx=c.getContext('2d');
        if(!ctx){ resolve(dataUrl); return; }
        ctx.drawImage(img,0,0,w,cropH,0,0,w,cropH);
        resolve(c.toDataURL('image/jpeg',0.92));
      }catch(_){
        resolve(dataUrl);
      }
    };
    img.onerror=()=>resolve(dataUrl);
    img.src=dataUrl;
  });
}

function rotateSimpleDataUrl(dataUrl,deg){
  return new Promise(resolve=>{
    const img=new Image();
    img.onload=()=>{
      try{
        const w=img.naturalWidth||img.width||1000;
        const h=img.naturalHeight||img.height||1000;
        const c=document.createElement('canvas');
        c.width=h;
        c.height=w;
        const ctx=c.getContext('2d');
        if(!ctx){ resolve(dataUrl); return; }
        ctx.translate(h/2,w/2);
        ctx.rotate((deg*Math.PI)/180);
        ctx.drawImage(img,-w/2,-h/2,w,h);
        resolve(c.toDataURL('image/jpeg',0.9));
      }catch(_){
        resolve(dataUrl);
      }
    };
    img.onerror=()=>resolve(dataUrl);
    img.src=dataUrl;
  });
}

function evaluateScheduleDocumentSignals(rawText,fileName=''){
  const upper=String(rawText||'').toUpperCase();
  const fnUpper=String(fileName||'').toUpperCase();
  const monthIdx=parseDetectedMonthIndexFuzzy(upper);
  const fileMonthIdx=parseDetectedMonthIndexFuzzy(fnUpper);

  // Weekday headers (Sunday..Saturday / Sun..Sat)
  const dowMatches=(upper.match(/\b(SUNDAY|MONDAY|TUESDAY|WEDNESDAY|THURSDAY|FRIDAY|SATURDAY|SUN|MON|TUE|TUES|WED|THU|THUR|THURS|FRI|SAT)\b/g)||[]);
  const uniqueDows=new Set(dowMatches.map(w=>w.slice(0,3)));

  // Schedule / Workplan / Roster / Shift code signals
  const hasScheduleKeyword=/\b(SCHEDULE|SCHED|WORKPLAN|WORK\s*PLAN|ROSTER|DUTY|SHIFT|MORNING|SWING|STRAIGHT|DAY\s*OFF|DAYOFF|OFF|STAFF|PREPARED|APPROVED|NOTE)\b/.test(upper)
    ||/\b(SCHEDULE|SCHED|WORKPLAN|WORK\s*PLAN|ROSTER|DUTY|SHIFT)\b/.test(fnUpper);
  const hasShiftCodes=/\b(AM|PM|GY|MD|DS|NS|O|DO)\b/.test(upper);

  // Calendar day numbers (1..31)
  const dayNums=new Set();
  (upper.match(/\b([1-9]|[12][0-9]|3[01])\b/g)||[]).forEach(n=>dayNums.add(Number(n)));

  // Reject random non-schedule photos (e.g. selfies, memes, landscapes, receipts without schedule structure)
  const hasCalendarOrTableStructure=(uniqueDows.size>=2&&dayNums.size>=4)||(dayNums.size>=8&&(hasScheduleKeyword||hasShiftCodes||monthIdx>=0));
  const hasExplicitScheduleProof=(hasScheduleKeyword||monthIdx>=0)&&(uniqueDows.size>=2||dayNums.size>=5||hasShiftCodes);

  let score=0;
  if(monthIdx>=0&&monthIdx<=11) score+=3;
  if(uniqueDows.size>=4) score+=4;
  else if(uniqueDows.size>=2) score+=2;
  if(hasScheduleKeyword) score+=3;
  if(hasShiftCodes) score+=2;
  if(dayNums.size>=14) score+=3;
  else if(dayNums.size>=7) score+=2;
  else if(dayNums.size>=4) score+=1;

  const isSchedule=score>=5&&(hasCalendarOrTableStructure||hasExplicitScheduleProof);
  return {
    isSchedule,
    score,
    monthIdx:monthIdx>=0?monthIdx:fileMonthIdx,
    uniqueDowCount:uniqueDows.size,
    dayNumCount:dayNums.size,
    hasScheduleKeyword
  };
}

async function inspectTopMonthHeaderOnUpload(dataUrl,fileName=''){
  const fileMonthIdx=parseDetectedMonthIndexFuzzy(fileName);
  let combinedText='';

  try{
    if(dataUrl&&typeof document!=='undefined'&&typeof ensureTesseractLoaded==='function'){
      const Tess=await ensureTesseractLoaded();
      if(Tess&&typeof Tess.recognize==='function'){
        // 1. Top 32% header band (month/year & weekday row)
        const topCrop=await cropTopBandDataUrl(dataUrl,0.32);
        const resTop=await Tess.recognize(topCrop,'eng');
        const txtTop=resTop?.data?.text||'';
        combinedText+='\n'+txtTop;

        // 2. Full upright image (day numbers, weekday headers, names, shifts)
        const resFull=await Tess.recognize(dataUrl,'eng');
        const txtFull=resFull?.data?.text||'';
        combinedText+='\n'+txtFull;

        let evalRes=evaluateScheduleDocumentSignals(combinedText,fileName);
        if(!evalRes.isSchedule){
          // 3. Check 90°/270° rotated orientations in case phone photo was sideways
          for(const deg of [90,270]){
            const rotUrl=await rotateSimpleDataUrl(dataUrl,deg);
            const resRot=await Tess.recognize(rotUrl,'eng');
            const txtRot=resRot?.data?.text||'';
            const rotEval=evaluateScheduleDocumentSignals(txtRot,fileName);
            if(rotEval.score>evalRes.score){
              evalRes=rotEval;
              combinedText=txtRot;
            }
            if(evalRes.isSchedule) break;
          }
        }

        if(evalRes.isSchedule){
          const resolvedMonth=evalRes.monthIdx>=0?evalRes.monthIdx:fileMonthIdx;
          return {isSchedule:true,monthIdx:resolvedMonth};
        }
        return {isSchedule:false,monthIdx:-1};
      }
    }
  }catch(_){}

  // Strict fallback if offline or OCR cannot verify schedule structure: reject non-schedule photos
  const hasExplicitScheduleName=/\b(SCHEDULE|SCHED|WORKPLAN|WORK[_\s-]*PLAN|ROSTER|DUTY|SHIFT)\b/i.test(fileName);
  return {isSchedule:Boolean(hasExplicitScheduleName&&fileMonthIdx>=0),monthIdx:fileMonthIdx};
}


function loadScannerImageFile(file){
  if(!file||!file.type.startsWith('image/')){
    showResetToast('Select a valid image file.');
    return;
  }
  const reader=new FileReader();
  reader.onload=async ()=>{
    const rawDataUrl=String(reader.result||'');
    const optimizedUrl=await prepareHighClarityScheduleImage(rawDataUrl);

    const slot=getActiveScannerSlot();
    const meta=getSlotMonthYearMeta(slot);
    const systemMonthIdx=meta.monthIndex;
    const systemMonthName=monthNames[systemMonthIdx]||meta.monthLabel;

    setScannerStatus('Verifying schedule image...',false,true);
    const uploadCheck=await inspectTopMonthHeaderOnUpload(optimizedUrl,file.name||'');
    if(!uploadCheck||!uploadCheck.isSchedule){
      clearScannerImage();
      const fInp=document.getElementById('scannerFileInput');
      const cInp=document.getElementById('scannerCameraInput');
      if(fInp) fInp.value='';
      if(cInp) cInp.value='';
      const notSchedMsg='Rejected: Not a valid schedule image. Please upload a clear workplan or duty schedule photo only.';
      setScannerStatus(notSchedMsg,true,false);
      notifyMonthRejectEnglish(notSchedMsg);
      return;
    }

    const detectedTopMonthIdx=uploadCheck.monthIdx;
    if(detectedTopMonthIdx>=0&&detectedTopMonthIdx!==systemMonthIdx){
      const uploadedMonthName=monthNames[detectedTopMonthIdx]||'Unknown';
      clearScannerImage();
      const fInp=document.getElementById('scannerFileInput');
      const cInp=document.getElementById('scannerCameraInput');
      if(fInp) fInp.value='';
      if(cInp) cInp.value='';
      const wrongMonthMsg=`This schedule is for ${uploadedMonthName}, while the active calendar is set to ${systemMonthName}. Please upload the ${systemMonthName} schedule.`;
      setScannerStatus(wrongMonthMsg,true,false);
      notifyMonthRejectEnglish(wrongMonthMsg);
      return;
    }

    const commaIdx=optimizedUrl.indexOf(',');
    scannerImageMime='image/jpeg';
    scannerImageBase64=commaIdx>=0?optimizedUrl.slice(commaIdx+1):optimizedUrl;
    const imgEl=document.getElementById('scannerImagePreview');
    const nameEl=document.getElementById('scannerImageName');
    const emptyEl=document.getElementById('scannerDropEmpty');
    const wrapEl=document.getElementById('scannerImagePreviewWrap');
    if(imgEl) imgEl.src=optimizedUrl;
    if(nameEl) nameEl.textContent=file.name||'schedule.jpg';
    if(emptyEl) emptyEl.style.display='none';
    if(wrapEl) wrapEl.style.display='flex';
    setScannerStatus('Schedule month verified. Enter target name above and click Start Scan.',false,false);
  };
  reader.readAsDataURL(file);
}

function handleScannerFileSelect(e){
  const file=e.target?.files?.[0];
  if(file) loadScannerImageFile(file);
}

function handleScannerDragOver(e){
  e.preventDefault();
  document.getElementById('scannerDropzone')?.classList.add('is-dragover');
}

function handleScannerDragLeave(e){
  e.preventDefault();
  document.getElementById('scannerDropzone')?.classList.remove('is-dragover');
}

function handleScannerDrop(e){
  e.preventDefault();
  document.getElementById('scannerDropzone')?.classList.remove('is-dragover');
  const file=e.dataTransfer?.files?.[0];
  if(file) loadScannerImageFile(file);
}


async function rotateScannerImage90(){
  if(!scannerImageBase64) return;
  const srcUrl=`data:${scannerImageMime};base64,${scannerImageBase64}`;
  await new Promise(resolve=>{
    const img=new Image();
    img.onload=async ()=>{
      try{
        const w=img.naturalWidth||img.width;
        const h=img.naturalHeight||img.height;
        const canvas=document.createElement('canvas');
        canvas.width=h;
        canvas.height=w;
        const ctx=canvas.getContext('2d');
        if(ctx){
          ctx.translate(h/2,w/2);
          ctx.rotate(Math.PI/2);
          ctx.drawImage(img,-w/2,-h/2,w,h);
          const rotatedUrl=canvas.toDataURL('image/jpeg',0.92);
          const commaIdx=rotatedUrl.indexOf(',');
          scannerImageMime='image/jpeg';
          scannerImageBase64=commaIdx>=0?rotatedUrl.slice(commaIdx+1):rotatedUrl;
          const imgEl=document.getElementById('scannerImagePreview');
          if(imgEl) imgEl.src=rotatedUrl;
          const targetNow=getScannerTargetName();
          setScannerStatus(
            targetNow
              ?`Image rotated 90°. Click "Start Scan" to scan for "${targetNow}".`
              :'Image rotated 90°. Enter a name first, then click "Start Scan".',
            false,
            false
          );
        }
      }catch(e){}
      resolve();
    };
    img.onerror=resolve;
    img.src=srcUrl;
  });
}

function clearParsedScheduleResults(){
  scannedScheduleRows=[];
  const box=document.getElementById('scannerResultsBox');
  const body=document.getElementById('scannerResultsBody');
  const meta=document.getElementById('scannerResultsMeta');
  const titleEl=document.getElementById('scannerResultsTitle');
  const applyBtn=document.getElementById('applyScannedBtn');
  if(body) body.innerHTML='';
  if(meta) meta.textContent='0 days';
  if(titleEl) titleEl.textContent='Parsed Schedule';
  if(applyBtn) applyBtn.style.display='none';
  if(box) box.style.display='none';
}

function clearScannerImage(){
  scannerImageBase64=null;
  const inp=document.getElementById('scannerFileInput');
  const emptyEl=document.getElementById('scannerDropEmpty');
  const wrapEl=document.getElementById('scannerImagePreviewWrap');
  if(inp) inp.value='';
  if(emptyEl) emptyEl.style.display='flex';
  if(wrapEl) wrapEl.style.display='none';
  clearParsedScheduleResults();
  hideScannerStatus();
}

document.addEventListener('paste',function(e){
  const modal=document.getElementById('scheduleScannerModal');
  if(!modal||!modal.classList.contains('open')) return;
  const items=e.clipboardData?.items||[];
  for(const item of items){
    if(item.type&&item.type.startsWith('image/')){
      const file=item.getAsFile();
      if(file){
        e.preventDefault();
        loadScannerImageFile(file);
        showResetToast('Image pasted.');
        break;
      }
    }
  }
});

function parseDetectedMonthIndex(rawMonth){
  const s=String(rawMonth||'').trim().toLowerCase();
  if(!s) return -1;
  const num=Number(s);
  if(Number.isFinite(num)&&num>=1&&num<=12) return Math.round(num)-1;
  const fullMonths=['january','february','march','april','may','june','july','august','september','october','november','december'];
  const shortMonths=['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec'];
  for(let i=0;i<12;i++){
    const reFull=new RegExp('\\b'+fullMonths[i]+'\\b','i');
    const reShort=new RegExp('\\b'+shortMonths[i]+'[a-z]*\\b','i');
    if(reFull.test(s)||reShort.test(s)) return i;
  }
  return -1;
}

function parseDetectedYearValue(rawYear){
  const s=String(rawYear||'');
  const m=s.match(/\b(20\d{2})\b/);
  return m?Number(m[1]):-1;
}

function syncTargetSlotMonthYear(slot=1,detectedMonth='',detectedYear=''){
  const mIdx=parseDetectedMonthIndexFuzzy(detectedMonth);
  const yVal=parseDetectedYearValue(detectedYear);
  const monthEl=document.getElementById(slot===1?'month':'month'+slot);
  const yearEl=document.getElementById(slot===1?'year':'year'+slot);
  const systemMonthIdx=monthEl?Number(monthEl.value):-1;
  const systemMonthName=(systemMonthIdx>=0&&systemMonthIdx<=11)?monthNames[systemMonthIdx]:'';

  if(mIdx>=0&&mIdx<=11&&systemMonthIdx>=0&&systemMonthIdx<=11&&mIdx!==systemMonthIdx){
    const uploadedMonthName=monthNames[mIdx]||'Unknown';
    clearScannerImage();
    const errMsg=`This schedule is for ${uploadedMonthName}, while the active calendar is set to ${systemMonthName}. Please upload the ${systemMonthName} schedule.`;
    notifyMonthRejectEnglish(errMsg);
    throw new Error(errMsg);
  }

  let changed=false;
  if(yearEl&&yVal>=2020&&yVal<=2099&&Number(yearEl.value)!==yVal){
    const hasOpt=Array.from(yearEl.options||[]).some(o=>Number(o.value)===yVal);
    if(hasOpt&&Number(yearEl.value)!==yVal){
      yearEl.value=String(yVal);
      changed=true;
    }
  }

  if(changed){
    if(slot===1){
      if(typeof render==='function') render();
    }else{
      if(typeof renderExtraCalendar==='function') renderExtraCalendar(slot);
    }
    if(typeof saveLocal==='function') saveLocal();
    if(typeof updateDashboardStats==='function') updateDashboardStats();
  }

  const meta=getSlotMonthYearMeta(slot);
  updateScannerModalHeaderForSlot(slot);
  return {
    monthIndex:meta.monthIndex,
    year:meta.year,
    daysInMonth:meta.daysInMonth,
    monthLabel:meta.monthLabel
  };
}

function mapNameColorToShift(colorRaw,count=1){
  const c=String(colorRaw||'').trim().toUpperCase().replace(/\s+/g,' ');
  if(Number(count)>=2) return 'STRAIGHT-DUTY (7AM-12MN)';
  if(!c) return '';
  if(/VIOLET|PURPLE|MAGENTA|INDIGO|LILA/.test(c)) return 'STRAIGHT-DUTY (7AM-12MN)';
  if(/GREEN|LIME|EMERALD|OLIVE|AMBER|ORANGE|YELLOW|GOLD|BROWN|TAN/.test(c)) return 'SWING SHIFT (3PM-12MN)';
  if(/BLUE|CYAN|NAVY|TEAL|AZURE|ASUL/.test(c)) return 'MORNING SHIFT (7AM-4PM)';
  if(/RED|CRIMSON|ROSE|PINK|MAROON|PULA|OFF/.test(c)) return 'DAYOFF';
  if(/BLACK|DARK|CHARCOAL|ITIM/.test(c)) return 'MORNING SHIFT (7AM-4PM)';
  return '';
}

function isMediumBlueBoxAboveDate(item){
  const pos=String(item?.name_position||item?.position||item?.placement||'').trim().toUpperCase();
  const aboveDate=(item?.above_date===true)||/\b(ABOVE|TOP|OVER|UP)\b/.test(pos);
  const bgRaw=String(item?.box_bg_color||item?.box_background||item?.bg_color||item?.box_color||'').trim().toUpperCase();
  const hasMediumBlue=/\b(MEDIUM[\s_-]*BLUE|MODERATE[\s_-]*BLUE|MID[\s_-]*BLUE|SKY[\s_-]*BLUE|SOFT[\s_-]*BLUE|LIGHT[\s_-]*BLUE|BLUE)\b/.test(bgRaw)&&!/\b(NAVY|DARK[\s_-]*BLUE|RED|GREEN|VIOLET|PURPLE)\b/.test(bgRaw);
  return Boolean(aboveDate&&hasMediumBlue);
}

function resolveShiftFromBoxDetails(item){
  const boxNames=Array.isArray(item?.box_names)?item.box_names.filter(Boolean):[];
  const rawCount=Number(item?.name_count||0);
  const count=Math.max(rawCount,boxNames.length);
  const nameColor=String(item?.name_color||item?.text_color||item?.color||'').trim();
  const shiftHint=String(item?.shift||'').trim().toUpperCase();
  const explicitlyOff=/^(OFF|DAYOFF|DAY\s*OFF|NONE|ABSENT|NOT\s*FOUND|RED)$/.test(nameColor.toUpperCase())&&count===0&&item?.name_found!==true;
  const isFound=(item?.name_found===true||count>0||Boolean(shiftHint&&!/^(OFF|DAYOFF|DAY\s*OFF|NONE|ABSENT)$/.test(shiftHint)))&&!explicitlyOff;

  if(!isFound){
    return 'DAYOFF';
  }
  if(count>=2||boxNames.length>=2){
    return 'STRAIGHT-DUTY (7AM-12MN)';
  }
  if(isMediumBlueBoxAboveDate(item)){
    return 'SWING SHIFT (3PM-12MN)';
  }
  const byNameColor=mapNameColorToShift(nameColor,count);
  if(byNameColor){
    return byNameColor;
  }
  if(shiftHint){
    return normalizeScannedShift(shiftHint);
  }
  return 'MORNING SHIFT (7AM-4PM)';
}

function normalizeScannedShift(rawShift){
  const s=String(rawShift||'').trim().toUpperCase().replace(/\s+/g,' ');
  if(!s||s==='NONE'||s==='-'||s==='N/A'||s==='ABSENT'||s==='NOT LISTED') return 'DAYOFF';
  if(/\b(DAY\s*OFF|DAYOFF|OFF|DO|D\/O|REST\s*DAY|REST)\b/.test(s)) return 'DAYOFF';
  if(/STRAIGHT|BOTH|7\s*:?\s*00?\s*(?:AM)?\s*[-–~to]+\s*12\s*:?\s*00?\s*(?:MN|AM|PM)?|7\s*-\s*12/.test(s)) return 'STRAIGHT-DUTY (7AM-12MN)';
  if(/SWING|NIGHT|PANG[\s-]*GABI|GABI|AFTERNOON|3\s*:?\s*00?\s*(?:PM)?\s*[-–~to]+\s*12\s*:?\s*00?\s*(?:MN|AM|PM)?|15\s*:?\s*00|3\s*-\s*12|SW|\bPM\b/.test(s)) return 'SWING SHIFT (3PM-12MN)';
  if(/MORNING|UMAGA|PANG[\s-]*UMAGA|DAY\s*SHIFT|7\s*:?\s*00?\s*(?:AM)?\s*[-–~to]+\s*4\s*:?\s*00?\s*(?:PM)?|07\s*:?\s*00|7\s*-\s*4|8\s*:?\s*00?\s*(?:AM)?\s*[-–~to]+\s*5\s*:?\s*00?\s*(?:PM)?|\bAM\b/.test(s)) return 'MORNING SHIFT (7AM-4PM)';
  return 'DAYOFF';
}

function getExistingTaskChoicesForSlot(slot=1){
  const pool=getAllTaskOptions(readJSON(customTasksKey(slot),[]));
  return Array.isArray(pool)?pool.filter(t=>typeof t==='string'&&t.trim()):[];
}

function pickRandomTasksFromChoices(slot=1,minCount=2,maxCount=4){
  const choices=getExistingTaskChoicesForSlot(slot);
  if(!choices.length) return [];
  const safeMax=Math.min(7,Math.max(1,maxCount),choices.length);
  const safeMin=Math.min(safeMax,Math.max(1,minCount));
  const count=safeMin+Math.floor(Math.random()*(safeMax-safeMin+1));
  const shuffled=[...choices];
  for(let i=shuffled.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));
    const tmp=shuffled[i];
    shuffled[i]=shuffled[j];
    shuffled[j]=tmp;
  }
  return shuffled.slice(0,count);
}

function matchExistingTaskOnly(rawTask,slot=1){
  const cleaned=String(rawTask||'').replace(/^[-•*\s]+/,'').trim().toLowerCase();
  if(!cleaned) return '';
  const choices=getExistingTaskChoicesForSlot(slot);
  const exact=choices.find(t=>t.toLowerCase()===cleaned);
  if(exact) return exact;
  const partial=choices.find(t=>t.toLowerCase().includes(cleaned)||cleaned.includes(t.toLowerCase()));
  return partial||'';
}

function buildColumnDownOrder(daysInMonth=31){
  const order=[];
  for(let colStart=1;colStart<=7;colStart++){
    for(let d=colStart;d<=daysInMonth;d+=7){
      order.push(d);
    }
  }
  return order;
}

function pickSevenTasksForSlot(slot=1){
  const choices=getExistingTaskChoicesForSlot(slot);
  if(!choices.length) return [];
  const shuffled=[...choices];
  for(let i=shuffled.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));
    const tmp=shuffled[i];
    shuffled[i]=shuffled[j];
    shuffled[j]=tmp;
  }
  const picked=[];
  while(picked.length<7){
    for(let i=0;i<shuffled.length&&picked.length<7;i++){
      if(!picked.includes(shuffled[i])){
        picked.push(shuffled[i]);
      }
    }
    if(picked.length<7){
      picked.push(shuffled[picked.length%shuffled.length]);
    }
  }
  return picked.slice(0,7);
}

function buildFullMonthScheduleRows(dayShiftMap,slot=1,daysInMonth=31){
  const rows=[];
  const downOrder=buildColumnDownOrder(daysInMonth);
  downOrder.forEach(d=>{
    const detected=dayShiftMap.get(d)||'DAYOFF';
    const isOff=(detected==='DAYOFF'||!detected);
    const sevenTasks=isOff?['OFF']:pickSevenTasksForSlot(slot);
    rows.push({
      day:d,
      shift:isOff?'DAYOFF':detected,
      tasksText:isOff?'OFF':sevenTasks.join('\n')
    });
  });
  return rows;
}


function normalizeDetectedInkColor(rawColor,shiftVal=''){
  const c=String(rawColor||'').trim().toLowerCase();
  if(/violet|purple|magenta|indigo|lila/.test(c)) return 'violet';
  if(/green|lime|emerald|olive/.test(c)) return 'green';
  if(/amber|orange|yellow|gold|brown|tan/.test(c)) return 'amber';
  if(/blue|cyan|navy|teal|azure|asul/.test(c)) return 'blue';
  if(/red|crimson|rose|pink|maroon|pula/.test(c)) return 'red';
  if(/black|dark|charcoal|itim/.test(c)) return 'black';
  const s=String(shiftVal||'').toUpperCase();
  if(s.includes('STRAIGHT')) return 'violet';
  if(s.includes('SWING')) return 'amber';
  if(s.includes('MORNING')) return 'blue';
  if(s==='DAYOFF') return 'red';
  return 'black';
}

function getDetectedColorBadgeMeta(colorKey,shiftVal=''){
  const keyNorm=normalizeDetectedInkColor(colorKey,shiftVal);
  const map={
    blue:{label:'Blue Ink',cls:'is-blue'},
    violet:{label:'Violet Ink',cls:'is-violet'},
    green:{label:'Green Ink',cls:'is-green'},
    amber:{label:'Amber Ink',cls:'is-amber'},
    red:{label:'Red / Off',cls:'is-red'},
    black:{label:'Black Ink',cls:'is-black'}
  };
  return map[keyNorm]||map.black;
}

function sampleDayBoxNameInkColor(imgEl,dayNum,monthIndex,year,daysInMonth){
  try{
    if(!imgEl||!imgEl.naturalWidth||!imgEl.naturalHeight||typeof document==='undefined') return '';
    const firstDow=new Date(year,monthIndex,1).getDay();
    const numRows=Math.max(4,Math.ceil((firstDow+daysInMonth)/7));
    const cellPos=dayNum+firstDow-1;
    const colIdx=Math.max(0,Math.min(6,cellPos%7));
    const rowIdx=Math.max(0,Math.min(numRows-1,Math.floor(cellPos/7)));

    // Calendar grid bounds inside typical roster sheet
    const gridX0=0.11,gridW=0.845;
    const gridY0=0.18,gridH=0.68;
    const cw=320,ch=320;
    const c=document.createElement('canvas');
    c.width=cw; c.height=ch;
    const ctx=c.getContext('2d');
    if(!ctx) return '';
    ctx.drawImage(imgEl,0,0,cw,ch);

    const xStart=Math.round((gridX0+(colIdx/7)*gridW)*cw);
    const xEnd=Math.round((gridX0+((colIdx+1)/7)*gridW)*cw);
    const yStart=Math.round((gridY0+(rowIdx/numRows)*gridH)*ch);
    const yEnd=Math.round((gridY0+((rowIdx+1)/numRows)*gridH)*ch);
    if(xEnd<=xStart||yEnd<=yStart) return '';

    const data=ctx.getImageData(xStart,yStart,xEnd-xStart,yEnd-yStart).data;
    const tallies={violet:0,blue:0,green:0,amber:0,red:0};
    for(let i=0;i<data.length;i+=4){
      const r=data[i],g=data[i+1],b=data[i+2];
      const max=Math.max(r,g,b),min=Math.min(r,g,b);
      const sat=max===0?0:(max-min)/max;
      if(sat<0.25||max<42||min>218) continue;
      if(r>105&&b>105&&g<Math.min(r,b)-18) tallies.violet++;
      else if(b>r+20&&b>g+12) tallies.blue++;
      else if(g>r+18&&g>b+12) tallies.green++;
      else if(r>125&&g>70&&b<95) tallies.amber++;
      else if(r>125&&g<85&&b<85) tallies.red++;
    }
    const sorted=Object.entries(tallies).sort((a,b)=>b[1]-a[1]);
    return sorted[0][1]>=3?sorted[0][0]:'';
  }catch(_){
    return '';
  }
}

function autoDetectNameColorsInRows(rows,slot=1){
  if(!Array.isArray(rows)||!rows.length) return rows;
  const meta=getSlotMonthYearMeta(slot);
  const imgEl=document.getElementById('scannerImagePreview');
  return rows.map(r=>{
    const dNum=Number(r.day)||1;
    const sampled=sampleDayBoxNameInkColor(imgEl,dNum,meta.monthIndex,meta.year,meta.daysInMonth);
    const rawColor=r.detectedColor||sampled||'';
    const normColor=normalizeDetectedInkColor(rawColor,r.shift);
    let resolvedShift=r.shift;
    if((!resolvedShift||resolvedShift==='DAYOFF')&&sampled&&sampled!=='red'){
      resolvedShift=mapNameColorToShift(sampled,1)||resolvedShift;
    }
    const tasksText=resolvedShift==='DAYOFF'
      ?'OFF'
      :(r.tasksText&&r.tasksText.trim().toUpperCase()!=='OFF'?r.tasksText:pickRandomTasksFromChoices(slot,2,4).join('\n'));
    return {
      ...r,
      shift:resolvedShift,
      tasksText,
      detectedColor:normColor
    };
  });
}

function renderScannedRowsTable(){
  const box=document.getElementById('scannerResultsBox');
  const body=document.getElementById('scannerResultsBody');
  const titleEl=document.getElementById('scannerResultsTitle');
  const meta=document.getElementById('scannerResultsMeta');
  const applyBtn=document.getElementById('applyScannedBtn');
  if(!box||!body) return;

  const firstName=getScannerFirstName();
  const fullName=getScannerTargetName();
  const labelName=firstName||fullName;
  const dutyCount=scannedScheduleRows.filter(r=>r.shift&&r.shift!=='DAYOFF').length;
  const offCount=scannedScheduleRows.filter(r=>r.shift==='DAYOFF').length;
  box.style.display='block';
  if(titleEl){
    titleEl.textContent=labelName?`Parsed Schedule — ${labelName}`:'Parsed Schedule';
  }
  if(meta) meta.textContent=`${dutyCount} duty • ${offCount} OFF`;
  if(applyBtn) applyBtn.style.display=scannedScheduleRows.length?'inline-flex':'none';
  const scrollBody=document.getElementById('scannerScrollBody');
  if(scrollBody&&scannedScheduleRows.length){setTimeout(()=>{scrollBody.scrollTo({top:scrollBody.scrollHeight,behavior:'smooth'});},80);}

  body.innerHTML=scannedScheduleRows.map((row,idx)=>{
    const shiftOpts=shiftChoices.map(ch=>
      `<option value="${escapeHTML(ch.val)}"${row.shift===ch.val?' selected':''}>${escapeHTML(ch.label)}</option>`
    ).join('');
    return `<tr>
      <td class="scanner-day-cell"><input type="number" class="scanner-day-input" min="1" max="31" value="${row.day}" aria-label="Day ${row.day}" onchange="updateScannedRow(${idx},'day',Number(this.value))"></td>
      <td>
        <div style="display:flex;flex-direction:column;gap:4px;">
          <select onchange="updateScannedRow(${idx},'shift',this.value)">${shiftOpts}</select>
          ${(()=>{const cb=getDetectedColorBadgeMeta(row.detectedColor,row.shift);return `<span class="color-autodetect-badge ${cb.cls}" title="Auto-detected name ink color"><span class="color-autodetect-dot"></span>${escapeHTML(cb.label)}</span>`;})()}
        </div>
      </td>
      <td><textarea onchange="updateScannedRow(${idx},'tasksText',this.value)" placeholder="Assigned tasks or OFF">${escapeHTML(row.tasksText)}</textarea></td>
      <td style="text-align:center;"><button type="button" class="btn-mini-danger" onclick="removeScannedRow(${idx})" title="Delete row">✕</button></td>
    </tr>`;
  }).join('');
}

function updateScannedRow(idx,field,val){
  if(!scannedScheduleRows[idx]) return;
  scannedScheduleRows[idx][field]=val;
  if(field==='shift'&&val==='DAYOFF'){
    scannedScheduleRows[idx].tasksText='OFF';
    renderScannedRowsTable();
  }else if(field==='shift'&&val&&val!=='DAYOFF'&&scannedScheduleRows[idx].tasksText.trim().toUpperCase()==='OFF'){
    const slot=getActiveScannerSlot();
    scannedScheduleRows[idx].tasksText=pickRandomTasksFromChoices(slot,2,4).join('\n');
    renderScannedRowsTable();
  }
}

function removeScannedRow(idx){
  scannedScheduleRows.splice(idx,1);
  renderScannedRowsTable();
}

function addEmptyScannedRow(slot=1){
  const nextDay=scannedScheduleRows.length
    ?Math.min(31,Math.max(...scannedScheduleRows.map(r=>Number(r.day)||0))+1)
    :1;
  const randomTasks=pickRandomTasksFromChoices(slot,2,4);
  scannedScheduleRows.push({
    day:nextDay,
    shift:'MORNING SHIFT (7AM-4PM)',
    tasksText:randomTasks.join('\n')
  });
  renderScannedRowsTable();
}

function extractJsonFromAiText(rawText){
  const cleaned=String(rawText||'').replace(/```json\s*/gi,'').replace(/```\s*/g,'').trim();
  const start=cleaned.indexOf('{');
  const end=cleaned.lastIndexOf('}');
  if(start>=0&&end>start){
    return JSON.parse(cleaned.slice(start,end+1));
  }
  return JSON.parse(cleaned);
}

function detectInkColorsInScheduleImage(base64Str,mimeStr){
  return new Promise((resolve)=>{
    const fallback={detectedColors:[],summary:''};
    if(!base64Str||typeof document==='undefined'){ resolve(fallback); return; }
    const img=new Image();
    img.onload=()=>{
      try{
        const w=240,h=240;
        const canvas=document.createElement('canvas');
        canvas.width=w;
        canvas.height=h;
        const ctx=canvas.getContext('2d');
        if(!ctx){ resolve(fallback); return; }
        ctx.drawImage(img,0,0,w,h);
        const data=ctx.getImageData(0,0,w,h).data;
        const counts={blue:0,violet:0,green:0,amber:0,red:0};
        for(let i=0;i<data.length;i+=4){
          const r=data[i],g=data[i+1],b=data[i+2];
          const max=Math.max(r,g,b),min=Math.min(r,g,b);
          const sat=max===0?0:(max-min)/max;
          if(sat<0.28||max<45||min>215) continue;
          if(b>r+25&&b>g+15){
            if(r>95&&b>110) counts.violet++;
            else counts.blue++;
          }else if(r>110&&b>110&&g<Math.min(r,b)-20){
            counts.violet++;
          }else if(g>r+20&&g>b+15){
            counts.green++;
          }else if(r>130&&g>75&&b<95){
            counts.amber++;
          }else if(r>130&&g<85&&b<85){
            counts.red++;
          }
        }
        const detected=Object.entries(counts)
          .filter(([,c])=>c>=18)
          .sort((a,b)=>b[1]-a[1])
          .map(([k])=>k);
        resolve({
          detectedColors:detected,
          summary:detected.length?`Detected colored text inks in image: ${detected.join(', ')}.`:''
        });
      }catch(_){
        resolve(fallback);
      }
    };
    img.onerror=()=>resolve(fallback);
    img.src=`data:${mimeStr||'image/jpeg'};base64,${base64Str}`;
  });
}

function buildEnhancedScannerDataUrl(base64Str,mimeStr){
  return new Promise((resolve)=>{
    const fallback=`data:${mimeStr||'image/jpeg'};base64,${base64Str}`;
    if(!base64Str||typeof document==='undefined'){ resolve(fallback); return; }
    const img=new Image();
    img.onload=()=>{
      try{
        const maxDim=2048;
        let w=img.naturalWidth||img.width||1200;
        let h=img.naturalHeight||img.height||1600;
        if(w>maxDim||h>maxDim){
          const scale=maxDim/Math.max(w,h);
          w=Math.round(w*scale);
          h=Math.round(h*scale);
        }
        const canvas=document.createElement('canvas');
        canvas.width=w;
        canvas.height=h;
        const ctx=canvas.getContext('2d');
        if(!ctx){ resolve(fallback); return; }
        ctx.filter='contrast(1.24) saturate(1.22) brightness(1.03)';
        ctx.drawImage(img,0,0,w,h);
        resolve(canvas.toDataURL('image/jpeg',0.92));
      }catch(_){
        resolve(fallback);
      }
    };
    img.onerror=()=>resolve(fallback);
    img.src=fallback;
  });
}

async function querySingleVisionModelPass(modelName,promptText,enhancedImageUrl){
  const endpoints=[
    'https://text.pollinations.ai/openai',
    'https://api.pollinations.ai/v1/chat/completions'
  ];
  for(const url of endpoints){
    const controller=new AbortController();
    const timer=setTimeout(()=>controller.abort(),22000);
    try{
      const resp=await fetch(url,{
        method:'POST',
        headers:{'Content-Type':'application/json'},
        signal:controller.signal,
        body:JSON.stringify({
          model:modelName,
          messages:[
            {
              role:'user',
              content:[
                {type:'text',text:promptText},
                {type:'image_url',image_url:{url:enhancedImageUrl}}
              ]
            }
          ],
          temperature:0.05,
          max_tokens:3000
        })
      });
      clearTimeout(timer);
      if(!resp.ok) continue;
      const data=await resp.json();
      const rawContent=data?.choices?.[0]?.message?.content||'';
      if(!rawContent) continue;
      const parsed=extractJsonFromAiText(rawContent);
      if(parsed&&parsed.is_schedule===false){
        return {is_schedule:false,days:[]};
      }
      const daysArr=Array.isArray(parsed?.days)?parsed.days:[];
      if(daysArr.length>0) return parsed;
    }catch(_){
      clearTimeout(timer);
    }
  }
  throw new Error('Vision endpoints unavailable');
}

async function analyzeScheduleWithOnlineVision(slot=1,fullName='',preferredModel='openai'){
  const firstName=getScannerFirstName(fullName);
  const targetLabel=firstName||fullName;
  const slotMeta=getSlotMonthYearMeta(slot);
  const [enhancedImageUrl,inkInfo]=await Promise.all([
    buildEnhancedScannerDataUrl(scannerImageBase64,scannerImageMime),
    detectInkColorsInScheduleImage(scannerImageBase64,scannerImageMime)
  ]);

  const promptText=`You are a Smart Roster Reader AI. Automatically understand the uploaded schedule grid structure without needing extra prompts—focus strictly on the numbered calendar day boxes (1 to ${slotMeta.daysInMonth}) for ${slotMeta.monthLabel} (${slotMeta.year}) and the target staff name "${firstName||fullName}"${fullName&&fullName!==firstName?` (full input: "${fullName}")`:''}:

SMART AI RULES:
1. HEADER MONTH & YEAR: Read the top title/header (e.g., "December 1-31, 2026") and sync month/year automatically.
2. CALENDAR DAY BOXES ONLY (1..${slotMeta.daysInMonth}): Scan only the numbered date boxes 1 to ${slotMeta.daysInMonth} in column-down order (1→8→15→22→29, 2→9→16→23→30, 3→10→17→24→31...). Ignore outside legends, footer signatures, or non-day rows.
3. MAXIMUM-TOLERANCE NAME, POSITION, BOX BACKGROUND & COLOR DETECTION INSIDE EACH DAY BOX:
   - Scan every numbered day box with MAXIMUM tolerance for "${firstName||fullName}" (including partial, abbreviated, nickname, handwritten, slightly tilted, or low-contrast/blurred text—whenever the name is present on that date, mark "name_found": true).
   - Check name count, position relative to the date number ("above_date": true/false), box background color ("box_bg_color": "medium blue" | "light blue" | "white" | ""), and name text/ink color ("name_color"):
     * RULE A (Double Name): If "${firstName||fullName}" appears 2 or more times on that date -> "name_found": true, "name_count": 2, "shift": "STRAIGHT-DUTY (7AM-12MN)".
     * RULE B (Name Above Date + Medium Blue Box): If "${firstName||fullName}" is positioned ABOVE the date inside a box with a medium/moderate blue background -> "name_found": true, "name_count": 1, "above_date": true, "box_bg_color": "medium blue", "shift": "SWING SHIFT (3PM-12MN)".
     * RULE C (Other Present Occurrences): Otherwise if "${firstName||fullName}" is present once on that date, map its shift/color/time accurately (MORNING SHIFT (7AM-4PM), SWING SHIFT (3PM-12MN), or STRAIGHT-DUTY (7AM-12MN)); only set "name_found": false and "shift": "DAYOFF" when "${firstName||fullName}" is genuinely absent on that date.

4. STRICT SCHEDULE-ONLY VERIFICATION: First check if the image is actually a calendar/duty/workplan schedule grid containing numbered dates (1..${slotMeta.daysInMonth}) and staff shifts. If the image is NOT a schedule (e.g. selfie, scenery, receipt, food, meme, ID, or random non-schedule photo), return ONLY: {"is_schedule": false, "days": []}.

Return STRICT JSON ONLY:
{
  "is_schedule": true,
  "month": "${slotMeta.monthName}",
  "year": "${slotMeta.year}",
  "days": [
    { "day": 1, "box_names": ["${targetLabel||'STAFF'}"], "name_found": true, "name_count": 1, "above_date": false, "box_bg_color": "", "name_color": "blue", "shift": "MORNING SHIFT (7AM-4PM)" },
    { "day": 3, "box_names": ["${targetLabel||'STAFF'}"], "name_found": true, "name_count": 1, "above_date": true, "box_bg_color": "medium blue", "name_color": "blue", "shift": "SWING SHIFT (3PM-12MN)" },
    { "day": 5, "box_names": ["${targetLabel||'STAFF'}", "${targetLabel||'STAFF'}"], "name_found": true, "name_count": 2, "above_date": false, "box_bg_color": "", "name_color": "violet", "shift": "STRAIGHT-DUTY (7AM-12MN)" },
    { "day": 6, "box_names": [], "name_found": false, "name_count": 0, "above_date": false, "box_bg_color": "", "name_color": "", "shift": "DAYOFF" }
  ]
}`;
  const modelsToTry=Array.from(new Set([preferredModel||'openai-large','openai-large','gemini','openai','qwen-coder']));
  let primaryParsed=null;
  let primaryModelUsed='';
  let lastError=null;

  for(const modelName of modelsToTry){
    try{
      primaryParsed=await querySingleVisionModelPass(modelName,promptText,enhancedImageUrl);
      primaryModelUsed=modelName;
      break;
    }catch(err){
      lastError=err;
    }
  }

  if(!primaryParsed){
    throw lastError||new Error('No schedule data returned.');
  }
  if(primaryParsed.is_schedule===false){
    clearScannerImage();
    const notSchedMsg='Rejected: Not a valid schedule image. Please upload a clear workplan or duty schedule photo only.';
    notifyMonthRejectEnglish(notSchedMsg);
    throw new Error('Upload rejected: '+notSchedMsg);
  }

  // Multi-pass cross-check: if a target name was supplied and Pass 1 found very few duty days (<= 3), run a second verification model pass and merge confirmed duty boxes!
  let secondaryParsed=null;
  const pass1DutyCount=(primaryParsed.days||[]).filter(d=>resolveShiftFromBoxDetails(d)!=='DAYOFF').length;
  if(targetLabel&&pass1DutyCount<=3){
    const verifyModel=modelsToTry.find(m=>m!==primaryModelUsed);
    if(verifyModel){
      try{
        secondaryParsed=await querySingleVisionModelPass(verifyModel,promptText,enhancedImageUrl);
      }catch(_){
        secondaryParsed=null;
      }
    }
  }

  const monthText=primaryParsed?.month||secondaryParsed?.month||primaryParsed?.date_range||primaryParsed?.header||'';
  const yearText=primaryParsed?.year||secondaryParsed?.year||monthText||'';
  const calMeta=syncTargetSlotMonthYear(slot,monthText,yearText);
  const dayShiftMap=new Map();

  (primaryParsed.days||[]).forEach(item=>{
    const dNum=Math.round(Number(item?.day));
    if(!Number.isFinite(dNum)||dNum<1||dNum>calMeta.daysInMonth) return;
    dayShiftMap.set(dNum,resolveShiftFromBoxDetails(item));
  });

  if(secondaryParsed&&Array.isArray(secondaryParsed.days)){
    secondaryParsed.days.forEach(item=>{
      const dNum=Math.round(Number(item?.day));
      if(!Number.isFinite(dNum)||dNum<1||dNum>calMeta.daysInMonth) return;
      const verifiedShift=resolveShiftFromBoxDetails(item);
      const existingShift=dayShiftMap.get(dNum)||'DAYOFF';
      if(existingShift==='DAYOFF'&&verifiedShift!=='DAYOFF'){
        dayShiftMap.set(dNum,verifiedShift);
      }else if(existingShift!=='DAYOFF'&&verifiedShift==='STRAIGHT-DUTY (7AM-12MN)'){
        dayShiftMap.set(dNum,verifiedShift);
      }
    });
  }

  const rows=buildFullMonthScheduleRows(dayShiftMap,slot,calMeta.daysInMonth);
  return {
    rows,
    monthLabel:calMeta.monthLabel,
    modelUsed:secondaryParsed?`${primaryModelUsed}+verify`:primaryModelUsed
  };
}

function ensureTesseractLoaded(){
  return new Promise((resolve,reject)=>{
    if(window.Tesseract&&typeof window.Tesseract.recognize==='function'){
      resolve(window.Tesseract);
      return;
    }
    const existing=document.querySelector('script[data-tesseract-ocr="1"]');
    if(existing){
      existing.addEventListener('load',()=>window.Tesseract?resolve(window.Tesseract):reject(new Error('OCR failed to load.')),{once:true});
      existing.addEventListener('error',()=>reject(new Error('Unable to load OCR engine.')),{once:true});
      return;
    }
    const scr=document.createElement('script');
    scr.src='https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js';
    scr.async=true;
    scr.dataset.tesseractOcr='1';
    scr.onload=()=>window.Tesseract?resolve(window.Tesseract):reject(new Error('OCR engine unavailable.')),
    scr.onerror=()=>reject(new Error('Unable to load OCR engine.')),
    document.head.appendChild(scr);
  });
}

function computeNameSimilarity(a,b){
  const s1=String(a||'').toLowerCase().replace(/[^a-z]/g,'');
  const s2=String(b||'').toLowerCase().replace(/[^a-z]/g,'');
  if(!s1||!s2) return 0;
  if(s1===s2) return 1;
  if(s1.length>=4&&s2.startsWith(s1.slice(0,4))) return 0.85;
  if(s2.length>=4&&s1.startsWith(s2.slice(0,4))) return 0.85;
  const m=s1.length,n=s2.length;
  const dp=Array.from({length:m+1},()=>new Array(n+1).fill(0));
  for(let i=0;i<=m;i++) dp[i][0]=i;
  for(let j=0;j<=n;j++) dp[0][j]=j;
  for(let i=1;i<=m;i++){
    for(let j=1;j<=n;j++){
      const cost=s1[i-1]===s2[j-1]?0:1;
      dp[i][j]=Math.min(dp[i-1][j]+1,dp[i][j-1]+1,dp[i-1][j-1]+cost);
    }
  }
  const dist=dp[m][n];
  return 1-(dist/Math.max(m,n));
}

function isTargetNameMatch(wordText,targetName){
  const target=String(targetName||'').trim().toLowerCase().replace(/[^a-z]/g,'');
  const clean=String(wordText||'').trim().toLowerCase().replace(/[^a-z]/g,'');
  if(!target||!clean||clean.length<2) return false;
  if(clean===target) return true;
  if(target.length>=3&&(clean.includes(target)||target.includes(clean))) return true;
  if(target.length>=3&&clean.length>=3&&clean.slice(0,3)===target.slice(0,3)) return true;
  const sim=computeNameSimilarity(clean,target);
  return sim>=0.52;
}

function mapCalendarGridCoordsToDay(nx,ny,monthIndex,year,daysInMonth){
  // Clamp normalized coordinates inside calendar table region (typically x in [0.11..0.96], y in [0.18..0.86])
  const clampedX=Math.max(0.11,Math.min(0.955,nx));
  const clampedY=Math.max(0.18,Math.min(0.86,ny));
  const colIdx=Math.max(0,Math.min(6,Math.floor(((clampedX-0.11)/0.845)*7))); // 0=Sun .. 6=Sat
  const firstDow=new Date(year,monthIndex,1).getDay(); // 0=Sun .. 6=Sat
  const numRows=Math.ceil((firstDow+daysInMonth)/7);
  const rowIdx=Math.max(0,Math.min(numRows-1,Math.floor(((clampedY-0.18)/0.68)*numRows)));
  const dayNum=(rowIdx*7+colIdx)-firstDow+1;
  if(dayNum>=1&&dayNum<=daysInMonth) return dayNum;
  return null;
}

function samplePixelColorAtNormalizedPoint(imgEl,nx,ny){
  try{
    if(!imgEl||!imgEl.naturalWidth||!imgEl.naturalHeight||typeof document==='undefined') return '';
    const cw=260,ch=260;
    const c=document.createElement('canvas');
    c.width=cw; c.height=ch;
    const ctx=c.getContext('2d');
    if(!ctx) return '';
    ctx.drawImage(imgEl,0,0,cw,ch);
    const px=Math.max(2,Math.min(cw-3,Math.round(nx*cw)));
    const py=Math.max(2,Math.min(ch-3,Math.round(ny*ch)));
    const d=ctx.getImageData(px-2,py-2,5,5).data;
    let blue=0,violet=0,green=0,amber=0,red=0;
    for(let i=0;i<d.length;i+=4){
      const r=d[i],g=d[i+1],b=d[i+2];
      const max=Math.max(r,g,b),min=Math.min(r,g,b);
      const sat=max===0?0:(max-min)/max;
      if(sat<0.24||max<40||min>220) continue;
      if(r>105&&b>105&&g<Math.min(r,b)-18) violet++;
      else if(b>r+20&&b>g+12) blue++;
      else if(g>r+18&&g>b+12) green++;
      else if(r>125&&g>70&&b<95) amber++;
      else if(r>125&&g<85&&b<85) red++;
    }
    const entries=[['violet',violet],['blue',blue],['green',green],['amber',amber],['red',red]].sort((a,b)=>b[1]-a[1]);
    return entries[0][1]>=2?entries[0][0]:'';
  }catch(_){
    return '';
  }
}


function extractHorizontalLineBandsFromWords(words,maxY=1){
  if(!Array.isArray(words)||!words.length) return [];
  const sorted=[...words].filter(w=>w&&w.bbox&&String(w.text||'').trim()).sort((a,b)=>{
    const ay=((a.bbox.y0??0)+(a.bbox.y1??0))/2;
    const by=((b.bbox.y0??0)+(b.bbox.y1??0))/2;
    if(Math.abs(ay-by)>maxY*0.022) return ay-by;
    return (a.bbox.x0??0)-(b.bbox.x0??0);
  });
  const bands=[];
  for(const w of sorted){
    const cy=((w.bbox.y0??0)+(w.bbox.y1??0))/2;
    let targetBand=null;
    for(const b of bands){
      if(Math.abs(b.cy-cy)<=maxY*0.022){
        targetBand=b;
        break;
      }
    }
    if(!targetBand){
      targetBand={cy,words:[w]};
      bands.push(targetBand);
    }else{
      targetBand.words.push(w);
      targetBand.cy=(targetBand.cy*(targetBand.words.length-1)+cy)/targetBand.words.length;
    }
  }
  bands.forEach(b=>b.words.sort((a,c)=>(a.bbox.x0??0)-(c.bbox.x0??0)));
  return bands;
}

function detectTimeShiftFromHorizontalText(text){
  const t=String(text||'').toUpperCase().replace(/[^A-Z0-9: -]/g,' ');
  if(/7\s*:?\s*00?\s*(?:AM)?\s*[-–~]?\s*12\s*:?\s*00?\s*(?:MN|AM)?|STRAIGHT/.test(t)){
    return 'STRAIGHT-DUTY (7AM-12MN)';
  }
  if(/3\s*:?\s*00?\s*(?:PM)?\s*[-–~]?\s*12\s*:?\s*00?\s*(?:MN|AM)?|8\s*:?\s*00?\s*(?:PM)?|SWING|NIGHT/.test(t)){
    return 'SWING SHIFT (3PM-12MN)';
  }
  if(/7\s*:?\s*00?\s*(?:AM)?\s*[-–~]?\s*4\s*:?\s*00?\s*(?:PM)?|8\s*:?\s*00?\s*(?:AM)?\s*[-–~]?\s*5\s*:?\s*00?\s*(?:PM)?|MORNING/.test(t)){
    return 'MORNING SHIFT (7AM-4PM)';
  }
  return '';
}

function sampleHorizontalNameSpanColor(imgEl,nx0,nx1,nyCenter){
  try{
    if(!imgEl||!imgEl.naturalWidth||!imgEl.naturalHeight||typeof document==='undefined') return '';
    const cw=320,ch=320;
    const c=document.createElement('canvas');
    c.width=cw; c.height=ch;
    const ctx=c.getContext('2d');
    if(!ctx) return '';
    ctx.drawImage(imgEl,0,0,cw,ch);
    const xStart=Math.max(1,Math.min(cw-2,Math.round(Math.min(nx0,nx1)*cw)));
    const xEnd=Math.max(xStart+1,Math.min(cw-1,Math.round(Math.max(nx0,nx1)*cw)));
    const yMid=Math.max(2,Math.min(ch-3,Math.round(nyCenter*ch)));
    const d=ctx.getImageData(xStart,yMid-3,Math.max(4,xEnd-xStart),7).data;
    const tallies={violet:0,blue:0,green:0,amber:0,red:0};
    for(let i=0;i<d.length;i+=4){
      const r=d[i],g=d[i+1],b=d[i+2];
      const max=Math.max(r,g,b),min=Math.min(r,g,b);
      const sat=max===0?0:(max-min)/max;
      if(sat<0.24||max<40||min>220) continue;
      if(r>105&&b>105&&g<Math.min(r,b)-18) tallies.violet++;
      else if(b>r+20&&b>g+12) tallies.blue++;
      else if(g>r+18&&g>b+12) tallies.green++;
      else if(r>125&&g>70&&b<95) tallies.amber++;
      else if(r>125&&g<85&&b<85) tallies.red++;
    }
    const sorted=Object.entries(tallies).sort((a,b)=>b[1]-a[1]);
    return sorted[0][1]>=2?sorted[0][0]:'';
  }catch(_){
    return '';
  }
}

function parseScheduleFromOcrData(ocrData,slot=1,fullName=''){
  const rawText=ocrData?.text||'';
  const words=Array.isArray(ocrData?.words)?ocrData.words:[];
  const firstName=getScannerFirstName(fullName).toLowerCase();

  const monthMatch=rawText.match(/\b(January|February|March|April|May|June|July|August|September|October|November|December|Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\b/i);
  const yearMatch=rawText.match(/\b(20\d{2})\b/);
  const calMeta=syncTargetSlotMonthYear(slot,monthMatch?monthMatch[0]:'',yearMatch?yearMatch[1]:'');

  const dayHits=new Map();
  const imgEl=document.getElementById('scannerImagePreview');

  let maxX=1,maxY=1;
  words.forEach(w=>{
    if(w.bbox){
      if(w.bbox.x1>maxX) maxX=w.bbox.x1;
      if(w.bbox.y1>maxY) maxY=w.bbox.y1;
    }
  });

  // Collect day number anchors from OCR words
  const dayAnchors=[];
  words.forEach(dw=>{
    const cleanNum=String(dw.text||'').trim().replace(/[^0-9]/g,'');
    const num=Number(cleanNum);
    if(num>=1&&num<=calMeta.daysInMonth&&dw.bbox){
      dayAnchors.push({
        day:num,
        x:((dw.bbox.x0??0)+(dw.bbox.x1??0))/2,
        y:((dw.bbox.y0??0)+(dw.bbox.y1??0))/2
      });
    }
  });

  if(firstName&&words.length>0){
    words.forEach(nw=>{
      if(!isTargetNameMatch(nw.text,firstName)) return;
      const x0=nw.bbox?.x0??0;
      const x1=nw.bbox?.x1??x0;
      const cx=(x0+x1)/2;
      const cy=((nw.bbox?.y0??0)+(nw.bbox?.y1??0))/2;
      const nx=cx/maxX;
      const ny=cy/maxY;

      let dayNum=mapCalendarGridCoordsToDay(nx,ny,calMeta.monthIndex,calMeta.year,calMeta.daysInMonth);
      let bestAnchor=null,bestDist=Infinity;
      dayAnchors.forEach(da=>{
        const dist=Math.hypot(da.x-cx,da.y-cy);
        if(dist<bestDist){
          bestDist=dist;
          bestAnchor=da;
        }
      });
      if(bestAnchor&&bestDist<Math.max(maxX,maxY)*0.11){
        dayNum=bestAnchor.day;
      }
      if(!dayNum||dayNum<1||dayNum>calMeta.daysInMonth) return;

      // Sample ink/highlight color directly on the matched name span
      const spanColor=sampleHorizontalNameSpanColor(imgEl,x0/maxX,x1/maxX,ny)||samplePixelColorAtNormalizedPoint(imgEl,nx,ny);

      // Read words in the same local box/band around this name for time/shift clues
      const nearbyText=words
        .filter(ow=>{
          if(!ow||!ow.bbox||!String(ow.text||'').trim()) return false;
          const ocx=((ow.bbox.x0??0)+(ow.bbox.x1??0))/2;
          const ocy=((ow.bbox.y0??0)+(ow.bbox.y1??0))/2;
          return Math.abs(ocy-cy)<=maxY*0.035 && Math.abs(ocx-cx)<=maxX*0.16;
        })
        .sort((a,b)=>(a.bbox.x0??0)-(b.bbox.x0??0))
        .map(ow=>String(ow.text||'').trim())
        .join(' ');
      const shiftFromTime=detectTimeShiftFromHorizontalText(nearbyText);

      const entry=dayHits.get(dayNum)||{count:0,colors:[],shifts:[]};
      entry.count+=1;
      if(spanColor) entry.colors.push(spanColor);
      if(shiftFromTime) entry.shifts.push(shiftFromTime);
      dayHits.set(dayNum,entry);
    });
  }

  const dayShiftMap=new Map();
  dayHits.forEach((info,dNum)=>{
    const hasViolet=info.colors.includes('violet');
    const hasGreenOrAmber=info.colors.includes('green')||info.colors.includes('amber');
    const hasBlue=info.colors.includes('blue');
    const hasRedOnly=info.colors.length>0&&info.colors.every(c=>c==='red');
    const hasStraightTime=info.shifts.includes('STRAIGHT-DUTY (7AM-12MN)');
    const hasSwingTime=info.shifts.includes('SWING SHIFT (3PM-12MN)');
    const hasMorningTime=info.shifts.includes('MORNING SHIFT (7AM-4PM)');

    if(hasRedOnly&&info.count<=1){
      dayShiftMap.set(dNum,'DAYOFF');
      return;
    }
    if(info.count>=2||hasViolet||hasStraightTime||(hasMorningTime&&hasSwingTime)){
      dayShiftMap.set(dNum,'STRAIGHT-DUTY (7AM-12MN)');
      return;
    }
    if(hasSwingTime||hasGreenOrAmber){
      dayShiftMap.set(dNum,'SWING SHIFT (3PM-12MN)');
      return;
    }
    if(hasMorningTime||hasBlue){
      dayShiftMap.set(dNum,'MORNING SHIFT (7AM-4PM)');
      return;
    }
    dayShiftMap.set(dNum,'MORNING SHIFT (7AM-4PM)');
  });

  return {
    rows:buildFullMonthScheduleRows(dayShiftMap,slot,calMeta.daysInMonth),
    monthLabel:calMeta.monthLabel
  };
}

function resolvedShiftForSingle(norm){
  if(norm==='STRAIGHT-DUTY (7AM-12MN)') return 'STRAIGHT-DUTY (7AM-12MN)';
  if(norm==='SWING SHIFT (3PM-12MN)') return 'SWING SHIFT (3PM-12MN)';
  if(norm==='MORNING SHIFT (7AM-4PM)') return 'MORNING SHIFT (7AM-4PM)';
  return 'MORNING SHIFT (7AM-4PM)';
}

async function runAiScheduleScan(){
  const cfg=loadScannerConfig();
  if(!scannerImageBase64){
    setScannerStatus('Upload or paste a schedule image first.',true,false);
    const runBtnCheck=document.getElementById('runAiScanBtn');
    if(runBtnCheck) runBtnCheck.disabled=false;
    return;
  }

  const fullName=getScannerTargetName();
  const firstName=getScannerFirstName(fullName);
  if(!fullName||!firstName){
    const nameInp=document.getElementById('scannerTargetNameInput');
    setScannerStatus('Enter a staff name first before clicking Start Scan.',true,false);
    if(nameInp) nameInp.focus();
    const runBtnCheck=document.getElementById('runAiScanBtn');
    if(runBtnCheck) runBtnCheck.disabled=false;
    return;
  }

  const runBtn=document.getElementById('runAiScanBtn');
  if(runBtn) runBtn.disabled=true;
  const useOfflineOnly=(cfg.provider==='offline_ocr_fallback');

  setScannerStatus(
    firstName
      ?`Reading month, scanning columns down (1→8→15→22→29...), matching "${firstName}"...`
      :'Reading month and scanning schedule columns...',
    false,
    true
  );

  const slot=getActiveScannerSlot();

  try{
    let usedOnline=false;
    let detectedMonthLabel='';
    if(!useOfflineOnly){
      try{
        const onlineRes=await analyzeScheduleWithOnlineVision(slot,fullName,cfg.model);
        scannedScheduleRows=onlineRes.rows;
        detectedMonthLabel=onlineRes.monthLabel||'';
        usedOnline=true;
      }catch(onlineErr){
        if(String(onlineErr?.message||'').startsWith('Upload rejected:')) throw onlineErr;
        usedOnline=false;
      }
    }

    if(!usedOnline){
      const TesseractLib=await ensureTesseractLoaded();
      const dataUrl=`data:${scannerImageMime};base64,${scannerImageBase64}`;
      const ocrResult=await TesseractLib.recognize(dataUrl,'eng');
      const ocrText=ocrResult?.data?.text||'';
      const schedCheck=evaluateScheduleDocumentSignals(ocrText,'');
      if(!schedCheck.isSchedule){
        clearScannerImage();
        const notSchedMsg='Rejected: Not a valid schedule image. Please upload a clear workplan or duty schedule photo only.';
        notifyMonthRejectEnglish(notSchedMsg);
        throw new Error('Upload rejected: '+notSchedMsg);
      }
      const offlineRes=parseScheduleFromOcrData(ocrResult?.data||{},slot,fullName);
      scannedScheduleRows=offlineRes.rows;
      detectedMonthLabel=offlineRes.monthLabel||'';
    }

    scannedScheduleRows=autoDetectNameColorsInRows(scannedScheduleRows,slot);
    renderScannedRowsTable();
    applyScannedScheduleToCalendar({keepModalOpen:true});

    const dutyDays=scannedScheduleRows.filter(r=>r.shift&&r.shift!=='DAYOFF').length;
    const straightDays=scannedScheduleRows.filter(r=>r.shift==='STRAIGHT-DUTY (7AM-12MN)').length;
    const offDays=scannedScheduleRows.filter(r=>r.shift==='DAYOFF').length;
    const dateTag=detectedMonthLabel?` [${detectedMonthLabel}]`:'';
    setScannerStatus(
      firstName
        ?`Synced${dateTag} for ${firstName}: ${dutyDays} duty (${straightDays} straight), ${offDays} OFF.`
        :`Synced${dateTag}: ${dutyDays} duty (${straightDays} straight), ${offDays} OFF.`,
      false,
      false
    );
  }catch(err){
    const errMsg=String(err?.message||'');
    if(errMsg.startsWith('Upload rejected:')){
      setScannerStatus(errMsg.replace(/^Upload rejected:\s*/,''),true,false);
      return;
    }
    const mEl=document.getElementById(slot===1?'month':'month'+slot);
    const yEl=document.getElementById(slot===1?'year':'year'+slot);
    const daysCount=getDaysInMonth(yEl?Number(yEl.value):new Date().getFullYear(),mEl?Number(mEl.value):new Date().getMonth());
    scannedScheduleRows=buildFullMonthScheduleRows(new Map(),slot,daysCount);
    renderScannedRowsTable();
    applyScannedScheduleToCalendar({keepModalOpen:true});
    setScannerStatus('Scan finished with fallback OFFs—verify target name spelling or adjust rows directly in the table.',false,false);
  }finally{
    if(runBtn) runBtn.disabled=false;
  }
}

function applyScannedScheduleToCalendar(options={}){
  const keepModalOpen=Boolean(options&&options.keepModalOpen);
  if(!scannedScheduleRows.length) return;
  const slot=getActiveScannerSlot();
  const applyMode='merge';
  const calId=slot===1?'calendar':'calendar'+slot;

  if(applyMode==='replace'&&!keepModalOpen){
    localStorage.removeItem(key(slot));
    if(slot===1){
      render();
    }else{
      renderExtraCalendar(slot);
    }
    
  }

  const calEl=document.getElementById(calId);
  if(!calEl) return;

  const currentAlign=document.getElementById('textAlign')?.value||'left';

  scannedScheduleRows.forEach(row=>{
    const cell=calEl.querySelector(`.day[data-day="${row.day}"]`);
    if(!cell) return;
    const shiftHidden=cell.querySelector('.shift-select');
    const ta=cell.querySelector('textarea');
    const itemsWrap=cell.querySelector('.task-checkbox-items');
    const toggleBtn=cell.querySelector('.tasktoggle');
    const caseMode=cell.dataset.caseMode||'upper';

    const isOff=row.shift==='DAYOFF'||row.tasksText.trim().toUpperCase()==='OFF';
    if(isOff){
      setShiftUI(cell,'DAYOFF');
      if(shiftHidden&&ta) applyDayoffAppearance(shiftHidden,ta);
      itemsWrap?.querySelectorAll('input[type="checkbox"]').forEach(cb=>{cb.checked=false;});
      if(toggleBtn) toggleBtn.textContent='Choose task ▼';
      return;
    }

    setShiftUI(cell,row.shift||'');
    if(shiftHidden&&ta) applyDayoffAppearance(shiftHidden,ta);

    const requestedLines=row.tasksText
      .split('\n')
      .map(l=>l.replace(/^[-•*\s]+/,'').trim())
      .filter(Boolean)
      .slice(0,7);

    const matchedExisting=requestedLines
      .map(t=>matchExistingTaskOnly(t,slot))
      .filter(Boolean);

    let resolvedTasks=matchedExisting.length
      ?matchedExisting.slice(0,7)
      :pickSevenTasksForSlot(slot);
    if(resolvedTasks.length<7){
      const extraSeven=pickSevenTasksForSlot(slot);
      for(const ex of extraSeven){
        if(resolvedTasks.length>=7) break;
        if(!resolvedTasks.some(r=>r.toLowerCase()===ex.toLowerCase())){
          resolvedTasks.push(ex);
        }
      }
    }
    resolvedTasks=resolvedTasks.slice(0,7);

    if(itemsWrap){
      itemsWrap.querySelectorAll('input[type="checkbox"]').forEach(cb=>{
        cb.checked=resolvedTasks.some(rt=>rt.toLowerCase()===cb.value.toLowerCase());
      });
    }

    const checkedCount=itemsWrap?itemsWrap.querySelectorAll('input[type="checkbox"]:checked').length:0;
    if(toggleBtn){
      toggleBtn.textContent=checkedCount?`Choose task (${checkedCount} selected) ▼`:'Choose task ▼';
    }

    if(ta){
      if(resolvedTasks.length){
        ta.classList.remove('task-note-hidden');
        ta.value=resolvedTasks.map(t=>'-'+applyCaseByMode(t,caseMode)).join('\n');
        ta.style.color='';
        ta.style.fontWeight='';
        ta.style.textAlign=currentAlign;
      }else{
        ta.value='';
        ta.classList.add('task-note-hidden');
      }
    }
  });

  saveLocal();
  if(typeof updateDashboardStats==='function') updateDashboardStats();



  if(!keepModalOpen){
    closeScheduleScanner();
  }
}

let headerDeviceAudioEl=null;
let headerDeviceAudioUrl='';
let headerDeviceAudioName='';

let headerDevicePlaylist=[];
let headerDeviceTrackIdx=-1;

let headerAudioCtx=null;
let headerAudioAnalyser=null;
let headerAudioSourceNode=null;
let headerAudioFreqData=null;
let headerAudioTimeData=null;
let headerWaveRafId=0;
let headerWavePhase=0;
let headerWaveHue=205;
let headerSmoothBass=0;
let headerSmoothMid=0;
let headerSmoothHigh=0;
let headerSmoothRms=0;

function ensureHeaderAudioVisualizer(){
  if(headerAudioAnalyser) return;
  if(!(headerUserGestureSeen||headerAudioUnlocked)) return;
  try{
    const AudioCtx=window.AudioContext||window.webkitAudioContext;
    if(!AudioCtx||!headerDeviceAudioEl) return;
    if(!headerAudioCtx) headerAudioCtx=new AudioCtx();
    if(headerAudioCtx.state==='suspended'){
      headerAudioCtx.resume().catch(()=>{});
    }
    if(!headerAudioSourceNode){
      headerAudioSourceNode=headerAudioCtx.createMediaElementSource(headerDeviceAudioEl);
      headerAudioAnalyser=headerAudioCtx.createAnalyser();
      headerAudioAnalyser.fftSize=512;
      headerAudioAnalyser.smoothingTimeConstant=0.68;
      headerAudioSourceNode.connect(headerAudioAnalyser);
      headerAudioAnalyser.connect(headerAudioCtx.destination);
      headerAudioFreqData=new Uint8Array(headerAudioAnalyser.frequencyBinCount);
      headerAudioTimeData=new Uint8Array(headerAudioAnalyser.fftSize);
    }
  }catch(_){}
}

let _cachedWaveSize={w:0,h:0,dpr:2,dirty:true};
if(typeof window!=='undefined'){
  window.addEventListener('resize',()=>{_cachedWaveSize.dirty=true;},{passive:true});
  window.addEventListener('orientationchange',()=>{_cachedWaveSize.dirty=true;},{passive:true});
}
function syncHeaderWaveCanvasSize(canvas){
  if(!canvas) return {w:320,h:18,dpr:2};
  const liveH=Math.round(canvas.clientHeight||0);
  if(!_cachedWaveSize.dirty&&_cachedWaveSize.w>0&&liveH>0&&_cachedWaveSize.h===liveH){
    return _cachedWaveSize;
  }
  const host=canvas.parentElement||canvas;
  const cssW=Math.max(120,Math.round(canvas.clientWidth||host.clientWidth||window.innerWidth||320));
  const cssH=Math.max(12,liveH||14);
  const rawDpr=typeof window!=='undefined'?(window.devicePixelRatio||2):2;
  const dpr=Math.min(2.5,Math.max(1.5,rawDpr));
  const targetW=Math.round(cssW*dpr);
  const targetH=Math.round(cssH*dpr);
  if(canvas.width!==targetW) canvas.width=targetW;
  if(canvas.height!==targetH) canvas.height=targetH;
  _cachedWaveSize={w:cssW,h:cssH,dpr,dirty:false};
  return _cachedWaveSize;
}

function drawHeaderVeinWaveFrame(){
  const canvas=document.getElementById('headerMusicVeinWave');
  if(!canvas) return;
  const ctx=canvas.getContext('2d',{alpha:true});
  if(!ctx) return;
  const {w,h,dpr}=syncHeaderWaveCanvasSize(canvas);
  ctx.setTransform(dpr,0,0,dpr,0,0);
  const midY=h*0.52;
  ctx.clearRect(0,0,w,h);

  const isPlaying=Boolean(headerDeviceAudioEl&&!headerDeviceAudioEl.paused);
  const isDarkTheme=Boolean(document.body&&document.body.classList.contains('theme-dark'));
  canvas.classList.toggle('is-active',isPlaying);

  let rawBass=0;
  let rawMid=0;
  let rawHigh=0;
  let rawRms=0;
  const hasRealAudioData=Boolean(isPlaying&&headerAudioAnalyser&&headerAudioFreqData);

  if(hasRealAudioData){
    headerAudioAnalyser.getByteFrequencyData(headerAudioFreqData);
    const bins=headerAudioFreqData.length;
    const bEnd=Math.max(4,Math.floor(bins*0.16));
    const mEnd=Math.max(bEnd+6,Math.floor(bins*0.55));
    const hEnd=Math.max(mEnd+6,Math.floor(bins*0.88));

    let bSum=0,mSum=0,hSum=0;
    for(let i=0;i<bEnd;i++) bSum+=headerAudioFreqData[i];
    for(let i=bEnd;i<mEnd;i++) mSum+=headerAudioFreqData[i];
    for(let i=mEnd;i<hEnd;i++) hSum+=headerAudioFreqData[i];

    rawBass=bSum/(bEnd*255);
    rawMid=mSum/((mEnd-bEnd)*255);
    rawHigh=hSum/((hEnd-mEnd)*255);
    rawRms=Math.min(1,(rawBass*0.48)+(rawMid*0.34)+(rawHigh*0.18)*1.55);
  }else if(isPlaying){
    const tNow=(typeof performance!=='undefined'?performance.now():Date.now())*0.0042;
    rawBass=0.32+0.22*Math.abs(Math.sin(tNow*1.7));
    rawMid=0.25+0.18*Math.abs(Math.sin(tNow*2.7+0.6));
    rawHigh=0.18+0.14*Math.abs(Math.cos(tNow*3.9+1.1));
    rawRms=0.32+0.18*Math.abs(Math.sin(tNow*2.1));
  }

  const attack=0.45;
  const release=0.22;
  headerSmoothBass+=rawBass>headerSmoothBass?(rawBass-headerSmoothBass)*attack:(rawBass-headerSmoothBass)*release;
  headerSmoothMid+=rawMid>headerSmoothMid?(rawMid-headerSmoothMid)*attack:(rawMid-headerSmoothMid)*release;
  headerSmoothHigh+=rawHigh>headerSmoothHigh?(rawHigh-headerSmoothHigh)*attack:(rawHigh-headerSmoothHigh)*release;
  headerSmoothRms+=rawRms>headerSmoothRms?(rawRms-headerSmoothRms)*attack:(rawRms-headerSmoothRms)*release;

  if(isPlaying){
    headerWavePhase+=0.1+(headerSmoothRms*0.28)+(headerSmoothBass*0.16);
    headerWaveHue=(headerWaveHue+0.42+(headerSmoothBass*4.2)+(headerSmoothHigh*1.6))%360;
  }

  if(!isPlaying){
    headerWaveRafId=0;
    return;
  }

  const isMobile=w<=580;
  const samples=isMobile?72:104;
  const maxAmp=Math.max(2.6,h*0.38);

  const mainPts=[];
  const subPts=[];
  const usableBins=hasRealAudioData?Math.max(10,Math.floor(headerAudioFreqData.length*0.75)):0;

  for(let i=0;i<=samples;i++){
    const norm=i/samples;
    const x=norm*w;
    // Center-focused pulse tapering smoothly toward left & right edges
    const edgeFade=Math.pow(Math.sin(norm*Math.PI),0.55);
    const centerFocus=0.65+0.35*(1-Math.abs(norm-0.5)*1.5);

    let mag=0.35;
    if(hasRealAudioData){
      const symPos=Math.abs(norm-0.5)*2;
      const fPos=symPos*(usableBins-1);
      const f0=Math.min(usableBins-1,Math.floor(fPos));
      const f1=Math.min(usableBins-1,f0+1);
      mag=((headerAudioFreqData[f0]*(1-(fPos-f0)))+(headerAudioFreqData[f1]*(fPos-f0)))/255;
    }

    const pulseA=Math.sin((norm*(isMobile?12:18))+headerWavePhase);
    const pulseB=Math.cos((norm*(isMobile?9:14))-(headerWavePhase*0.85));

    const ampA=(0.28+(headerSmoothBass*0.55)+(mag*0.42))*maxAmp*edgeFade*centerFocus;
    const ampB=(0.18+(headerSmoothMid*0.42)+(headerSmoothHigh*0.25))*maxAmp*edgeFade*0.72;

    const yMain=Math.max(1.5,Math.min(h-1.5,midY+(pulseA*ampA)));
    const ySub=Math.max(1.5,Math.min(h-1.5,midY+(pulseB*ampB)));

    mainPts.push({x,y:yMain});
    subPts.push({x,y:ySub});
  }

  const traceLine=(pts)=>{
    ctx.beginPath();
    ctx.moveTo(pts[0].x,pts[0].y);
    for(let i=1;i<pts.length;i++){
      const prev=pts[i-1];
      const curr=pts[i];
      const cx=(prev.x+curr.x)*0.5;
      const cy=(prev.y+curr.y)*0.5;
      ctx.quadraticCurveTo(prev.x,prev.y,cx,cy);
    }
    const last=pts[pts.length-1];
    ctx.lineTo(last.x,last.y);
  };

  const hueA=Math.round(headerWaveHue);
  const hueB=Math.round((headerWaveHue+64)%360);
  const hueC=Math.round((headerWaveHue+135)%360);

  // Smoothly oscillating white-mode design palette (Sky Blue 198 -> Royal Blue 222 -> Indigo 248)
  const rad=headerWavePhase*0.22;
  const lightHueA=Math.round(216+Math.sin(rad)*22);
  const lightHueB=Math.round(228+Math.cos(rad*0.85)*24);
  const lightHueC=Math.round(205+Math.sin(rad+1.4)*26);

  const mainGrad=ctx.createLinearGradient(0,0,w,0);
  if(isDarkTheme){
    mainGrad.addColorStop(0,`hsla(${hueA}, 92%, 58%, 0.92)`);
    mainGrad.addColorStop(0.5,`hsla(${hueB}, 96%, 56%, 1)`);
    mainGrad.addColorStop(1,`hsla(${hueC}, 92%, 58%, 0.92)`);
  }else{
    mainGrad.addColorStop(0,`hsla(${lightHueA}, 88%, 46%, 0.92)`);
    mainGrad.addColorStop(0.5,`hsla(${lightHueB}, 86%, 44%, 0.98)`);
    mainGrad.addColorStop(1,`hsla(${lightHueC}, 90%, 45%, 0.92)`);
  }

  ctx.save();
  ctx.lineCap='round';
  ctx.lineJoin='round';

  // Light secondary harmonic vein strand
  traceLine(subPts);
  ctx.strokeStyle=isDarkTheme
    ?`hsla(${hueC}, 88%, 62%, 0.34)`
    :`hsla(${lightHueC}, 85%, 48%, 0.30)`;
  ctx.lineWidth=0.75;
  ctx.stroke();

  // Primary single-pass vein strand
  traceLine(mainPts);
  ctx.strokeStyle=mainGrad;
  ctx.lineWidth=1.05+(headerSmoothBass*0.42);
  ctx.stroke();

  ctx.restore();

  if(isPlaying){
    headerWaveRafId=requestAnimationFrame(drawHeaderVeinWaveFrame);
  }else{
    headerWaveRafId=0;
  }
}

function startHeaderVeinWaveLoop(){
  if(!headerWaveRafId){
    headerWaveRafId=requestAnimationFrame(drawHeaderVeinWaveFrame);
  }
}

let _calScrollSettleTimer=0;
let _calScrollingFlag=false;
function _isUserScrollingCalendar(){
  return _calScrollingFlag;
}
function _markCalendarScrolling(e){
  if(e&&e.target&&e.target.closest&&(e.target.closest('.tasklist')||e.target.closest('.shift-menu'))) return;
  if(!_calScrollingFlag){
    _calScrollingFlag=true;
    if(document.body) document.body.classList.add('is-scrolling-perf');
  }
  if(_calScrollSettleTimer) clearTimeout(_calScrollSettleTimer);
  _calScrollSettleTimer=setTimeout(()=>{
    _calScrollingFlag=false;
    if(document.body) document.body.classList.remove('is-scrolling-perf');
    if(headerDeviceAudioEl&&!headerDeviceAudioEl.paused){
      startHeaderVeinWaveLoop();
    }
  },65);
}
if(typeof window!=='undefined'){
  window.addEventListener('scroll',_markCalendarScrolling,{passive:true,capture:true});
  window.addEventListener('touchmove',_markCalendarScrolling,{passive:true,capture:true});
  window.addEventListener('wheel',_markCalendarScrolling,{passive:true,capture:true});
}

const HEADER_BUILTIN_AUDIO_TRACKS=(()=>{
  const list=[];
  const add=(f)=>list.push({src:'mp3/'+f,name:f.replace(/\.(mp3|m4a|ogg|wav)$/i,'').replace(/[_-]+/g,' ')});
  for(let i=1;i<=20;i++) add(`track${i}.mp3`);
  for(let i=1;i<=15;i++) add(`music${i}.mp3`);
  for(let i=1;i<=15;i++) add(`song${i}.mp3`);
  for(let i=1;i<=10;i++) add(`audio${i}.mp3`);
  for(let i=1;i<=20;i++) add(`${i}.mp3`);
  for(let i=1;i<=9;i++) add(`0${i}.mp3`);
  ['bgm.mp3','bg.mp3','background.mp3','playlist.mp3','play.mp3','sound1.mp3','sound2.mp3','sound3.mp3'].forEach(add);
  return list;
})();

let headerUsingBuiltinAudio=false;
let headerBuiltinProbePromise=null;
let headerBuiltinFoundCache=[];
let headerAudioUnlocked=false;

function unlockHeaderAudioOnGesture(){
  const aud=ensureHeaderDeviceAudioElement();
  try{
    if(headerAudioCtx&&headerAudioCtx.state==='suspended'){
      headerAudioCtx.resume().catch(()=>{});
    }
  }catch(_){}
  if(!headerAudioUnlocked&&aud&&!aud.src){
    try{
      // Silent 1-frame WAV data URI to claim user-gesture playback permission synchronously
      aud.src='data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';
      const p=aud.play();
      if(p&&typeof p.then==='function'){
        p.then(()=>{
          aud.pause();
          aud.currentTime=0;
          headerAudioUnlocked=true;
        }).catch(()=>{});
      }
    }catch(_){}
  }
}

function shuffleHeaderTracksArray(list){
  const arr=list.slice();
  for(let i=arr.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));
    const tmp=arr[i];
    arr[i]=arr[j];
    arr[j]=tmp;
  }
  return arr;
}

function normalizeMp3TrackEntry(rawPath,customName=''){
  const clean=String(rawPath||'').trim();
  if(!clean) return null;
  const noQuery=clean.split('?')[0].split('#')[0];
  const fileName=decodeURIComponent(noQuery.split('/').pop()||'');
  if(!fileName||!/\.(mp3|m4a|ogg|wav)$/i.test(fileName)) return null;
  let relPath=clean;
  if(!/^https?:\/\//i.test(relPath)&&!relPath.startsWith('blob:')&&!relPath.startsWith('data:')){
    relPath=relPath.replace(/^\.?\/+/,'');
    if(!relPath.toLowerCase().startsWith('mp3/')){
      relPath='mp3/'+fileName;
    }
  }
  const label=String(customName||'').trim()
    ||fileName.replace(/\.(mp3|m4a|ogg|wav)$/i,'').replace(/[_-]+/g,' ').trim()
    ||'MP3 Track';
  return {src:relPath,name:label};
}

function parseMp3IndexListing(htmlText){
  if(!htmlText||typeof htmlText!=='string') return [];
  const found=[];
  const seen=new Set();
  const pushCandidate=(raw)=>{
    const entry=normalizeMp3TrackEntry(raw);
    if(!entry) return;
    const key=entry.src.toLowerCase();
    if(seen.has(key)) return;
    seen.add(key);
    found.push(entry);
  };

  // Match HTML links (href="...", href='...')
  const hrefRegex=/href=["']([^"']+\.(?:mp3|m4a|ogg|wav)(?:\?[^"']*)?)["']/gi;
  let m;
  while((m=hrefRegex.exec(htmlText))!==null){
    pushCandidate(m[1]);
  }

  // Match JSON/XML/plain directory listings containing any *.mp3 filename
  const fileRegex=/(?:["'\s>\/]|^)((?:mp3\/)?[^"'<>\s;&?]+\.(?:mp3|m4a|ogg|wav))/gi;
  while((m=fileRegex.exec(htmlText))!==null){
    pushCandidate(m[1]);
  }

  return found;
}

function resolveBaseMp3DirUrl(){
  try{
    if(typeof document!=='undefined'&&document.baseURI){
      return new URL('mp3/',document.baseURI).href;
    }
    if(typeof window!=='undefined'&&window.location&&window.location.href){
      return new URL('mp3/',window.location.href).href;
    }
  }catch(_){}
  return 'mp3/';
}

function detectGitHubRepoInfo(){
  try{
    const meta=document.querySelector('meta[name="github-repo"],meta[name="gh-repo"]');
    const metaVal=(meta&&meta.getAttribute('content')||'').trim();
    if(metaVal&&metaVal.includes('/')){
      const [owner,repo]=metaVal.split('/');
      if(owner&&repo) return {owner,repo,branch:null,subPath:''};
    }
    const savedRepo=(localStorage.getItem('workplan_gh_repo_override')||'').trim();
    if(savedRepo&&savedRepo.includes('/')){
      const [owner,repo]=savedRepo.split('/');
      if(owner&&repo) return {owner,repo,branch:null,subPath:''};
    }
    const href=(window.location&&window.location.href||'');
    const host=(window.location&&window.location.hostname||'').toLowerCase();
    const rawPath=(window.location&&window.location.pathname||'');
    const cleanPath=rawPath.replace(/\/[^\/]*\.html?$/i,'').replace(/^\/+|\/+$/g,'');
    const parts=cleanPath?cleanPath.split('/').filter(Boolean):[];

    // Case 1: Custom query (?repo=owner/repo)
    const params=new URLSearchParams(window.location.search||'');
    const qRepo=params.get('repo')||params.get('gh');
    if(qRepo&&qRepo.includes('/')){
      const [owner,repo]=qRepo.split('/');
      try{ localStorage.setItem('workplan_gh_repo_override',qRepo); }catch(_){}
      return {owner,repo,branch:params.get('branch')||null,subPath:''};
    }

    // Case 2: GitHub Pages (`<owner>.github.io/<repo>/...` or `<owner>.github.io`)
    if(host.endsWith('.github.io')){
      const owner=host.replace(/\.github\.io$/,'');
      const repo=parts.length>0?parts[0]:`${owner}.github.io`;
      const subPath=parts.length>1?parts.slice(1).join('/'):'';
      return {owner,repo,branch:null,subPath};
    }

    // Case 3: raw.githubusercontent.com / github.com / htmlpreview.github.io
    const ghMatch=href.match(/(?:raw\.githubusercontent\.com|github\.com)\/([^\/#?]+)\/([^\/#?]+)(?:\/(?:blob|tree|raw)\/([^\/#?]+)|\/([^\/#?]+))?/i);
    if(ghMatch){
      return {owner:ghMatch[1],repo:ghMatch[2],branch:ghMatch[3]||ghMatch[4]||null,subPath:''};
    }

    // Case 4: Fallback to repository owner when hosted on a custom domain or preview host
    if(host&&host!=='localhost'&&host!=='127.0.0.1'){
      return {owner:'cevfx24-bit',repo:parts[0]||'',branch:null,subPath:''};
    }
  }catch(_){}
  return null;
}

function fetchGitHubRepoMp3List(){
  const info=detectGitHubRepoInfo();
  if(!info||!info.owner) return Promise.resolve([]);
  const baseMp3Href=resolveBaseMp3DirUrl();
  const bust=Date.now();

  const scanRepoMp3=(owner,repo,subPath,explicitBranch)=>{
    if(!owner||!repo) return Promise.resolve([]);
    const mp3FolderPath=subPath?`${subPath}/mp3`:'mp3';
    const branches=explicitBranch?[explicitBranch]:['','main','master','gh-pages'];
    const tryBranch=(idx)=>{
      if(idx>=branches.length) return Promise.resolve([]);
      const br=branches[idx];
      const refParam=br?`ref=${encodeURIComponent(br)}&`:'';
      const apiUrl=`https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/contents/${mp3FolderPath}?${refParam}_cb=${bust}`;
      const ctrl=typeof AbortController!=='undefined'?new AbortController():null;
      const timer=setTimeout(()=>{ if(ctrl) try{ctrl.abort();}catch(_){} },4500);
      return fetch(apiUrl,{
        cache:'no-store',
        headers:{'Accept':'application/vnd.github.v3+json'},
        signal:ctrl?ctrl.signal:undefined
      })
        .then(res=>{
          clearTimeout(timer);
          return res.ok?res.json():null;
        })
        .then(items=>{
          if(!Array.isArray(items)) return tryBranch(idx+1);
          const out=[];
          const seen=new Set();
          items.forEach(f=>{
            if(!f||f.type!=='file'||!f.name) return;
            if(!/\.(mp3|m4a|ogg|wav)$/i.test(f.name)) return;
            const cleanLabel=f.name.replace(/\.(mp3|m4a|ogg|wav)$/i,'').replace(/[_-]+/g,' ').trim()||'MP3 Track';
            const localRelSrc=`mp3/${encodeURIComponent(f.name)}`;
            const absSiteSrc=baseMp3Href+encodeURIComponent(f.name);
            const rawCdnSrc=f.download_url||`https://raw.githubusercontent.com/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/${encodeURIComponent(br||'main')}/${mp3FolderPath}/${encodeURIComponent(f.name)}`;
            const key=f.name.toLowerCase();
            if(!seen.has(key)){
              seen.add(key);
              out.push({
                src:absSiteSrc,
                fallbackSrc:rawCdnSrc,
                localSrc:localRelSrc,
                name:cleanLabel,
                trusted:true
              });
            }
          });
          if(out.length) return out;
          return tryBranch(idx+1);
        })
        .catch(()=>{
          clearTimeout(timer);
          return tryBranch(idx+1);
        });
    };
    return tryBranch(0);
  };

  return scanRepoMp3(info.owner,info.repo,info.subPath,info.branch).then(list=>{
    if(list&&list.length) return list;
    // If hosted on a custom domain where repo name wasn't in URL, auto-discover the owner's public repos containing mp3/
    return fetch(`https://api.github.com/users/${encodeURIComponent(info.owner)}/repos?per_page=30&sort=updated&_cb=${bust}`,{
      cache:'no-store',
      headers:{'Accept':'application/vnd.github.v3+json'}
    })
      .then(res=>res.ok?res.json():[])
      .then(repos=>{
        if(!Array.isArray(repos)||!repos.length) return [];
        const candidates=repos.filter(r=>r&&r.name&&r.name!==info.repo).slice(0,8);
        const tryRepo=(rIdx)=>{
          if(rIdx>=candidates.length) return Promise.resolve([]);
          return scanRepoMp3(info.owner,candidates[rIdx].name,'',null).then(found=>{
            if(found&&found.length){
              try{ localStorage.setItem('workplan_gh_repo_override',`${info.owner}/${candidates[rIdx].name}`); }catch(_){}
              return found;
            }
            return tryRepo(rIdx+1);
          });
        };
        return tryRepo(0);
      })
      .catch(()=>[]);
  });
}

function discoverMp3FolderCandidates(){
  if(window.location&&window.location.protocol==='file:'){
    return Promise.resolve(HEADER_BUILTIN_AUDIO_TRACKS.slice());
  }
  const baseMp3Href=resolveBaseMp3DirUrl();
  const ghCheck=fetchGitHubRepoMp3List();

  const manifestCheck=fetch(baseMp3Href+'playlist.json',{cache:'no-store'})
    .then(res=>res.ok?res.json():null)
    .then(data=>{
      const arr=Array.isArray(data)?data:(Array.isArray(data?.tracks)?data.tracks:[]);
      const out=[];
      const seen=new Set();
      arr.forEach(item=>{
        const entry=typeof item==='string'
          ?normalizeMp3TrackEntry(item)
          :normalizeMp3TrackEntry(item?.src||item?.file||item?.url,item?.name||item?.title);
        if(entry&&!seen.has(entry.src.toLowerCase())){
          seen.add(entry.src.toLowerCase());
          out.push(entry);
        }
      });
      return out;
    })
    .catch(()=>[]);

  const dirCheck=fetch(baseMp3Href,{cache:'no-store'})
    .then(res=>res.ok?res.text():'')
    .then(txt=>parseMp3IndexListing(txt))
    .catch(()=>[]);

  return ghCheck.then(ghList=>{
    if(ghList&&ghList.length) return ghList;
    return Promise.all([dirCheck,manifestCheck]).then(([dirList,manifestList])=>{
      const merged=[];
      const seen=new Set();
      [...dirList,...manifestList].forEach(item=>{
        const key=item.src.toLowerCase();
        if(!seen.has(key)){
          seen.add(key);
          merged.push(item);
        }
      });
      if(merged.length) return merged;
      return HEADER_BUILTIN_AUDIO_TRACKS.slice();
    });
  });
}

function probeSingleMp3Candidate(t,timeoutMs=2400){
  return new Promise(resolve=>{
    if(!t||!t.src){ resolve(null); return; }
    const trackObj={
      url:t.src,
      fallbackUrl:t.fallbackSrc||'',
      localUrl:t.localSrc||'',
      name:t.name||decodeURIComponent(t.src.split('/').pop()||'MP3 Track').replace(/\.(mp3|m4a|ogg|wav)$/i,''),
      builtin:true
    };
    if(t.trusted){
      resolve(trackObj);
      return;
    }

    if(window.location&&/^https?:$/i.test(window.location.protocol)){
      const ctrl=typeof AbortController!=='undefined'?new AbortController():null;
      const timer=setTimeout(()=>{ if(ctrl) try{ctrl.abort();}catch(_){} },timeoutMs);
      fetch(t.src,{method:'HEAD',cache:'no-store',signal:ctrl?ctrl.signal:undefined})
        .then(res=>{
          clearTimeout(timer);
          if(res&&res.ok){
            const ct=(res.headers.get('content-type')||'').toLowerCase();
            if(ct.includes('text/html')){
              resolve(null);
            }else{
              resolve(trackObj);
            }
          }else if(res&&(res.status===405||res.status===403)){
            const ctrl2=typeof AbortController!=='undefined'?new AbortController():null;
            const timer2=setTimeout(()=>{ if(ctrl2) try{ctrl2.abort();}catch(_){} },timeoutMs);
            fetch(t.src,{method:'GET',headers:{'Range':'bytes=0-63'},cache:'no-store',signal:ctrl2?ctrl2.signal:undefined})
              .then(r2=>{
                clearTimeout(timer2);
                const ct2=(r2&&r2.headers.get('content-type')||'').toLowerCase();
                resolve(r2&&r2.ok&&!ct2.includes('text/html')?trackObj:null);
              })
              .catch(()=>{ clearTimeout(timer2); resolve(null); });
          }else{
            resolve(null);
          }
        })
        .catch(()=>{
          clearTimeout(timer);
          resolve(null);
        });
      return;
    }

    const probe=new Audio();
    probe.preload='metadata';
    let done=false;
    const finish=(ok)=>{
      if(done) return;
      done=true;
      try{ probe.removeAttribute('src'); probe.load(); }catch(_){}
      resolve(ok?trackObj:null);
    };
    probe.addEventListener('loadedmetadata',()=>finish(true),{once:true});
    probe.addEventListener('canplay',()=>finish(true),{once:true});
    probe.addEventListener('error',()=>finish(false),{once:true});
    setTimeout(()=>finish(false),timeoutMs);
    probe.src=t.src;
  });
}

function probeBuiltinMp3Folder(onFirstFound=null){
  if(headerBuiltinFoundCache.length&&!headerBuiltinTracks.length){
    headerBuiltinTracks=headerBuiltinFoundCache.slice();
    rebuildUnifiedHeaderPlaylist();
    if(typeof autoStartHeaderMusicOnOpen==='function'){
      autoStartHeaderMusicOnOpen();
    }
  }
  if(headerBuiltinProbePromise) return headerBuiltinProbePromise;

  let firstTriggered=false;
  headerBuiltinProbePromise=discoverMp3FolderCandidates().then(candidates=>{
    if(!candidates.length){
      headerBuiltinProbePromise=null;
      return false;
    }
    const valid=[];
    return Promise.all(candidates.map(t=>probeSingleMp3Candidate(t,2200).then(item=>{
      if(item){
        valid.push(item);
        headerBuiltinFoundCache=valid.slice();
        headerBuiltinTracks=valid.slice();
        rebuildUnifiedHeaderPlaylist();
        if(!firstTriggered){
          firstTriggered=true;
          if(typeof onFirstFound==='function'){
            try{ onFirstFound(item); }catch(_){}
          }
          if(typeof autoStartHeaderMusicOnOpen==='function'){
            autoStartHeaderMusicOnOpen();
          }
        }
      }
    }))).then(()=>{
      headerBuiltinProbePromise=null;
      if(valid.length){
        const prevUrls=new Set(headerBuiltinTracks.map(t=>(t.url||'').toLowerCase()));
        const newlyAdded=valid.filter(t=>!prevUrls.has((t.url||'').toLowerCase()));
        headerBuiltinFoundCache=valid.slice();
        headerBuiltinTracks=valid.slice();
        rebuildUnifiedHeaderPlaylist();
        try{
          localStorage.setItem('workplan_gh_mp3_cache_v1',JSON.stringify(headerBuiltinTracks));
        }catch(_){}
        if(newlyAdded.length&&typeof showResetToast==='function'){
          showResetToast(`Added ${newlyAdded.length} new GitHub MP3${newlyAdded.length>1?'s':''}`);
        }
        if(typeof autoStartHeaderMusicOnOpen==='function'){
          autoStartHeaderMusicOnOpen();
        }
        return true;
      }
      return false;
    }).catch(()=>{
      headerBuiltinProbePromise=null;
      return valid.length>0;
    });
  }).catch(()=>{
    headerBuiltinProbePromise=null;
    return false;
  });

  return headerBuiltinProbePromise;
}
let headerMiniPlayerHideTimer=0;
let headerHoverLeaveTimer=0;
let headerIsHovered=false;

function updateHeaderMp3MarqueeTitle(){
  const btn=document.getElementById('headerMpLoadBtn');
  const box=document.getElementById('headerMpMarquee');
  const el=document.getElementById('headerMpMarqueeText');
  const subBox=document.getElementById('mobileHeaderSubMarquee');
  const subEl=document.getElementById('mobileHeaderSubMarqueeText');
  const itemA=document.getElementById('mobileHeaderSubMarqueeItemA');
  const itemB=document.getElementById('mobileHeaderSubMarqueeItemB');
  const isPlaying=Boolean(headerDeviceAudioEl&&!headerDeviceAudioEl.paused&&!headerDeviceAudioEl.muted&&headerDeviceAudioEl.src&&!headerDeviceAudioEl.src.startsWith('data:'));
  const activeTrack=(headerDeviceTrackIdx>=0&&headerDevicePlaylist[headerDeviceTrackIdx])
    ?headerDevicePlaylist[headerDeviceTrackIdx]
    :(headerDevicePlaylist[0]||null);
  const title=activeTrack?activeTrack.name:'.MP3';
  if(btn&&activeTrack){
    btn.title=`${title} (${headerDevicePlaylist.length} tracks) — click to add .mp3 files`;
  }

  if(box&&el){
    box.classList.remove('is-scrolling');
    el.textContent='MP3';
  }

  if(subBox&&subEl){
    if(isPlaying&&activeTrack){
      subBox.classList.add('is-active');
      subBox.setAttribute('aria-hidden','false');
      const loopChunk=`${title}   •   `;
      if(itemA&&itemB){
        itemA.textContent=loopChunk;
        itemB.textContent=loopChunk;
      }else{
        subEl.textContent=loopChunk+loopChunk;
      }
      subBox.classList.add('is-scrolling');
      const durSec=Math.max(7,Math.min(18,Math.round(title.length*0.36)));
      subEl.style.animationDuration=durSec+'s';
    }else{
      subBox.classList.remove('is-active');
      subBox.setAttribute('aria-hidden','true');
      subBox.classList.remove('is-scrolling');
      subEl.style.animationDuration='';
      if(itemA) itemA.textContent='';
      if(itemB) itemB.textContent='';
    }
  }
}

function showHeaderMiniPlayer(durationMs=4500){
  const dock=document.getElementById('headerMiniPlayerDock');
  if(!dock) return;
  dock.classList.add('is-visible');
  dock.setAttribute('aria-hidden','false');
  updateHeaderMp3MarqueeTitle();
  if(!headerIsHovered){
    resetHeaderMiniPlayerAutoHide(durationMs);
  }
}

function hideHeaderMiniPlayer(){
  if(headerIsHovered) return;
  const dock=document.getElementById('headerMiniPlayerDock');
  clearTimeout(headerMiniPlayerHideTimer);
  if(!dock) return;
  dock.classList.remove('is-visible');
  dock.classList.remove('is-hover-open');
  dock.setAttribute('aria-hidden','true');
}

function resetHeaderMiniPlayerAutoHide(durationMs=4500){
  clearTimeout(headerMiniPlayerHideTimer);
  if(headerIsHovered) return;
  headerMiniPlayerHideTimer=setTimeout(()=>{
    hideHeaderMiniPlayer();
  },durationMs);
}

function pauseHeaderMiniPlayerAutoHide(){
  headerIsHovered=true;
  clearTimeout(headerMiniPlayerHideTimer);
  clearTimeout(headerHoverLeaveTimer);
}

function resumeHeaderMiniPlayerAutoHide(){
  headerIsHovered=false;
  resetHeaderMiniPlayerAutoHide(1800);
}

function handleHeaderSpaceHoverEnter(e){
  if(e&&e.pointerType==='touch') return;
  headerIsHovered=true;
  clearTimeout(headerHoverLeaveTimer);
  clearTimeout(headerMiniPlayerHideTimer);
  if(!headerDevicePlaylist.length){
    probeBuiltinMp3Folder();
  }
  const dock=document.getElementById('headerMiniPlayerDock');
  if(dock){
    dock.classList.add('is-hover-open');
    dock.setAttribute('aria-hidden','false');
    updateHeaderMp3MarqueeTitle();
  }
}

function handleHeaderSpaceHoverMove(e){
  if(e&&e.pointerType==='touch') return;
  headerIsHovered=true;
  clearTimeout(headerHoverLeaveTimer);
  clearTimeout(headerMiniPlayerHideTimer);
  const dock=document.getElementById('headerMiniPlayerDock');
  if(dock&&!dock.classList.contains('is-hover-open')){
    dock.classList.add('is-hover-open');
    dock.setAttribute('aria-hidden','false');
    updateHeaderMp3MarqueeTitle();
  }
}

function handleHeaderSpaceHoverLeave(e){
  if(e&&e.pointerType==='touch') return;
  headerIsHovered=false;
  clearTimeout(headerHoverLeaveTimer);
  headerHoverLeaveTimer=setTimeout(()=>{
    const dock=document.getElementById('headerMiniPlayerDock');
    if(dock&&!headerIsHovered){
      dock.classList.remove('is-hover-open');
      if(!dock.classList.contains('is-visible')){
        dock.setAttribute('aria-hidden','true');
      }
      resetHeaderMiniPlayerAutoHide(2200);
    }
  },220);
}

function handleHeaderSpaceTap(e){
  if(e&&e.target&&e.target.closest('button,input,select,textarea,a,[contenteditable="true"],#headerMiniPlayerDock')) return;
  if(!headerDevicePlaylist.length){
    probeBuiltinMp3Folder();
  }
  const dock=document.getElementById('headerMiniPlayerDock');
  if(!dock) return;
  if(dock.classList.contains('is-visible')){
    resetHeaderMiniPlayerAutoHide(4500);
  }else{
    showHeaderMiniPlayer(4500);
  }
}

function syncHeaderMusicButtonUI(){
  const zone=document.getElementById('headerMusicGestureZone');
  const hdr=document.getElementById('appHeader');
  const dock=document.getElementById('headerMiniPlayerDock');
  const playIco=document.getElementById('headerMpPlayIcon');
  const pauseIco=document.getElementById('headerMpPauseIcon');
  const playBtn=document.getElementById('headerMpPlayBtn');
  const isPlaying=Boolean(headerDeviceAudioEl&&!headerDeviceAudioEl.paused&&headerDeviceAudioEl.src&&!headerDeviceAudioEl.src.startsWith('data:'));
  const activeTrack=(headerDeviceTrackIdx>=0&&headerDevicePlaylist[headerDeviceTrackIdx])
    ?headerDevicePlaylist[headerDeviceTrackIdx]
    :null;
  if(zone){
    zone.classList.toggle('is-playing',isPlaying);
    zone.title=activeTrack
      ?(isPlaying?`Playing: ${activeTrack.name}`:`Paused: ${activeTrack.name}`)
      :'Hover or tap header space for music controls';
  }
  if(hdr){
    hdr.classList.toggle('is-music-playing',isPlaying);
  }
  if(dock){
    dock.classList.toggle('is-playing',isPlaying);
  }
  updateHeaderMp3MarqueeTitle();
  if(playIco) playIco.style.display=isPlaying?'none':'block';
  if(pauseIco) pauseIco.style.display=isPlaying?'block':'none';
  if(playBtn){
    playBtn.title=isPlaying?'Pause':'Play';
    playBtn.setAttribute('aria-label',isPlaying?'Pause':'Play');
  }
  if(isPlaying){
    startHeaderVeinWaveLoop();
  }else{
    drawHeaderVeinWaveFrame();
  }
}

function ensureHeaderDeviceAudioElement(){
  if(headerDeviceAudioEl) return headerDeviceAudioEl;
  const aud=document.createElement('audio');
  aud.id='headerDeviceAudioPlayer';
  aud.preload='auto';
  aud.autoplay=true;
  aud.setAttribute('playsinline','');
  aud.setAttribute('webkit-playsinline','');
  aud.loop=false;
  aud.hidden=true;
  aud.setAttribute('aria-hidden','true');
  aud.style.display='none';
  aud.addEventListener('play',()=>{
    if(aud.src&&aud.src.startsWith('data:')) return;
    ensureHeaderAudioVisualizer();
    if(headerAudioCtx&&headerAudioCtx.state==='suspended'){
      headerAudioCtx.resume().catch(()=>{});
    }
    syncHeaderMusicButtonUI();
  });
  aud.addEventListener('pause',()=>{
    if(aud.src&&aud.src.startsWith('data:')) return;
    syncHeaderMusicButtonUI();
  });
  aud.addEventListener('ended',()=>{
    if(aud.src&&aud.src.startsWith('data:')) return;
    if(headerDevicePlaylist.length>1){
      nextHeaderDeviceTrack(true);
    }else if(headerDevicePlaylist.length===1){
      aud.currentTime=0;
      aud.play().catch(syncHeaderMusicButtonUI);
    }else{
      syncHeaderMusicButtonUI();
    }
  });
  document.body.appendChild(aud);
  headerDeviceAudioEl=aud;
  return aud;
}

const HEADER_MP3_IDB_NAME='workplan_header_mp3_vault_v1';
const HEADER_MP3_IDB_STORE='mp3_tracks';

let headerBuiltinTracks=[];
let headerImportedTracks=[];

function rebuildUnifiedHeaderPlaylist(preferTrackUrl=''){
  const merged=[];
  const seenKeys=new Set();
  const pushUnique=(item)=>{
    if(!item||!item.url) return;
    const key=(item.name||'').toLowerCase().trim()||item.url.toLowerCase();
    if(seenKeys.has(key)) return;
    seenKeys.add(key);
    merged.push(item);
  };

  // Always keep GitHub `mp3/` folder songs AND phone-imported songs together!
  headerBuiltinTracks.forEach(pushUnique);
  headerImportedTracks.forEach(pushUnique);

  headerUsingBuiltinAudio=headerBuiltinTracks.length>0&&headerImportedTracks.length===0;
  const activeUrl=preferTrackUrl||headerDeviceAudioUrl;
  headerDevicePlaylist=shuffleHeaderTracksArray(merged);

  if(activeUrl){
    const foundIdx=headerDevicePlaylist.findIndex(t=>t.url===activeUrl);
    if(foundIdx>=0){
      headerDeviceTrackIdx=foundIdx;
    }else if(headerDevicePlaylist.length){
      headerDeviceTrackIdx=0;
    }else{
      headerDeviceTrackIdx=-1;
    }
  }else if(headerDevicePlaylist.length&&headerDeviceTrackIdx<0){
    headerDeviceTrackIdx=0;
  }
  updateHeaderMp3SlotBadge();
}

function openHeaderMp3Idb(){
  return new Promise((resolve,reject)=>{
    if(typeof indexedDB==='undefined'){ reject(new Error('No IndexedDB')); return; }
    const req=indexedDB.open(HEADER_MP3_IDB_NAME,1);
    req.onupgradeneeded=()=>{
      const db=req.result;
      if(!db.objectStoreNames.contains(HEADER_MP3_IDB_STORE)){
        db.createObjectStore(HEADER_MP3_IDB_STORE,{keyPath:'id',autoIncrement:true});
      }
    };
    req.onsuccess=()=>resolve(req.result);
    req.onerror=()=>reject(req.error||new Error('IDB open failed'));
  });
}

function saveHeaderMp3FilesToIdb(files){
  if(!files||!files.length) return Promise.resolve();
  return openHeaderMp3Idb().then(db=>new Promise((resolve,reject)=>{
    const tx=db.transaction(HEADER_MP3_IDB_STORE,'readwrite');
    const store=tx.objectStore(HEADER_MP3_IDB_STORE);
    // Append new phone files instead of wiping previous imports so adding 1-by-1 works!
    const existingReq=store.getAll();
    existingReq.onsuccess=()=>{
      const existingRows=Array.isArray(existingReq.result)?existingReq.result:[];
      const existingNames=new Set(existingRows.map(r=>String(r?.name||'').toLowerCase().trim()));
      files.forEach(f=>{
        const fName=String(f.name||'Track.mp3').trim();
        if(!existingNames.has(fName.toLowerCase())){
          existingNames.add(fName.toLowerCase());
          store.add({name:fName,type:f.type||'audio/mpeg',blob:f});
        }
      });
    };
    tx.oncomplete=()=>{ db.close(); resolve(); };
    tx.onerror=()=>{ db.close(); reject(tx.error); };
  })).catch(()=>{});
}

function restoreHeaderMp3PlaylistFromIdb(){
  return openHeaderMp3Idb().then(db=>new Promise(resolve=>{
    const tx=db.transaction(HEADER_MP3_IDB_STORE,'readonly');
    const store=tx.objectStore(HEADER_MP3_IDB_STORE);
    const req=store.getAll();
    req.onsuccess=()=>{
      db.close();
      const rows=Array.isArray(req.result)?req.result:[];
      if(!rows.length){ resolve(false); return; }
      headerImportedTracks.forEach(item=>{
        if(item&&item.url&&item.url.startsWith('blob:')){
          try{ URL.revokeObjectURL(item.url); }catch(_){}
        }
      });
      const mapped=rows
        .filter(r=>r&&r.blob)
        .map((r,i)=>({
          url:URL.createObjectURL(r.blob),
          name:String(r.name||`MP3 Track ${i+1}`).replace(/\.(mp3|m4a|ogg|wav)$/i,''),
          builtin:false
        }));
      if(!mapped.length){ resolve(false); return; }
      headerImportedTracks=mapped;
      rebuildUnifiedHeaderPlaylist();
      resolve(true);
    };
    req.onerror=()=>{ db.close(); resolve(false); };
  })).catch(()=>false);
}

function updateHeaderMp3SlotBadge(){
  const btn=document.getElementById('headerMpLoadBtn');
  const count=headerDevicePlaylist.length;
  if(btn){
    btn.classList.toggle('has-tracks',count>0);
    if(count===0){
      btn.title='Select .mp3 files to add into playlist';
    }
  }
  updateHeaderMp3MarqueeTitle();
}

function openHeaderDeviceAudioPicker(){
  const inp=document.getElementById('headerDeviceAudioInput');
  if(!inp) return;
  inp.value='';
  inp.click();
}

function forceRefreshMp3FolderProbe(onFirstFound=null){
  headerBuiltinProbePromise=null;
  headerBuiltinFoundCache=[];
  headerBuiltinTracks=[];
  rebuildUnifiedHeaderPlaylist();
  return probeBuiltinMp3Folder(onFirstFound).then(ok=>{
    updateHeaderMp3SlotBadge();
    return ok;
  });
}

function playHeaderDeviceTrackAt(idx,announce=false){
  unlockHeaderAudioOnGesture();
  if(!headerDevicePlaylist.length){
    let started=false;
    forceRefreshMp3FolderProbe(()=>{
      if(!started&&headerDevicePlaylist.length){
        started=true;
        updateHeaderMp3SlotBadge();
        playHeaderDeviceTrackAt(Math.floor(Math.random()*headerDevicePlaylist.length),announce);
      }
    }).then(ok=>{
      if(!started){
        if(ok&&headerDevicePlaylist.length){
          updateHeaderMp3SlotBadge();
          playHeaderDeviceTrackAt(Math.floor(Math.random()*headerDevicePlaylist.length),announce);
        }else{
          restoreHeaderMp3PlaylistFromIdb().then(restored=>{
            if(restored&&headerDevicePlaylist.length){
              playHeaderDeviceTrackAt(Math.floor(Math.random()*headerDevicePlaylist.length),announce);
            }else{
              if(typeof showResetToast==='function'){
                showResetToast('No .mp3 files found in mp3/ folder yet. Tap .MP3 to add audio.');
              }
            }
          });
        }
      }
    });
    return;
  }
  updateHeaderMp3SlotBadge();
  const len=headerDevicePlaylist.length;
  const safeIdx=((idx%len)+len)%len;
  headerDeviceTrackIdx=safeIdx;
  const track=headerDevicePlaylist[safeIdx];
  const aud=ensureHeaderDeviceAudioElement();
  headerDeviceAudioUrl=track.url;
  headerDeviceAudioName=track.name;
  aud.muted=false;
  headerMutedWarmupActive=false;
  aud.src=track.url;
  aud.load();
  aud.play().then(()=>{
    headerAudioUnlocked=true;
    syncHeaderMusicButtonUI();
  }).catch((err)=>{
    if(track.fallbackUrl&&aud.src!==track.fallbackUrl){
      track.url=track.fallbackUrl;
      headerDeviceAudioUrl=track.fallbackUrl;
      aud.src=track.fallbackUrl;
      aud.load();
      aud.play().then(()=>{
        headerAudioUnlocked=true;
        syncHeaderMusicButtonUI();
      }).catch(()=>{
        syncHeaderMusicButtonUI();
      });
      return;
    }
    if(err&&err.name==='NotAllowedError'){
      bindHeaderFirstGestureAutoPlay();
      syncHeaderMusicButtonUI();
      return;
    }
    if(track.builtin&&headerDevicePlaylist.length>1){
      headerBuiltinTracks=headerBuiltinTracks.filter(t=>t.url!==track.url);
      rebuildUnifiedHeaderPlaylist();
      if(headerDevicePlaylist.length){
        playHeaderDeviceTrackAt(Math.floor(Math.random()*headerDevicePlaylist.length),announce);
        return;
      }
    }
    syncHeaderMusicButtonUI();
  });
}

function prevHeaderDeviceTrack(){
  unlockHeaderAudioOnGesture();
  if(!headerDevicePlaylist.length){
    playHeaderDeviceTrackAt(0,true);
    return;
  }
  playHeaderDeviceTrackAt(headerDeviceTrackIdx-1,true);
}

function nextHeaderDeviceTrack(silent=false){
  unlockHeaderAudioOnGesture();
  if(!headerDevicePlaylist.length){
    playHeaderDeviceTrackAt(0,!silent);
    return;
  }
  playHeaderDeviceTrackAt(headerDeviceTrackIdx+1,!silent);
}

function handleHeaderDeviceAudioChange(e){
  const files=Array.from(e?.target?.files||[]).filter(f=>{
    const name=(f.name||'').toLowerCase();
    return name.endsWith('.mp3')||!f.type||f.type.startsWith('audio/');
  });
  if(!files.length){
    if(typeof showResetToast==='function') showResetToast('Please select a valid .mp3 audio file.');
    return;
  }

  // Merge newly selected phone files with existing imported songs AND keep GitHub `mp3/` folder songs intact!
  const existingNames=new Set(headerImportedTracks.map(t=>(t.name||'').toLowerCase().trim()));
  let firstNewUrl='';
  files.forEach((file,i)=>{
    const cleanName=(file.name||`MP3 Track ${i+1}`).replace(/\.(mp3|m4a|ogg|wav)$/i,'').trim();
    if(!existingNames.has(cleanName.toLowerCase())){
      existingNames.add(cleanName.toLowerCase());
      const blobUrl=URL.createObjectURL(file);
      if(!firstNewUrl) firstNewUrl=blobUrl;
      headerImportedTracks.push({
        url:blobUrl,
        name:cleanName,
        builtin:false
      });
    }else{
      const existing=headerImportedTracks.find(t=>(t.name||'').toLowerCase().trim()===cleanName.toLowerCase());
      if(existing&&!firstNewUrl) firstNewUrl=existing.url;
    }
  });

  saveHeaderMp3FilesToIdb(files);
  rebuildUnifiedHeaderPlaylist(firstNewUrl);
  showHeaderMiniPlayer(4500);
  const startIdx=firstNewUrl
    ?Math.max(0,headerDevicePlaylist.findIndex(t=>t.url===firstNewUrl))
    :0;
  playHeaderDeviceTrackAt(startIdx,true);
}

function toggleHeaderDeviceMusic(){
  unlockHeaderAudioOnGesture();
  const aud=ensureHeaderDeviceAudioElement();
  if(headerDevicePlaylist.length){
    if(!aud.src||aud.src.startsWith('data:')){
      const startIdx=headerDeviceTrackIdx>=0?headerDeviceTrackIdx:Math.floor(Math.random()*headerDevicePlaylist.length);
      playHeaderDeviceTrackAt(startIdx,true);
      return;
    }
    if(aud.paused||aud.muted){
      aud.muted=false;
      headerMutedWarmupActive=false;
      aud.play().then(()=>{
        headerAudioUnlocked=true;
        syncHeaderMusicButtonUI();
      }).catch(()=>playHeaderDeviceTrackAt(headerDeviceTrackIdx>=0?headerDeviceTrackIdx:0,true));
    }else{
      aud.pause();
      syncHeaderMusicButtonUI();
    }
    return;
  }
  playHeaderDeviceTrackAt(0,true);
}

let headerPendingGestureAutoPlay=false;
let headerMutedWarmupActive=false;
let headerUserGestureSeen=false;

function startHeaderTrackDirect(track,aud){
  if(!track||!aud) return Promise.resolve(false);
  headerDeviceAudioUrl=track.url;
  headerDeviceAudioName=track.name;
  updateHeaderMp3SlotBadge();
  const sameSrc=(aud.src===track.url)||(aud.currentSrc===track.url);
  if(!sameSrc||!aud.src||aud.src.startsWith('data:')){
    aud.src=track.url;
  }
  aud.muted=false;
  headerMutedWarmupActive=false;
  syncHeaderMusicButtonUI();
  const p=aud.play();
  if(p&&typeof p.then==='function'){
    return p.then(()=>{
      headerAudioUnlocked=true;
      headerMutedWarmupActive=false;
      syncHeaderMusicButtonUI();
      return true;
    }).catch(()=>false);
  }
  return Promise.resolve(!aud.paused);
}

function resumeHeaderAudioWithSound(){
  const aud=ensureHeaderDeviceAudioElement();
  if(!aud) return;
  try{
    if(typeof unlockHeaderAudioOnGesture==='function') unlockHeaderAudioOnGesture();
    if(headerAudioCtx&&headerAudioCtx.state==='suspended'){
      headerAudioCtx.resume().catch(()=>{});
    }
  }catch(_){}

  if(!headerDevicePlaylist.length) return;
  const len=headerDevicePlaylist.length;
  const idx=(headerDeviceTrackIdx>=0&&headerDeviceTrackIdx<len)
    ?headerDeviceTrackIdx
    :Math.floor(Math.random()*len);
  headerDeviceTrackIdx=idx;
  const track=headerDevicePlaylist[idx];
  if(!track) return;

  if(aud.src&&!aud.src.startsWith('data:')&&!aud.paused&&aud.muted){
    aud.muted=false;
    headerMutedWarmupActive=false;
    const p=aud.play();
    if(p&&typeof p.then==='function'){
      p.then(()=>{
        headerAudioUnlocked=true;
        syncHeaderMusicButtonUI();
      }).catch(()=>{
        playHeaderDeviceTrackAt(idx,false);
      });
    }else{
      headerAudioUnlocked=true;
      syncHeaderMusicButtonUI();
    }
    return;
  }

  if(aud.src&&!aud.src.startsWith('data:')&&aud.paused&&aud.currentTime>0){
    aud.muted=false;
    headerMutedWarmupActive=false;
    const p=aud.play();
    if(p&&typeof p.then==='function'){
      p.then(()=>{
        headerAudioUnlocked=true;
        syncHeaderMusicButtonUI();
      }).catch(()=>{
        playHeaderDeviceTrackAt(idx,false);
      });
    }else{
      headerAudioUnlocked=true;
      syncHeaderMusicButtonUI();
    }
    return;
  }

  startHeaderTrackDirect(track,aud).then(ok=>{
    if(!ok){
      playHeaderDeviceTrackAt(idx,false);
    }
  });
}

function bindHeaderFirstGestureAutoPlay(){
  if(headerPendingGestureAutoPlay||typeof window==='undefined') return;
  headerPendingGestureAutoPlay=true;
  const events=['pointerdown','touchstart','touchend','click','keydown','scroll'];
  const resumeOnce=()=>{
    headerUserGestureSeen=true;
    headerPendingGestureAutoPlay=false;
    ensureHeaderAudioVisualizer();
    events.forEach(ev=>{
      window.removeEventListener(ev,resumeOnce,true);
    });
    if(headerDevicePlaylist.length){
      resumeHeaderAudioWithSound();
    }else{
      probeBuiltinMp3Folder(()=>{
        updateHeaderMp3SlotBadge();
        if(headerDevicePlaylist.length){
          resumeHeaderAudioWithSound();
        }
      }).then(()=>{
        updateHeaderMp3SlotBadge();
        if(headerDevicePlaylist.length){
          resumeHeaderAudioWithSound();
        }
      });
    }
  };
  events.forEach(ev=>{
    window.addEventListener(ev,resumeOnce,{capture:true,passive:true});
  });
}

function autoStartHeaderMusicOnOpen(){
  if(!headerDevicePlaylist.length) return;
  const aud=ensureHeaderDeviceAudioElement();
  if(!aud) return;
  if(!aud.paused&&!aud.muted&&aud.src&&!aud.src.startsWith('data:')){
    syncHeaderMusicButtonUI();
    return;
  }

  const len=headerDevicePlaylist.length;
  const safeIdx=(headerDeviceTrackIdx>=0&&headerDeviceTrackIdx<len)
    ?headerDeviceTrackIdx
    :Math.floor(Math.random()*len);
  headerDeviceTrackIdx=safeIdx;
  const track=headerDevicePlaylist[safeIdx];
  if(!track) return;

  if(headerUserGestureSeen||headerAudioUnlocked){
    startHeaderTrackDirect(track,aud).then(ok=>{
      if(!ok){
        playHeaderDeviceTrackAt(safeIdx,false);
      }
    });
    return;
  }

  headerDeviceAudioUrl=track.url;
  headerDeviceAudioName=track.name;
  updateHeaderMp3SlotBadge();
  if(aud.src!==track.url){
    aud.src=track.url;
  }
  aud.muted=false;
  headerMutedWarmupActive=false;

  const p=aud.play();
  if(p&&typeof p.then==='function'){
    p.then(()=>{
      headerAudioUnlocked=true;
      headerMutedWarmupActive=false;
      syncHeaderMusicButtonUI();
    }).catch(()=>{
      if(track.fallbackUrl&&aud.src!==track.fallbackUrl){
        track.url=track.fallbackUrl;
        headerDeviceAudioUrl=track.fallbackUrl;
        aud.src=track.fallbackUrl;
        aud.play().then(()=>{
          headerAudioUnlocked=true;
          headerMutedWarmupActive=false;
          syncHeaderMusicButtonUI();
        }).catch(()=>{
          bindHeaderFirstGestureAutoPlay();
          try{
            aud.muted=true;
            headerMutedWarmupActive=true;
            const mp=aud.play();
            if(mp&&typeof mp.catch==='function'){
              mp.catch(()=>{ headerMutedWarmupActive=false; });
            }
          }catch(_){
            headerMutedWarmupActive=false;
          }
          syncHeaderMusicButtonUI();
        });
        return;
      }
      bindHeaderFirstGestureAutoPlay();
      try{
        aud.muted=true;
        headerMutedWarmupActive=true;
        const mp=aud.play();
        if(mp&&typeof mp.catch==='function'){
          mp.catch(()=>{ headerMutedWarmupActive=false; });
        }
      }catch(_){
        headerMutedWarmupActive=false;
      }
      syncHeaderMusicButtonUI();
    });
  }
}

if(typeof document!=='undefined'){
  const bootHeaderMp3Engine=()=>{
    drawHeaderVeinWaveFrame();
    bindHeaderFirstGestureAutoPlay();
    try{
      const cachedRaw=localStorage.getItem('workplan_gh_mp3_cache_v1');
      if(cachedRaw){
        const parsed=JSON.parse(cachedRaw);
        if(Array.isArray(parsed)&&parsed.length){
          headerBuiltinTracks=parsed.slice();
          rebuildUnifiedHeaderPlaylist();
          autoStartHeaderMusicOnOpen();
        }
      }
    }catch(_){}
    restoreHeaderMp3PlaylistFromIdb().then(restored=>{
      if(restored&&headerDevicePlaylist.length){
        updateHeaderMp3SlotBadge();
        autoStartHeaderMusicOnOpen();
      }
      probeBuiltinMp3Folder(()=>{
        try{
          if(headerBuiltinTracks.length){
            localStorage.setItem('workplan_gh_mp3_cache_v1',JSON.stringify(headerBuiltinTracks));
          }
        }catch(_){}
        updateHeaderMp3SlotBadge();
        autoStartHeaderMusicOnOpen();
      }).then(()=>{
        try{
          if(headerBuiltinTracks.length){
            localStorage.setItem('workplan_gh_mp3_cache_v1',JSON.stringify(headerBuiltinTracks));
          }
        }catch(_){}
        updateHeaderMp3SlotBadge();
        if(headerDevicePlaylist.length){
          autoStartHeaderMusicOnOpen();
        }
      });
    });
  };
  if(document.readyState==='loading'){
    document.addEventListener('DOMContentLoaded',bootHeaderMp3Engine);
  }else{
    bootHeaderMp3Engine();
  }
  window.addEventListener('load',()=>{
    if(headerDevicePlaylist.length){
      autoStartHeaderMusicOnOpen();
    }else{
      probeBuiltinMp3Folder(()=>{
        updateHeaderMp3SlotBadge();
        autoStartHeaderMusicOnOpen();
      });
    }
  },{passive:true});
  window.addEventListener('pageshow',()=>{
    if(headerDevicePlaylist.length){
      autoStartHeaderMusicOnOpen();
    }
  },{passive:true});
  document.addEventListener('visibilitychange',()=>{
    if(document.visibilityState==='visible'&&headerDevicePlaylist.length&&(headerAudioUnlocked||headerUserGestureSeen)){
      const aud=ensureHeaderDeviceAudioElement();
      if(aud&&aud.paused&&aud.src&&!aud.src.startsWith('data:')){
        aud.muted=false;
        aud.play().catch(()=>{});
      }
    }
  });
  window.addEventListener('resize',()=>{
    updateHeaderMp3MarqueeTitle();
    if(!(headerDeviceAudioEl&&!headerDeviceAudioEl.paused)){
      drawHeaderVeinWaveFrame();
    }
  },{passive:true});
}
