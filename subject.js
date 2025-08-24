// Subject page logic
const qs = new URLSearchParams(location.search);
const SUBJECT = qs.get('name') || 'Subject';
document.getElementById('subjectTitle').textContent = SUBJECT;

// Tabs
document.querySelectorAll('.tab-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    document.querySelectorAll('.tab').forEach(s => s.classList.remove('active'));
    document.getElementById(btn.dataset.tab).classList.add('active');
  });
});

// Utility
const $ = sel => document.querySelector(sel);
const listEls = {
  notes: $('#notesList'),
  files: $('#filesList'),
  ideas: $('#ideasList'),
  quizzes: $('#quizzesList'),
};
const emptyEls = {
  notes: $('#notesEmpty'),
  files: $('#filesEmpty'),
  ideas: $('#ideasEmpty'),
  quizzes: $('#quizzesEmpty'),
};

function uid(){ return Date.now().toString() + Math.floor(Math.random()*1000); }
function setEmpty(tab){ emptyEls[tab].style.display = (listEls[tab].children.length? 'none':'block'); }

// Renderers
async function renderAll(){
  await renderNotes();
  await renderFiles();
  await renderIdeas();
  await renderQuizzes();
  // Quota info (best-effort)
  if (navigator.storage && navigator.storage.estimate) {
    const q = await navigator.storage.estimate();
    const used = Math.round((q.usage || 0)/1024/1024);
    const quota = Math.round((q.quota || 0)/1024/1024);
    document.getElementById('quotaInfo').textContent = `محفوظ محليًا • المساحة المستخدمة ~ ${used}MB من ${quota}MB (تقريبًا)`;
  }
}

async function renderNotes(){
  const items = (await dbList({ subject: SUBJECT })).filter(x=>x.type==='note');
  listEls.notes.innerHTML = '';
  items.forEach(n => {
    const li = document.createElement('li'); li.className='item';
    li.innerHTML = `<h4>${n.title}</h4><div class="meta">${n.body? n.body.slice(0,120):''}</div>`;
    const actions = document.createElement('div'); actions.className='actions';
    const del = document.createElement('button'); del.className='btn danger'; del.textContent='حذف';
    del.onclick = async ()=>{ await dbDelete(n.id); renderNotes(); };
    actions.append(del); li.append(actions); listEls.notes.append(li);
  });
  setEmpty('notes');
}

async function renderIdeas(){
  const items = (await dbList({ subject: SUBJECT })).filter(x=>x.type==='idea');
  listEls.ideas.innerHTML = '';
  items.forEach(n => {
    const li = document.createElement('li'); li.className='item';
    li.innerHTML = `<h4>Idea</h4><div class="meta">${n.text.slice(0,160)}</div>`;
    const actions = document.createElement('div'); actions.className='actions';
    const del = document.createElement('button'); del.className='btn danger'; del.textContent='حذف';
    del.onclick = async ()=>{ await dbDelete(n.id); renderIdeas(); };
    actions.append(del); li.append(actions); listEls.ideas.append(li);
  });
  setEmpty('ideas');
}

async function renderQuizzes(){
  const items = (await dbList({ subject: SUBJECT })).filter(x=>x.type==='quiz');
  listEls.quizzes.innerHTML = '';
  items.forEach(q => {
    const li = document.createElement('li'); li.className='item';
    li.innerHTML = `<h4>${q.q}</h4><div class="meta">الإجابة: ${q.a}</div>`;
    const actions = document.createElement('div'); actions.className='actions';
    const del = document.createElement('button'); del.className='btn danger'; del.textContent='حذف';
    del.onclick = async ()=>{ await dbDelete(q.id); renderQuizzes(); };
    actions.append(del); li.append(actions); listEls.quizzes.append(li);
  });
  setEmpty('quizzes');
}

