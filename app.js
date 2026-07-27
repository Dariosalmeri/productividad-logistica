const STORE="pl_data_v1";
const defaultData={
  admin:{user:"administrador",pass:"admin123",name:"Administrador"},
  settings:{company:"PRODUCTIVIDAD LOGÍSTICA"},
  workers:[
    {id:uid(),name:"Juan Pérez",legajo:"L-001",sector:"Depósito",shift:"Mañana",status:"Activo"},
    {id:uid(),name:"María Gómez",legajo:"L-002",sector:"Expedición",shift:"Mañana",status:"Activo"},
    {id:uid(),name:"Carlos Díaz",legajo:"L-003",sector:"Recepción",shift:"Tarde",status:"Activo"}
  ],
  tasks:[
    {id:uid(),title:"Preparar pedidos",worker:"Juan Pérez",priority:"Alta",status:"Pendiente",due:today(),notes:"Picking y control"},
    {id:uid(),title:"Control de ingreso",worker:"Carlos Díaz",priority:"Media",status:"En curso",due:today(),notes:"Verificar remitos"},
    {id:uid(),title:"Despacho de mercadería",worker:"María Gómez",priority:"Alta",status:"Pendiente",due:today(),notes:""}
  ],
  sessions:[],incidents:[],running:null
};
let data=load(), timerInt=null, charts={};

