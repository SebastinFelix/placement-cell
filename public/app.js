const studentForm = document.getElementById('studentForm');
const offerForm = document.getElementById('offerForm');
const postersList = document.getElementById('postersList');
const companiesTableBody = document.querySelector('#companiesTable tbody');

async function fetchStudents(){
  const res = await fetch('/api/students');
  return res.ok ? res.json() : [];
}
async function fetchOffers(){
  const res = await fetch('/api/offers');
  return res.ok ? res.json() : [];
}

function renderPosters(students, offers){
  postersList.innerHTML = '';
  // We'll render posters: show poster for each offer, falling back to student entries
  const items = [];

  // First add offers as posters
  offers.forEach(o => {
    items.push({
      img: o.file ? o.file.url : null,
      title: o.studentName || o.registerNumber,
      sub: o.company + (o.roles ? (' — ' + o.roles) : '')
    });
  });

  // If no offers, show students as posters with Name + Role placeholder
  if(items.length === 0){
    students.forEach(s => {
      items.push({
        img: null,
        title: s.name,
        sub: 'Role'
      });
    });
  }

  items.forEach(it => {
    const el = document.createElement('div');
    el.className = 'poster';
    el.innerHTML = `
      <img src="${it.img ? it.img : 'data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%2260%22 height=%2260%22><rect width=%2260%22 height=%2260%22 fill=%22%23eee%22 /><text x=%2250%25%22 y=%2255%25%22 dominant-baseline=%22middle%22 text-anchor=%22middle%22 font-size=%2210%22 fill=%22%23666%22>Poster</text></svg>'}" alt="poster" />
      <div class="meta">
        <div class="title">${escapeHtml(it.title)}</div>
        <div class="sub">${escapeHtml(it.sub)}</div>
      </div>
    `;
    postersList.appendChild(el);
  });
}

function renderCompaniesTable(offers){
  companiesTableBody.innerHTML = '';
  // create rows from offers; if none, show placeholder rows
  if(!offers || offers.length === 0){
    const tr = document.createElement('tr');
    tr.innerHTML = `<td colspan="3">No company visits yet.</td>`;
    companiesTableBody.appendChild(tr);
    return;
  }

  // map offers into company-date-roles rows (grouping by company could be added)
  offers.forEach(o => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${escapeHtml(o.company || '')}</td>
      <td>${escapeHtml(formatDate(o.dateOfOffer))}</td>
      <td>${escapeHtml(o.roles || '')}</td>
    `;
    companiesTableBody.appendChild(tr);
  });
}

function formatDate(d){
  if(!d) return '';
  // try to display in dd/mm/yyyy
  try {
    const dt = new Date(d);
    if (isNaN(dt)) return d;
    const day = String(dt.getDate()).padStart(2,'0');
    const month = String(dt.getMonth()+1).padStart(2,'0');
    const year = dt.getFullYear();
    return `${day}/${month}/${year}`;
  } catch(e){ return d; }
}

function escapeHtml(str){
  if(!str) return '';
  return String(str)
    .replace(/&/g,'&amp;')
    .replace(/</g,'&lt;')
    .replace(/>/g,'&gt;')
    .replace(/"/g,'&quot;')
    .replace(/'/g,'&#39;');
}

/* initial load */
async function refreshAll(){
  const [students, offers] = await Promise.all([fetchStudents(), fetchOffers()]);
  renderPosters(students, offers);
  renderCompaniesTable(offers);
}
refreshAll();

/* form handlers */
studentForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const data = new FormData(studentForm);
  const payload = Object.fromEntries(data.entries());
  // POST JSON
  const res = await fetch('/api/students', {
    method:'POST',
    headers:{ 'Content-Type':'application/json' },
    body: JSON.stringify(payload)
  });
  if(res.ok){
    studentForm.reset();
    await refreshAll();
    alert('Student saved');
  } else {
    const err = await res.json();
    alert(err.error || 'Error');
  }
});

offerForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const data = new FormData(offerForm);
  const res = await fetch('/api/offers', {
    method: 'POST',
    body: data
  });
  if(res.ok){
    offerForm.reset();
    await refreshAll();
    alert('Offer uploaded');
  } else {
    const err = await res.json();
    alert(err.error || 'Error uploading');
  }
});