async function renderFiles(){
  const items = (await dbList({ subject: SUBJECT })).filter(x=>x.type==='file');
  listEls.files.innerHTML = '';
  items.forEach(f => {
    const li = document.createElement('li'); li.className='item';
    const sizeKB = Math.round((f.size || 0)/1024);
    li.innerHTML = `<h4>${f.name}</h4><div class="meta">${f.mime} • ~${sizeKB}KB</div>`;
    const actions = document.createElement('div'); actions.className='actions';
    const open = document.createElement('button'); open.className='btn'; open.textContent='عرض';
    open.onclick = ()=> openFile(f);
    const del = document.createElement('button'); del.className='btn danger'; del.textContent='حذف';
    del.onclick = async ()=>{ await dbDelete(f.id); renderFiles(); $('#viewer').innerHTML='<p class="muted">اختر ملفًا لعرضه هنا</p>'; };
    actions.append(open, del); li.append(actions); listEls.files.append(li);
  });
  setEmpty('files');
}

function openFile(f){
  const viewer = document.getElementById('viewer');
  viewer.innerHTML = '';
  const url = URL.createObjectURL(f.blob);
  if(f.mime.startsWith('image/')){
    const img = document.createElement('img'); img.src = url; img.style.maxHeight='60vh'; viewer.append(img);
  }else if(f.mime.startsWith('audio/')){
    const audio = document.createElement('audio'); audio.src = url; audio.controls = true; viewer.append(audio);
  }else if(f.mime === 'application/pdf'){
    const obj = document.createElement('object'); obj.data = url; obj.type='application/pdf'; obj.style.height='70vh'; viewer.append(obj);
    const note = document.createElement('p'); note.className='muted'; note.textContent='إذا لم يفتح PDF داخل المتصفح، يمكنك تنزيله بالنقر المطوّل.'; viewer.append(note);
  }else{
    const obj = document.createElement('object'); obj.data = url; obj.type=f.mime; obj.style.height='60vh'; viewer.append(obj);
  }
}

// Note dialog
$('#addNote').addEventListener('click', ()=> $('#noteDialog').showModal());
$('#saveNote').addEventListener('click', async (e)=>{
  const title = $('#noteTitle').value.trim();
  const body = $('#noteBody').value.trim();
  if(!title){ e.preventDefault(); return; }
  await dbAdd({ id: uid(), subject: SUBJECT, type:'note', title, body, createdAt: Date.now() });
  $('#noteForm').reset();
  renderNotes();
});

// Idea dialog
$('#addIdea').addEventListener('click', ()=> $('#ideaDialog').showModal());
$('#saveIdea').addEventListener('click', async (e)=>{
  const text = $('#ideaText').value.trim();
  if(!text){ e.preventDefault(); return; }
  await dbAdd({ id: uid(), subject: SUBJECT, type:'idea', text, createdAt: Date.now() });
  $('#ideaForm').reset();
  renderIdeas();
});

// Quiz dialog
$('#addQuiz').addEventListener('click', ()=> $('#quizDialog').showModal());
$('#saveQuiz').addEventListener('click', async (e)=>{
  const q = $('#quizQ').value.trim();
  const a = $('#quizA').value.trim();
  if(!q || !a){ e.preventDefault(); return; }
  await dbAdd({ id: uid(), subject: SUBJECT, type:'quiz', q, a, createdAt: Date.now() });
  $('#quizForm').reset();
  renderQuizzes();
});

// File upload
$('#filePicker').addEventListener('change', async (e)=>{
  const file = e.target.files[0];
  if(!file) return;
  // Store blob in IndexedDB
  const rec = { id: uid(), subject: SUBJECT, type:'file', name: file.name, size: file.size, mime: file.type, createdAt: Date.now(), blob: file, blob_type: file.type };
  await dbAdd(rec);
  e.target.value = '';
  renderFiles();
});

// Export/Import
$('#exportData').addEventListener('click', async ()=>{
  const jsonText = await exportSubject(SUBJECT);
  const blob = new Blob([jsonText], { type:'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = `${SUBJECT.replace(/\\s+/g,'_')}.unistudy.json`;
  a.click();
  URL.revokeObjectURL(url);
});

$('#importData').addEventListener('change', async (e)=>{
  const file = e.target.files[0];
  if(!file) return;
  const text = await file.text();
  await importSubject(text);
  e.target.value = '';
  renderAll();
});

// Notifications helper (optional; triggers a simple reminder demo)
async function notify(title, body){
  if(!('Notification' in window)) return;
  if(Notification.permission === 'default'){ await Notification.requestPermission(); }
  if(Notification.permission === 'granted'){
    new Notification(title, { body });
  }
}

renderAll();
