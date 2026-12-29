'use strict';
const URL_ = 'https://cnvxxddqziohvtxxaiif.supabase.co', KEY = 'sb_publishable_sKEQqdhU1E483LIH947Lvg_6Uz53lmO';
const STAGES = ['New', 'Called', 'Photos received', 'Quote sent', 'Signed', 'Lost'];
const ROLES = { admin: 'Admin', owner: 'Owner', partner: 'Partner', sales: 'Sales' };
const TABLES = ['members', 'leads', 'comments', 'orders', 'order_costs', 'monthly_costs', 'profit_split'];
const $ = q => document.querySelector(q), app = $('#app'), over = $('#over');
const esc = x => String(x ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt() + ';');
const money = n => (n < 0 ? '-$' : '$') + Math.abs(Math.round(n)).toLocaleString('en-US');
const day = (d = new Date()) => [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-');
const show = d => d ? new Date(d.length === 10 ? d + 'T12:00' : d).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : '';
const when = d => new Date(d).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
const opt = (list, v) => list.map(o => { const [k, t] = Array.isArray(o) ? o : [o, o]; return `<option value="${esc(k)}"${k === v ? ' selected' : ''}>${esc(t)}</option>`; }).join('');
let sb = null, db = null, S = null;
const fresh = () => ({ clients: [], client: null, view: 'leads', q: '', brand: '', who: '', tests: true, month: day().slice(0, 7), open: null, me: null });
const seesMoney = () => S.me && S.me.role !== 'sales', isAdmin = () => S.me?.role === 'admin', canDelete = () => ['admin', 'owner'].includes(S.me?.role);
let tt; const toast = m => { $('#toast').textContent = m; clearTimeout(tt); tt = setTimeout(() => $('#toast').textContent = '', 3800); };

/* ---- data: the live database, or sample data kept in this tab ---- */
const live = {
  demo: false,
  async clients() { return ok(await sb.from('clients').select('*').order('name')); },
  async load(id) {
    const all = async t => { let out = [], n = 0; for (;;) { const r = ok(await sb.from(t).select('*').eq('client_id', id).order(t === 'order_costs' ? 'order_id' : 'id').range(n, n + 999)); out = out.concat(r); if (r.length < 1000) return out; n += 1000; } };
    return Object.fromEntries(await Promise.all(TABLES.map(async t => [t, await all(t)])));
  },
  async add(t, row) { return ok(await sb.from(t).insert(row).select())[0]; },
  async put(t, row, key) { return ok(await sb.from(t).upsert(row, { onConflict: key }).select())[0]; },
  async set(t, id, row) { const r = ok(await sb.from(t).update(row).eq('id', id).select()); if (!r.length) throw Error('You do not have access to change this.'); return r[0]; },
  async del(t, id) { const r = ok(await sb.from(t).delete().eq('id', id).select()); if (!r.length) throw Error('You do not have access to delete this.'); }
};
function ok(r) { if (r.error) throw Error(r.error.message); return r.data; }

function sample() {
  const ago = (d, h = 10) => { const x = new Date(); x.setDate(x.getDate() - d); x.setHours(h, 12, 0, 0); return x; };
  const c = 'demo', D = Object.fromEntries(TABLES.map(t => [t, []])), id = () => crypto.randomUUID(), m0 = day().slice(0, 7) + '-01';
  const M = [['You', 'admin'], ['Business owner', 'owner'], ['Texas partner', 'partner'], ['Sales', 'sales']].map(([name, role]) => ({ id: id(), client_id: c, name, role, email: role + '@example.com', user_id: role }));
  D.members = M;
  [['Dana Whitfield', 'Walls', 'New', 0, 'TV wall video', 'TV wall with fireplace', '$3,500 to $5,000'], ['Chris Boone', 'Bathrooms', 'New', 0, 'First 3 bathrooms', 'Full bathroom', '$8,000 to $12,000'], ['Priya Raman', 'Walls', 'Called', 1, 'Before and after', 'Accent wall', '$2,500 to $3,500'], ['Marcus Hale', 'Walls', 'Photos received', 2, 'TV wall video', 'TV wall', '$2,500 to $3,500'], ['Elena Ortiz', 'Walls', 'Quote sent', 4, 'TV wall video', 'TV wall with fireplace', '$3,500 to $5,000'], ['Tom Reyes', 'Bathrooms', 'Quote sent', 5, 'First 3 bathrooms', 'Walk-in shower', '$8,000 to $12,000'], ['Grace Lin', 'Walls', 'Signed', 9, 'Before and after', 'TV wall', '$3,500 to $5,000'], ['Omar Haddad', 'Walls', 'Signed', 12, 'TV wall video', 'TV wall with fireplace', '$3,500 to $5,000'], ['Jill Mercer', 'Walls', 'Signed', 15, 'Before and after', 'Accent wall', '$2,500 to $3,500'], ['Sam Keller', 'Walls', 'Lost', 11, 'TV wall video', 'Accent wall', 'Less than $2,500']]
    .forEach(([name, brand, stage, d, ad, wall, budget], i) => {
      const at = ago(d, 9 + i % 8), L = { id: id(), client_id: c, brand, name, phone: '(713) 555-01' + (20 + i), email: '', zip: '770' + (10 + i), stage, source: 'Landing page', campaign: brand + ' Houston', ad, answers: { Wants: wall, Budget: budget, Home: 'Yes, I own it' }, assigned_to: M[i % 2 ? 2 : 3].id, follow_up: ['Called', 'Photos received', 'Quote sent'].includes(stage) ? day(ago(i % 2 ? 0 : -2)) : null, lost_reason: stage === 'Lost' ? 'Budget too low' : '', consent_at: at.toISOString(), is_test: false, first_called_at: stage === 'New' ? null : new Date(+at + (3 + i * 2) * 6e4).toISOString(), created_at: at.toISOString() };
      D.leads.push(L);
      if (stage !== 'New') D.comments.push({ id: id(), lead_id: L.id, client_id: c, author_name: 'Texas partner', kind: 'activity', body: 'Moved from New to Called', created_at: L.first_called_at });
      if (stage === 'Quote sent') D.comments.push({ id: id(), lead_id: L.id, client_id: c, author_name: 'Sales', kind: 'comment', body: 'Loved the 3D design. Wants to talk to her partner, call again on the follow-up date.'.replace('her', i % 2 ? 'his' : 'her'), created_at: new Date().toISOString() });
      if (stage === 'Signed') { const o = { id: id(), lead_id: L.id, client_id: c, title: wall, price: [3400, 4100, 2700][i - 6], signed_on: day(ago(d - 5)), install_on: day(ago(d - 14)), status: i === 8 ? 'Done' : 'Booked', review_received: i === 8 }; D.orders.push(o); D.order_costs.push({ order_id: o.id, client_id: c, cost: [2380, 2900, 1830][i - 6] }); }
    });
  D.monthly_costs.push({ id: id(), client_id: c, month: m0, ads: 1000, fees: 500 });
  D.profit_split = [['Owner', 50], ['Partner', 50]].map(([name, pct]) => ({ id: id(), client_id: c, name, pct }));
  const cl = [{ id: c, name: 'Sample business', slug: 'sample', brands: ['Walls', 'Bathrooms'], accepting_leads: true, test_mode: false }];
  const copy = x => JSON.parse(JSON.stringify(x)), key = t => t === 'order_costs' ? 'order_id' : 'id';
  return {
    demo: true, async clients() { return copy(cl); }, async load() { return copy(D); },
    async add(t, r) { const n = { id: id(), created_at: new Date().toISOString(), ...(t === 'leads' ? { stage: 'New', answers: {}, campaign: '', ad: '', lost_reason: '' } : {}), ...(t === 'comments' ? { author_name: 'You', kind: 'comment' } : {}), ...r }; D[t].push(n); return copy(n); },
    async put(t, r, k) { const ks = k.split(','), e = D[t].find(x => ks.every(q => x[q] === r[q])); if (e) return copy(Object.assign(e, r)); return this.add(t, r); },
    async set(t, i, r) { if (t === 'clients') return Object.assign(cl[0], r); const e = D[t].find(x => x[key(t)] === i); if (t === 'leads' && r.stage && r.stage !== e.stage) { D.comments.push({ id: id(), lead_id: i, client_id: c, author_name: 'You', kind: 'activity', body: `Moved from ${e.stage} to ${r.stage}`, created_at: new Date().toISOString() }); if (e.stage === 'New') e.first_called_at = new Date().toISOString(); } return copy(Object.assign(e, r)); },
    async del(t, i) { D[t] = D[t].filter(x => x[key(t)] !== i); if (t === 'leads') { D.comments = D.comments.filter(x => x.lead_id !== i); D.orders = D.orders.filter(x => x.lead_id !== i); } }
  };
}

/* ---- start and sign in ---- */
function signIn(msg = '') {
  S = null; over.innerHTML = '';
  app.innerHTML = `<div class="in"><div class="y"><h1>See which ads bring signed jobs</h1><p>Every lead, comment and order in one place, for your whole team.</p><div><button class="b p" data-do="demo">Open the demo</button></div></div>
  <div class="w"><h2>Sign in</h2><form data-form="login"><label class="f">Email<input name="email" type="email" autocomplete="username" required></label><label class="f">Password<input name="password" type="password" autocomplete="current-password" required></label><p class="err" role="alert">${esc(msg)}</p><button class="b p">Sign in</button></form><p class="soft">Your admin creates your login. Ask them if you can't get in.</p></div></div>`;
}
async function start(source, uid) {
  db = source; S = fresh(); S.uid = uid;
  if (!db.demo) ok(await sb.rpc('claim_membership'));
  S.clients = await db.clients();
  if (!S.clients.length) { app.innerHTML = '<div class="in"><div class="w"><h2>No client yet</h2><p>Your login works, but nobody has added you to a client. Ask your admin to add your email under Team.</p><div><button class="b" data-do="out">Sign out</button></div></div><div class="y"></div></div>'; S = null; return; }
  const [, cid, lid] = /^#lead\/([0-9a-f-]{36})\/([0-9a-f-]{36})$/.exec(location.hash) || [];
  await pick((S.clients.find(c => c.id === cid) || S.clients[0]).id);
  if (lid && S.leads.some(l => l.id === lid)) { S.open = lid; drawer(); }
}
async function pick(id) { S.client = S.clients.find(c => c.id === id); S.open = null; S.dashTests = undefined; await reload(); }
async function reload() { const d = await db.load(S.client.id); Object.assign(S, d); S.me = db.demo ? S.members[0] : S.members.find(m => m.user_id === S.uid); draw(); }

/* ---- screens ---- */
function draw() {
  const V = [['dash', 'Dashboard'], ['leads', 'Leads'], ['orders', 'Orders'], ['team', 'Team']];
  app.innerHTML = `${db.demo ? '<p class="demo">Demo with made-up data. Changes disappear when you close this page.</p>' : ''}<header><div class="hd"><select id="cl" aria-label="Client">${opt(S.clients.map(c => [c.id, c.name]), S.client.id)}</select><nav aria-label="Main">${V.map(([k, t]) => `<button data-view="${k}"${S.view === k ? ' aria-current="page"' : ''}>${t}</button>`).join('')}</nav><div class="me"><span>${esc(S.me?.name)}</span><button data-do="out">${db.demo ? 'Leave demo' : 'Sign out'}</button></div></div></header><main>${{ dash, leads, orders, team }[S.view]()}</main>`;
  if (S.view === 'team' && isAdmin()) teleDraw();
  drawer();
}
const nameOf = id => S.members.find(m => m.id === id)?.name || '';
const withTests = () => S.dashTests ?? !!S.client.test_mode;
const real = l => S.tests || !l.is_test;
function leads() {
  const q = S.q.toLowerCase(), L = S.leads.filter(l => real(l) && (!S.brand || l.brand === S.brand) && (!S.who || l.assigned_to === S.who) && (!q || [l.name, l.phone, l.zip, l.email].join(' ').toLowerCase().includes(q))).sort((a, b) => b.created_at.localeCompare(a.created_at));
  return `<div class="bar"><h1>Leads</h1><label class="f">Search<input type="search" id="q" value="${esc(S.q)}" placeholder="Name, phone, ZIP"></label><label class="f">Service<select id="brand">${opt([['', 'All'], ...S.client.brands], S.brand)}</select></label><label class="f">Person<select id="who">${opt([['', 'Everyone'], ...S.members.map(m => [m.id, m.name])], S.who)}</select></label><button class="b p" data-do="newlead">Add lead</button></div>
  ${S.leads.some(l => l.is_test) ? `<label class="ck"><input type="checkbox" id="tests"${S.tests ? ' checked' : ''}>Show test leads</label>` : ''}
  <div class="bd">${STAGES.map(s => { const x = L.filter(l => l.stage === s); return `<section class="col" data-stage="${s}"><h2>${s}<span>${x.length}</span></h2>${x.map(card).join('') || '<p class="none">No leads here</p>'}</section>`; }).join('')}</div>`;
}
function card(l) {
  const n = S.comments.filter(c => c.lead_id === l.id && c.kind === 'comment').length, live_ = !['Signed', 'Lost'].includes(l.stage), t = day();
  return `<button class="lc" draggable="true" data-lead="${l.id}"><b>${esc(l.name)}</b><span>${l.brand ? `<i class="tg">${esc(l.brand)}</i>` : ''}${l.is_test ? '<i class="tg t">Test</i>' : ''}${show(l.created_at)}</span>${l.assigned_to ? `<span>${esc(nameOf(l.assigned_to))}${n ? `, ${n} comment${n > 1 ? 's' : ''}` : ''}</span>` : n ? `<span>${n} comment${n > 1 ? 's' : ''}</span>` : ''}${live_ && l.follow_up ? `<span class="${l.follow_up <= t ? 'due' : ''}">${l.follow_up < t ? 'Overdue: ' : l.follow_up === t ? 'Follow up today: ' : 'Follow up '}${show(l.follow_up)}</span>` : ''}</button>`;
}
function numbers() {
  const inM = d => (d.length === 10 ? d : day(new Date(d))).slice(0, 7) === S.month, tests = new Set(withTests() ? [] : S.leads.filter(l => l.is_test).map(l => l.id));
  const L = S.leads.filter(l => !tests.has(l.id) && inM(l.created_at)), O = S.orders.filter(o => !tests.has(o.lead_id) && o.status !== 'Cancelled' && inM(o.signed_on));
  const cost = o => S.order_costs.find(c => c.order_id === o.id), rev = O.reduce((s, o) => s + +o.price, 0), miss = O.filter(o => !cost(o)).length, cst = O.reduce((s, o) => s + +(cost(o)?.cost || 0), 0);
  const mc = S.monthly_costs.find(m => m.month.slice(0, 7) === S.month), ads = +(mc?.ads || 0), fees = +(mc?.fees || 0);
  const calls = L.filter(l => l.first_called_at).map(l => (new Date(l.first_called_at) - new Date(l.created_at)) / 6e4).sort((a, b) => a - b), h = calls.length >> 1;
  return { L, O, rev, miss, cst, ads, fees, mk: ads + fees, gross: rev - cst, net: rev - cst - ads - fees, call: calls.length ? (calls.length % 2 ? calls[h] : (calls[h - 1] + calls[h]) / 2) : null };
}
const mins = m => m < 60 ? Math.round(m) + ' min' : m < 2880 ? (m / 60).toFixed(1) + ' hours' : Math.round(m / 1440) + ' days';
function dash() {
  const n = numbers(), $m = seesMoney(), max = Math.max(1, ...STAGES.map(s => n.L.filter(l => l.stage === s).length));
  const k = [['Leads', n.L.length, 'received this month'], ['Signed jobs', n.O.length, 'signed this month', 1], ['Time to first call', n.call === null ? 'None yet' : mins(n.call), 'middle value, goal is 5 min'], ...($m ? [['Cost per signed job', n.O.length && n.mk ? money(n.mk / n.O.length) : 'None yet', 'ads and fees']] : [['Follow-ups due', S.leads.filter(l => (withTests() || !l.is_test) && l.follow_up && l.follow_up <= day() && !['Signed', 'Lost'].includes(l.stage)).length, 'today or overdue']])];
  return `<div class="bar"><h1>Dashboard</h1><label class="f">Month<input type="month" id="month" value="${S.month}"></label></div>${S.leads.some(l => l.is_test) ? `<div class="tn"><label class="ck"><input type="checkbox" id="dtests"${withTests() ? ' checked' : ''}>Count test leads</label><p>${withTests() ? 'These numbers include test leads, so they are not real results.' : 'Test leads are not counted in these numbers.'}</p></div>` : ''}<div class="kp">${k.map(([t, v, s, y]) => `<div class="${y ? 'y' : ''}"><span>${t}</span><b>${v}</b><span>${s}</span></div>`).join('')}</div>
  <div class="two"><section class="pn"><h2>Where this month's leads are now</h2>${STAGES.map(s => { const x = n.L.filter(l => l.stage === s).length; return `<div class="fr"><span>${s}</span><progress max="${max}" value="${x}" aria-label="${s}"></progress><b>${x}</b></div>`; }).join('')}</section>
  ${$m ? `<section class="pn"><h2>Profit this month</h2><table>${[['Sales', n.rev], ['Job costs', -n.cst], ['Ads', -n.ads], ['Fees', -n.fees]].map(([t, v]) => `<tr><td>${t}</td><td class="n">${money(v)}</td></tr>`).join('')}<tr class="tot"><td>Profit to share</td><td class="n">${money(n.net)}</td></tr>${S.profit_split.map(p => `<tr><td>${esc(p.name)}, ${+p.pct}%</td><td class="n">${money(n.net * p.pct / 100)}</td></tr>`).join('')}</table>${n.miss ? `<p class="err">${n.miss} signed job${n.miss > 1 ? 's have' : ' has'} no cost yet, so profit looks too high.</p>` : ''}<form class="row" data-form="monthly"><label class="f">Ad spend ($)<input name="ads" type="number" min="0" step="0.01" value="${n.ads}"></label><label class="f">Service fees ($)<input name="fees" type="number" min="0" step="0.01" value="${n.fees}"></label><button class="b">Save costs</button></form></section>` : ''}</div>`;
}
function orders() {
  const $m = seesMoney(), O = [...S.orders].sort((a, b) => b.signed_on.localeCompare(a.signed_on));
  return `<div class="bar"><h1>Orders</h1><p class="soft">Open a lead to add an order.</p></div><section class="pn">${O.length ? `<div class="sc"><table><thead><tr><th>Customer</th><th>Job</th><th>Signed</th><th>Install</th><th>Status</th><th>Review</th><th class="n">Price</th>${$m ? '<th class="n">Cost</th><th class="n">Profit</th>' : ''}</tr></thead><tbody>${O.map(o => { const l = S.leads.find(x => x.id === o.lead_id), c = S.order_costs.find(x => x.order_id === o.id); return `<tr><td><button class="txt" data-lead="${o.lead_id}">${esc(l?.name)}</button>${l?.is_test ? ' <i class="tg t">Test</i>' : ''}</td><td>${esc(o.title)}</td><td>${show(o.signed_on)}</td><td>${show(o.install_on) || 'Not set'}</td><td>${o.status}</td><td>${o.review_received ? 'Yes' : 'Not yet'}</td><td class="n">${money(o.price)}</td>${$m ? `<td class="n">${c ? money(c.cost) : 'Missing'}</td><td class="n">${c ? money(o.price - c.cost) : ''}</td>` : ''}</tr>`; }).join('')}</tbody></table></div>` : '<p>No orders yet. When a lead signs, open it and add the price.</p>'}</section>`;
}
async function tele(action) {
  const { data } = await sb.auth.getSession();
  const r = await fetch(URL_ + '/functions/v1/telegram', { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: KEY, Authorization: 'Bearer ' + data.session?.access_token }, body: JSON.stringify({ action, client: S.client.id }) });
  const b = await r.json(); if (!r.ok) throw Error(b.error || 'Telegram is not answering. Please try again.'); return b;
}
async function teleDraw(links) {
  const cid = S.client.id, put = h => { const el = $('#tele'); if (el && S?.client.id === cid) el.innerHTML = h; };
  if (!$('#tele')) return;
  if (links) return put(`<p>Pick where alerts go. The link works once, for 15 minutes.</p><div class="row"><a class="b p" target="_blank" rel="noopener" href="${esc(links.group)}">Add to a group</a><a class="b" target="_blank" rel="noopener" href="${esc(links.me)}">Send only to me</a></div><button class="txt" data-do="telecheck">I have added it, check now</button>`);
  if (db.demo) return put('<p>Sends every new lead to your team\'s Telegram group, and a reminder when nobody has called within 15 minutes.</p>');
  try {
    const t = await tele('status');
    put(!t.ready ? '<p>The bot token is not in Supabase yet. Add it as TELEGRAM_BOT_TOKEN, then check again.</p><button class="b" data-do="telecheck">Check again</button>'
      : t.connected ? `<p>Connected to <b>${esc(t.title)}</b>.</p>${t.error ? `<p class="err">Last alert failed: ${esc(t.error)}</p>` : ''}<div class="row"><button class="b" data-do="teletest">Send a test message</button><button class="b" data-do="teleconnect">Change group</button><button class="b red" data-do="teleoff">Disconnect</button></div>`
      : '<p>Your bot is ready. Connect it to your team\'s group.</p><button class="b p" data-do="teleconnect">Connect Telegram</button>');
  } catch (e) { put(`<p class="err">${esc(e.message)}</p><button class="b" data-do="telecheck">Try again</button>`); }
}
function team() {
  const a = isAdmin();
  return `<div class="bar"><h1>Team</h1></div><div class="two"><section class="pn"><h2>People</h2><div class="sc"><table><thead><tr><th>Name</th><th>Role</th><th>Login</th>${a ? '<th></th>' : ''}</tr></thead><tbody>${S.members.map(m => `<tr><td>${esc(m.name)}</td><td>${ROLES[m.role]}</td><td>${m.user_id ? 'Active' : 'Not used yet'}</td>${a ? `<td>${m.id === S.me.id ? '' : `<button class="txt" data-do="delmember" data-id="${m.id}">Remove</button>`}</td>` : ''}</tr>`).join('')}</tbody></table></div>${a ? `<form data-form="member" class="row"><label class="f">Name<input name="name" required maxlength="80"></label><label class="f">Email<input name="email" type="email" required></label><label class="f">Role<select name="role">${opt(Object.entries(ROLES), 'sales')}</select></label><button class="b p">Add person</button></form><p class="soft">Then create their login in Supabase: Authentication, Users, Add user, with the same email.</p>` : ''}<p class="soft">Sales can see leads, comments and prices, but not costs or profit.</p></section>
  <section class="pn">${a ? `<h2>Profit split</h2>${S.profit_split.length ? `<table>${S.profit_split.map(p => `<tr><td>${esc(p.name)}</td><td class="n">${+p.pct}%</td><td class="n"><button class="txt" data-do="delsplit" data-id="${p.id}">Remove</button></td></tr>`).join('')}</table>` : ''}<form data-form="split" class="row"><label class="f">Name<input name="name" required maxlength="80"></label><label class="f">Share (%)<input name="pct" type="number" min="0.01" max="100" step="0.01" required></label><button class="b">Add share</button></form><h2>Telegram alerts</h2><div id="tele" class="cm"><p class="soft">Checking</p></div><h2>Landing page</h2><label class="ck"><input type="checkbox" id="acc"${S.client.accepting_leads ? ' checked' : ''}>Accept new leads from the form</label><label class="ck"><input type="checkbox" id="tm"${S.client.test_mode ? ' checked' : ''}>Mark form leads as tests</label><p class="soft">Turn test marking off on launch day.</p>${db.demo ? '' : '<h2>New client</h2><form data-form="client" class="row"><label class="f">Business name<input name="name" required maxlength="120"></label><label class="f">Short name<input name="slug" required pattern="[a-z0-9\\-]{2,40}" placeholder="dublin-cleaning"></label><label class="f">Services, separated by commas<input name="brands"></label><button class="b">Add client</button></form>'}` : ''}${db.demo ? '' : '<h2>Your password</h2><form data-form="pass" class="row"><label class="f">New password<input name="password" type="password" minlength="10" autocomplete="new-password" required></label><button class="b">Change password</button></form>'}</section></div>`;
}