function uid(){return Math.random().toString(36).slice(2,10)}
function today(){return new Date().toISOString().slice(0,10)}
function load(){try{return JSON.parse(localStorage.getItem(STORE))||structuredClone(defaultData)}catch{return structuredClone(defaultData)}}
function save(){localStorage.setItem(STORE,JSON.stringify(data))}
function fmt(sec){sec=Math.max(0,Math.floor(sec));return [Math.floor(sec/3600),Math.floor(sec%3600/60),sec%60].map(v=>String(v).padStart(2,"0")).join(":")}
function hours(sec){return (sec/3600).toFixed(1)}
function esc(s=""){return String(s).replace(/[&<>"']/g,m=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[m]))}

const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
$("#todayText").textContent=new Intl.DateTimeFormat("es-AR",{dateStyle:"full"}).format(new Date());

$("#loginForm").onsubmit=e=>{
  e.preventDefault();
  if($("#loginUser").value===data.admin.user && $("#loginPass").value===data.admin.pass){
    sessionStorage.setItem("pl_auth","1");showApp();
  }else $("#loginError").textContent="Usuario o contraseña incorrectos.";
};
$("#logoutBtn").onclick=()=>{sessionStorage.removeItem("pl_auth");location.reload()};
if(sessionStorage.getItem("pl_auth")==="1") showApp();

function showApp(){
  $("#loginView").classList.add("hidden");$("#appView").classList.remove("hidden");
  $("#loggedUser").textContent=`${data.admin.name} · Administrador`;
  restoreRunning();renderAll();
}
function navigate(id){
  $$(".view").forEach(v=>v.classList.toggle("active",v.id===id));
  $$("nav button").forEach(b=>b.classList.toggle("active",b.dataset.view===id));
  $("#pageTitle").textContent=$(`nav button[data-view="${id}"]`)?.textContent.replace(/^[^\wÁÉÍÓÚ]+/,"").trim()||id;
  if(id==="reports") renderReports();
}
$$("nav button").forEach(b=>b.onclick=()=>navigate(b.dataset.view));
$$("[data-view-jump]").forEach(b=>b.onclick=()=>navigate(b.dataset.viewJump));
$("#themeBtn").onclick=()=>document.body.classList.toggle("dark");

function renderAll(){
  renderWorkers();renderTasks();renderSessions();renderIncidents();renderDashboard();populateSelects();renderAdmin();
}
function totalSeconds(worker){
  return data.sessions.filter(s=>!worker||s.worker===worker).reduce((a,s)=>a+s.seconds,0)
}
function renderDashboard(){
  const todaySecs=data.sessions.filter(s=>s.date===today()).reduce((a,s)=>a+s.seconds,0);
  $("#kpiHours").textContent=fmt(todaySecs).slice(0,5);
  $("#kpiWorkers").textContent=data.workers.filter(w=>w.status==="Activo").length;
  $("#kpiCompleted").textContent=data.tasks.filter(t=>t.status==="Completada").length;
  const prod=data.sessions.length?Math.round(data.sessions.filter(s=>!["Espera","Traslado"].includes(s.category)).reduce((a,s)=>a+s.seconds,0)/Math.max(1,totalSeconds())*100):0;
  $("#kpiProductivity").textContent=prod+"%";
  $("#upcomingTasks").innerHTML=data.tasks.filter(t=>t.status!=="Completada").slice(0,5).map(t=>`<div class="session"><div><b>${esc(t.title)}</b><small>${esc(t.worker)} · vence ${t.due||"sin fecha"}</small></div><span class="status ${t.priority}">${t.priority}</span></div>`).join("")||'<div class="empty">No hay tareas pendientes.</div>';
  renderCharts();renderCurrent();
}
function renderCharts(){
  if(typeof Chart==="undefined") return;
  Object.values(charts).forEach(c=>c.destroy());
  const names=data.workers.map(w=>w.name), vals=names.map(n=>+(totalSeconds(n)/3600).toFixed(2));
  charts.hours=new Chart($("#hoursChart"),{type:"bar",data:{labels:names,datasets:[{label:"Horas",data:vals}]},options:{plugins:{legend:{display:false}},scales:{y:{beginAtZero:true}}}});
  const cats={};data.sessions.forEach(s=>cats[s.category]=(cats[s.category]||0)+s.seconds);
  charts.cat=new Chart($("#categoryChart"),{type:"doughnut",data:{labels:Object.keys(cats).length?Object.keys(cats):["Sin datos"],datasets:[{data:Object.keys(cats).length?Object.values(cats):[1]}]},options:{plugins:{legend:{position:"bottom"}}}});
}
function renderWorkers(){
  $("#workersTable").innerHTML=data.workers.map(w=>`<tr><td><b>${esc(w.name)}</b></td><td>${esc(w.legajo)}</td><td>${esc(w.sector)}</td><td>${esc(w.shift)}</td><td><span class="status ${w.status}">${w.status}</span></td><td>${hours(totalSeconds(w.name))} h</td><td><button onclick="editWorker('${w.id}')">Editar</button> <button onclick="deleteWorker('${w.id}')">Eliminar</button></td></tr>`).join("");
}
function renderTasks(){
  const q=$("#taskSearch").value.toLowerCase(), st=$("#taskStatusFilter").value, pr=$("#taskPriorityFilter").value;
  const list=data.tasks.filter(t=>(!q||(t.title+" "+t.worker).toLowerCase().includes(q))&&(!st||t.status===st)&&(!pr||t.priority===pr));
  $("#tasksGrid").innerHTML=list.map(t=>`<article class="task-card"><div class="meta"><span class="status ${t.priority}">${t.priority}</span><span class="status ${t.status.replace(" ","-")}">${t.status}</span></div><h4>${esc(t.title)}</h4><div class="meta"><span>👷 ${esc(t.worker||"Sin asignar")}</span><span>📅 ${t.due||"Sin fecha"}</span></div><p>${esc(t.notes||"")}</p><div class="card-actions"><button onclick="toggleTask('${t.id}')">${t.status==="Completada"?"Reabrir":"Completar"}</button><button onclick="editTask('${t.id}')">Editar</button><button onclick="deleteTask('${t.id}')">Eliminar</button></div></article>`).join("")||'<div class="empty">No se encontraron tareas.</div>';
}
["taskSearch","taskStatusFilter","taskPriorityFilter"].forEach(id=>$("#"+id).addEventListener("input",renderTasks));

function renderSessions(){
  $("#sessionsList").innerHTML=data.sessions.slice().reverse().slice(0,15).map(s=>`<div class="session"><div><b>${esc(s.worker)}</b><small>${esc(s.task)} · ${esc(s.category)} · ${s.date}</small></div><b>${fmt(s.seconds)}</b></div>`).join("")||'<div class="empty">Todavía no hay registros.</div>';
}
function renderIncidents(){
  $("#incidentsGrid").innerHTML=data.incidents.map(i=>`<article class="incident-card"><div class="meta"><span class="status ${i.priority}">${i.priority}</span><span>${i.date}</span></div><h4>${esc(i.title)}</h4><p>${esc(i.notes||"")}</p><div class="card-actions"><button onclick="deleteIncident('${i.id}')">Eliminar</button></div></article>`).join("")||'<div class="empty">No hay eventualidades registradas.</div>';
}
function populateSelects(){
  $("#timerWorker").innerHTML=data.workers.filter(w=>w.status==="Activo").map(w=>`<option>${esc(w.name)}</option>`).join("");
  $("#timerTask").innerHTML=data.tasks.filter(t=>t.status!=="Completada").map(t=>`<option>${esc(t.title)}</option>`).join("");
}
function renderAdmin(){
  $("#adminName").value=data.admin.name;$("#companyName").value=data.settings.company;
}
function modal(title,html,onSubmit){
  $("#modalTitle").textContent=title;$("#modalForm").innerHTML=html;$("#modal").classList.remove("hidden");
  $("#modalForm").onsubmit=e=>{e.preventDefault();onSubmit(new FormData(e.target));closeModal()};
}
function closeModal(){$("#modal").classList.add("hidden")}
$("#closeModal").onclick=closeModal;$("#modal").onclick=e=>{if(e.target===$("#modal"))closeModal()};

$("#addWorkerBtn").onclick=()=>workerModal();
function workerModal(w={}){
  modal(w.id?"Editar trabajador":"Agregar trabajador",`
    <label>Nombre completo</label><input name="name" required value="${esc(w.name||"")}">
    <label>Legajo</label><input name="legajo" required value="${esc(w.legajo||"")}">
    <label>Sector</label><input name="sector" required value="${esc(w.sector||"")}">
    <label>Turno</label><select name="shift">${["Mañana","Tarde","Noche"].map(x=>`<option ${w.shift===x?"selected":""}>${x}</option>`)}</select>
    <label>Estado</label><select name="status">${["Activo","Inactivo"].map(x=>`<option ${w.status===x?"selected":""}>${x}</option>`)}</select>
    <button class="primary">Guardar trabajador</button>`,f=>{
      const obj=Object.fromEntries(f); if(w.id) Object.assign(w,obj); else data.workers.push({id:uid(),...obj});save();renderAll();
    });
}
window.editWorker=id=>workerModal(data.workers.find(w=>w.id===id));
window.deleteWorker=id=>{if(confirm("¿Eliminar trabajador?")){data.workers=data.workers.filter(w=>w.id!==id);save();renderAll()}};

$("#addTaskBtn").onclick=$("#quickTaskBtn").onclick=()=>taskModal();
function taskModal(t={}){
  modal(t.id?"Editar tarea":"Nueva tarea",`
    <label>Tarea</label><input name="title" required value="${esc(t.title||"")}">
    <label>Trabajador asignado</label><select name="worker"><option value="">Sin asignar</option>${data.workers.map(w=>`<option ${t.worker===w.name?"selected":""}>${esc(w.name)}</option>`)}</select>
    <label>Prioridad</label><select name="priority">${["Alta","Media","Baja"].map(x=>`<option ${t.priority===x?"selected":""}>${x}</option>`)}</select>
    <label>Estado</label><select name="status">${["Pendiente","En curso","Completada"].map(x=>`<option ${t.status===x?"selected":""}>${x}</option>`)}</select>
    <label>Vencimiento</label><input name="due" type="date" value="${t.due||today()}">
    <label>Notas</label><textarea name="notes">${esc(t.notes||"")}</textarea>
    <button class="primary">Guardar tarea</button>`,f=>{
      const obj=Object.fromEntries(f);if(t.id)Object.assign(t,obj);else data.tasks.push({id:uid(),...obj});save();renderAll();
    });
}
window.editTask=id=>taskModal(data.tasks.find(t=>t.id===id));
window.deleteTask=id=>{if(confirm("¿Eliminar tarea?")){data.tasks=data.tasks.filter(t=>t.id!==id);save();renderAll()}};
window.toggleTask=id=>{const t=data.tasks.find(t=>t.id===id);t.status=t.status==="Completada"?"Pendiente":"Completada";save();renderAll()};

$("#addIncidentBtn").onclick=()=>modal("Nueva eventualidad",`
  <label>Descripción</label><input name="title" required>
  <label>Prioridad</label><select name="priority"><option>Alta</option><option>Media</option><option>Baja</option></select>
  <label>Fecha</label><input name="date" type="date" value="${today()}">
  <label>Notas</label><textarea name="notes"></textarea>
  <button class="primary">Guardar eventualidad</button>`,f=>{data.incidents.push({id:uid(),...Object.fromEntries(f)});save();renderAll()});
window.deleteIncident=id=>{if(confirm("¿Eliminar eventualidad?")){data.incidents=data.incidents.filter(i=>i.id!==id);save();renderAll()}};

$("#startTimerBtn").onclick=()=>{
  if(data.running)return;
  if(!$("#timerWorker").value||!$("#timerTask").value)return alert("Seleccioná trabajador y tarea.");
  data.running={worker:$("#timerWorker").value,task:$("#timerTask").value,category:$("#timerCategory").value,start:Date.now()};
  save();restoreRunning();renderCurrent();
};
$("#stopTimerBtn").onclick=()=>{
  if(!data.running)return;const seconds=Math.max(1,Math.floor((Date.now()-data.running.start)/1000));
  data.sessions.push({id:uid(),worker:data.running.worker,task:data.running.task,category:data.running.category,start:data.running.start,seconds,date:today()});
  data.running=null;save();clearInterval(timerInt);$("#timerDisplay").textContent="00:00:00";restoreRunning();renderAll();
};
function restoreRunning(){
  clearInterval(timerInt);
  const active=!!data.running;$("#startTimerBtn").disabled=active;$("#stopTimerBtn").disabled=!active;
  if(active){const tick=()=>$("#timerDisplay").textContent=fmt((Date.now()-data.running.start)/1000);tick();timerInt=setInterval(tick,1000)}
}
function renderCurrent(){
  if(data.running){$("#runningBadge").textContent="En curso";$("#currentActivity").innerHTML=`<b>${esc(data.running.worker)}</b><p>${esc(data.running.task)} · ${esc(data.running.category)}</p>`}
  else{$("#runningBadge").textContent="Sin actividad";$("#currentActivity").innerHTML="No hay tareas cronometrándose."}
}
$("#exportCsvBtn").onclick=()=>{
  const rows=[["Fecha","Trabajador","Tarea","Categoría","Segundos","Horas"],...data.sessions.map(s=>[s.date,s.worker,s.task,s.category,s.seconds,(s.seconds/3600).toFixed(2)])];
  download("horas_hombre.csv",rows.map(r=>r.map(v=>`"${String(v).replaceAll('"','""')}"`).join(",")).join("\n"),"text/csv");
};
$("#backupBtn").onclick=()=>download("backup_productividad_logistica.json",JSON.stringify(data,null,2),"application/json");
$("#restoreInput").onchange=e=>{const f=e.target.files[0];if(!f)return;const r=new FileReader();r.onload=()=>{try{data=JSON.parse(r.result);save();renderAll();alert("Backup restaurado.")}catch{alert("Archivo inválido.")}};r.readAsText(f)};
function download(name,content,type){const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([content],{type}));a.download=name;a.click();URL.revokeObjectURL(a.href)}

$("#applyReportBtn").onclick=renderReports;
function renderReports(){
  const from=$("#reportFrom").value,to=$("#reportTo").value;
  $("#reportTable").innerHTML=data.workers.map(w=>{
    const ss=data.sessions.filter(s=>s.worker===w.name&&(!from||s.date>=from)&&(!to||s.date<=to));
    const total=ss.reduce((a,s)=>a+s.seconds,0), productive=ss.filter(s=>!["Espera","Traslado"].includes(s.category)).reduce((a,s)=>a+s.seconds,0);
    const completed=data.tasks.filter(t=>t.worker===w.name&&t.status==="Completada").length, rend=total?Math.round(productive/total*100):0;
    return `<tr><td><b>${esc(w.name)}</b></td><td>${esc(w.sector)}</td><td>${hours(total)} h</td><td>${hours(productive)} h</td><td>${completed}</td><td><span class="status ${rend>=80?"Activo":rend>=60?"Pendiente":"Inactivo"}">${rend}%</span></td></tr>`;
  }).join("");
}
$("#saveSettingsBtn").onclick=()=>{
  data.settings.company=$("#companyName").value||"PRODUCTIVIDAD LOGÍSTICA";data.admin.name=$("#adminName").value||"Administrador";
  if($("#newAdminPass").value)data.admin.pass=$("#newAdminPass").value;
  save();$("#loggedUser").textContent=`${data.admin.name} · Administrador`;$("#newAdminPass").value="";alert("Configuración guardada.");
};
$("#clearDataBtn").onclick=()=>{if(confirm("Se borrarán tareas, registros y eventualidades. ¿Continuar?")){data.tasks=[];data.sessions=[];data.incidents=[];data.running=null;save();renderAll()}};