/* ---- side panel ---- */
function drawer() {
  const l = S.open && S.leads.find(x => x.id === S.open);
  if (S.open === 'new') return panel(`<div class="tp"><h2>Add a lead</h2><button class="b s" data-do="close">Close</button></div><form data-form="lead" class="cm">${fields({ brand: S.client.brands[0] || '' })}<label class="f">Where did they come from?<input name="source" value="Added by hand" maxlength="80"></label><button class="b p">Save lead</button></form>`);
  if (!l) { over.innerHTML = ''; return; }
  const O = S.orders.filter(o => o.lead_id === l.id), C = S.comments.filter(c => c.lead_id === l.id).sort((a, b) => b.created_at.localeCompare(a.created_at)), tel = l.phone.replace(/[^\d+]/g, '');
  panel(`<div class="tp"><div><h2>${esc(l.name)}</h2><p class="soft">Came in ${when(l.created_at)}</p></div><button class="b s" data-do="close">Close</button></div>
  <div class="row"><label class="f">Stage<select id="stage">${opt(STAGES, l.stage)}</select></label><label class="f">Person<select id="own">${opt([['', 'Nobody'], ...S.members.map(m => [m.id, m.name])], l.assigned_to || '')}</select></label><label class="f">Follow up on<input type="date" id="fu" value="${l.follow_up || ''}"></label></div>
  ${l.stage === 'Lost' ? `<label class="f">Why was it lost?<input id="lost" maxlength="300" value="${esc(l.lost_reason)}"></label>` : ''}
  <dl class="dl"><dt>Phone</dt><dd>${tel ? `<a href="tel:${esc(tel)}">${esc(l.phone)}</a>` : 'Not given'}</dd>${l.email ? `<dt>Email</dt><dd>${esc(l.email)}</dd>` : ''}<dt>ZIP</dt><dd>${esc(l.zip) || 'Not given'}</dd><dt>Service</dt><dd>${esc(l.brand)}</dd><dt>Source</dt><dd>${esc([l.source, l.campaign, l.ad].filter(Boolean).join(', '))}</dd>${Object.entries(l.answers || {}).map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}<dt>Can we text?</dt><dd>${l.consent_at ? 'Yes, agreed ' + show(l.consent_at) : 'No permission saved'}</dd></dl>
  <details><summary class="txt">Edit details</summary><form data-form="edit" class="cm">${fields(l)}<button class="b">Save details</button></form></details>
  <section><h3>Orders</h3>${O.map(orderForm).join('')}<details${l.stage === 'Signed' && !O.length ? ' open' : ''}><summary class="txt">Add an order</summary>${orderForm({ title: l.answers?.Wants || l.brand, price: '', signed_on: day(), status: 'Booked' })}</details></section>
  <section><h3>Comments</h3><form data-form="comment" class="cm"><label class="f">Write a comment<textarea name="body" maxlength="4000" required></textarea></label><button class="b p">Post comment</button></form><div class="cm list">${C.map(c => c.kind === 'activity' ? `<div class="ac">${esc(c.body)}, ${esc(c.author_name)}, ${when(c.created_at)}</div>` : `<div><small>${esc(c.author_name)}, ${when(c.created_at)}</small>${esc(c.body)}</div>`).join('') || '<p class="soft">No comments yet.</p>'}</div></section>
  ${canDelete() ? '<div><button class="b s red" data-do="dellead">Delete lead</button></div>' : ''}`);
}
const fields = l => `<div class="row"><label class="f">Name<input name="name" required maxlength="120" value="${esc(l.name)}"></label><label class="f">Phone<input name="phone" type="tel" maxlength="40" value="${esc(l.phone)}"></label></div><div class="row"><label class="f">Email<input name="email" type="email" maxlength="200" value="${esc(l.email)}"></label><label class="f">ZIP<input name="zip" maxlength="12" value="${esc(l.zip)}"></label><label class="f">Service<select name="brand">${opt([...new Set([...S.client.brands, l.brand || ''])].filter((b, i) => b || !S.client.brands.length), l.brand)}</select></label></div>`;
const orderForm = o => { const c = S.order_costs.find(x => x.order_id === o.id); return `<form data-form="order" data-id="${o.id || ''}" class="cm"><div class="row"><label class="f">Job<input name="title" required maxlength="160" value="${esc(o.title)}"></label><label class="f">Status<select name="status">${opt(['Booked', 'In progress', 'Done', 'Cancelled'], o.status)}</select></label></div><div class="row"><label class="f">Price ($)<input name="price" type="number" min="0" step="0.01" required value="${o.price}"></label>${seesMoney() ? `<label class="f">Our cost ($)<input name="cost" type="number" min="0" step="0.01" value="${c ? c.cost : ''}"></label>` : ''}<label class="f">Signed<input name="signed_on" type="date" required value="${o.signed_on || ''}"></label><label class="f">Install<input name="install_on" type="date" value="${o.install_on || ''}"></label></div><label class="ck"><input type="checkbox" name="review_received"${o.review_received ? ' checked' : ''}>Google review received</label><div><button class="b s${o.id ? '' : ' p'}">${o.id ? 'Save order' : 'Add order'}</button></div></form>`; };
function panel(html) {
  const was = over.querySelector('.dr')?.scrollTop || 0, first = !over.innerHTML;
  over.innerHTML = `<div class="bk"><div class="dr" role="dialog" aria-modal="true" aria-label="Lead" tabindex="-1">${html}</div></div>`;
  const d = over.querySelector('.dr'); d.scrollTop = was; if (first) d.focus();
}
function close() { const id = S.open; S.open = null; drawer(); draw(); app.querySelector(`[data-lead="${id}"]`)?.focus(); }

/* ---- actions ---- */
const run = async (f, msg) => { try { await f(); if (msg) toast(msg); } catch (e) { toast(e.message || 'That did not work. Please try again.'); console.error(e); } };
const move = (id, stage) => run(async () => { await db.set('leads', id, { stage }); await reload(); }, 'Moved to ' + stage);
document.addEventListener('click', e => {
  const t = e.target.closest('[data-do],[data-view],[data-lead]');
  if (!t) { if (e.target.classList.contains('bk')) close(); return; }
  if (t.dataset.view) { S.view = t.dataset.view; draw(); return; }
  if (t.dataset.lead) { S.open = t.dataset.lead; drawer(); return; }
  const A = {
    demo: () => run(() => start(sample())), out: () => run(async () => { if (db && !db.demo) await sb.auth.signOut(); signIn(); }),
    newlead: () => { S.open = 'new'; drawer(); }, close,
    dellead: () => { if (t.dataset.sure) run(async () => { const id = S.open; await db.del('leads', id); S.open = null; await reload(); }, 'Lead deleted'); else { t.dataset.sure = 1; t.textContent = 'Press again to delete it for good'; } },
    delmember: () => { if (t.dataset.sure) run(async () => { await db.del('members', t.dataset.id); await reload(); }, 'Person removed'); else { t.dataset.sure = 1; t.textContent = 'Press again to remove'; } },
    telecheck: () => teleDraw(), teleconnect: () => run(async () => teleDraw(await tele('connect'))), teletest: () => run(() => tele('test'), 'Test message sent'),
    teleoff: () => { if (t.dataset.sure) run(async () => { await tele('disconnect'); await teleDraw(); }, 'Telegram disconnected'); else { t.dataset.sure = 1; t.textContent = 'Press again to disconnect'; } },
    delsplit: () => run(async () => { await db.del('profit_split', t.dataset.id); await reload(); }, 'Share removed')
  };
  A[t.dataset.do]?.();
});
document.addEventListener('change', e => {
  const t = e.target, v = t.value, up = (r, m = 'Saved') => run(async () => { await db.set('leads', S.open, r); await reload(); }, m);
  ({
    cl: () => run(() => pick(v)), brand: () => { S.brand = v; draw(); }, who: () => { S.who = v; draw(); }, tests: () => { S.tests = t.checked; draw(); }, dtests: () => { S.dashTests = t.checked; draw(); }, month: () => { if (v) { S.month = v; draw(); } },
    stage: () => move(S.open, v), own: () => up({ assigned_to: v || null }), fu: () => up({ follow_up: v || null }), lost: () => up({ lost_reason: v }),
    acc: () => run(async () => { Object.assign(S.client, await db.set('clients', S.client.id, { accepting_leads: t.checked })); }, 'Saved'), tm: () => run(async () => { Object.assign(S.client, await db.set('clients', S.client.id, { test_mode: t.checked })); }, 'Saved')
  })[t.id]?.();
});
document.addEventListener('input', e => { if (e.target.id === 'q') { S.q = e.target.value; const p = e.target.selectionStart; draw(); const q = $('#q'); q.focus(); q.setSelectionRange(p, p); } });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && S?.open) close(); });
let drag = null;
document.addEventListener('dragstart', e => { drag = e.target.closest?.('.lc')?.dataset.lead || null; });
document.addEventListener('dragover', e => { const c = e.target.closest?.('.col'); if (c && drag) { e.preventDefault(); document.querySelectorAll('.col.on').forEach(x => x !== c && x.classList.remove('on')); c.classList.add('on'); } });
document.addEventListener('drop', e => { const c = e.target.closest?.('.col'); if (c && drag) { e.preventDefault(); const l = S.leads.find(x => x.id === drag); c.classList.remove('on'); if (l && l.stage !== c.dataset.stage) move(drag, c.dataset.stage); } drag = null; });
document.addEventListener('submit', e => {
  const f = e.target; if (!f.dataset.form) return; e.preventDefault();
  const v = Object.fromEntries(new FormData(f)), cid = S?.client?.id, btn = f.querySelector('button:not([type=button])'); btn.disabled = true;
  const F = {
    login: async () => { const r = await sb.auth.signInWithPassword(v); if (r.error) { f.querySelector('.err').textContent = 'That email and password did not match.'; return; } await start(live, r.data.user.id); },
    lead: async () => { const r = await db.add('leads', { ...v, client_id: cid }); S.open = r.id; await reload(); toast('Lead added'); },
    edit: async () => { await db.set('leads', S.open, v); await reload(); toast('Saved'); },
    comment: async () => { if (!v.body.trim()) return; await db.add('comments', { client_id: cid, lead_id: S.open, body: v.body.trim() }); await reload(); toast('Comment posted'); },
    order: async () => {
      const row = { title: v.title, status: v.status, price: +v.price, signed_on: v.signed_on, install_on: v.install_on || null, review_received: 'review_received' in v }, id = f.dataset.id;
      const o = id ? await db.set('orders', id, row) : await db.add('orders', { ...row, client_id: cid, lead_id: S.open });
      if (v.cost !== undefined && v.cost !== '') await db.put('order_costs', { order_id: o.id, client_id: cid, cost: +v.cost }, 'order_id');
      const l = S.leads.find(x => x.id === S.open); if (!id && l.stage !== 'Signed') await db.set('leads', l.id, { stage: 'Signed' });
      await reload(); toast(id ? 'Order saved' : 'Order added');
    },
    monthly: async () => { await db.put('monthly_costs', { client_id: cid, month: S.month + '-01', ads: +v.ads, fees: +v.fees }, 'client_id,month'); await reload(); toast('Costs saved'); },
    member: async () => { await db.add('members', { client_id: cid, name: v.name, email: v.email.trim().toLowerCase(), role: v.role }); await reload(); toast('Person added'); },
    split: async () => { if (S.profit_split.reduce((s, p) => s + +p.pct, 0) + +v.pct > 100) throw Error('The shares would add up to more than 100%.'); await db.add('profit_split', { client_id: cid, name: v.name, pct: +v.pct }); await reload(); toast('Share added'); },
    client: async () => { const id = ok(await sb.rpc('create_client', { p_name: v.name, p_slug: v.slug, p_brands: v.brands.split(',').map(x => x.trim()).filter(Boolean) })); S.clients = await db.clients(); await pick(id); toast('Client added'); },
    pass: async () => { const r = await sb.auth.updateUser({ password: v.password }); if (r.error) throw Error(r.error.message); f.reset(); toast('Password changed'); }
  };
  run(F[f.dataset.form]).finally(() => { if (btn.isConnected) btn.disabled = false; });
});
/* new leads appear by themselves while nobody is typing */
setInterval(() => { if (S && db && !db.demo && !S.open && S.view !== 'team' && document.visibilityState === 'visible' && !/INPUT|SELECT|TEXTAREA/.test(document.activeElement?.tagName)) reload().catch(() => {}); }, 30000);

(async () => {
  try { sb = supabase.createClient(URL_, KEY); if (location.hash === '#demo') return start(sample()); const { data } = await sb.auth.getSession(); data.session ? await start(live, data.session.user.id) : signIn(); }
  catch (e) { console.error(e); signIn('The tracker could not load your data. Please sign in again.'); }
})();
