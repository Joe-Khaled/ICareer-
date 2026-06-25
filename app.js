/* MediHistory — shared demo store (localStorage) + UI helpers.
   Wires the PRD flows: registration -> OTP -> QR (patient) / license+approval (doctor)
   -> QR scan + PIN -> history view + immutable record creation. Admin approves doctors. */

var Store = {
  _get: function (k, d) { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } },
  _set: function (k, v) { localStorage.setItem(k, JSON.stringify(v)); },

  users: function () { return this._get('mh_users', []); },
  saveUsers: function (u) { this._set('mh_users', u); },
  findByEmail: function (email) {
    return this.users().filter(function (u) { return u.email === email; })[0] || null;
  },
  findByNationalId: function (nid) {
    return this.users().filter(function (u) { return u.nationalId === nid; })[0] || null;
  },
  findById: function (id) {
    return this.users().filter(function (u) { return u.id === id; })[0] || null;
  },
  addUser: function (u) {
    u.id = 'u' + (Date.now() % 1000000) + Math.floor(Math.random() * 999);
    u.createdAt = Date.now();
    var list = this.users(); list.push(u); this.saveUsers(list);
    return u;
  },
  updateUser: function (u) {
    var list = this.users().map(function (x) { return x.id === u.id ? u : x; });
    this.saveUsers(list);
  },
  patients: function () { return this.users().filter(function (u) { return u.role === 'patient'; }); },
  pendingDoctors: function () {
    return this.users().filter(function (u) { return u.role === 'doctor' && u.status === 'pending'; });
  },

  records: function (patientId) { return this._get('mh_rec_' + patientId, []); },
  addRecord: function (patientId, rec) {
    var list = this.records(patientId); list.push(rec); this._set('mh_rec_' + patientId, list);
  },

  /* session: who is logged in + (for doctors) which patient is currently unlocked */
  session: function () { return this._get('mh_session', null); },
  setSession: function (s) { this._set('mh_session', s); },
  logout: function () { localStorage.removeItem('mh_session'); }
};

/* ---- UI helpers ---- */
function $(s, el) { return (el || document).querySelector(s); }
function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
    return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c];
  });
}
function go(url) { window.location.href = url; }

/* top bar with role + logout, injected into <div id="top"></div> */
function topbar() {
  var host = document.getElementById('top'); if (!host) return;
  var s = Store.session();
  var right = '';
  if (s) {
    var u = Store.findById(s.userId);
    var roleLabel = s.role.charAt(0).toUpperCase() + s.role.slice(1);
    right = '<div class="right"><span class="role">' + esc(roleLabel) +
      (u ? ' · ' + esc(u.name) : '') + '</span>' +
      '<a href="#" onclick="Store.logout();go(\'index.html\');return false;">Log out</a></div>';
  } else {
    right = '<div class="right"><a href="index.html">Home</a></div>';
  }
  host.outerHTML =
    '<div class="topbar"><div class="brand"><div class="logo">✚</div><h1>MediHistory</h1></div>' +
    right + '</div>';
}

/* draws a deterministic pseudo-QR from a token onto a canvas (no external libs) */
function drawQR(canvas, token) {
  var n = 21, cell = 8, pad = 0, ctx = canvas.getContext('2d');
  canvas.width = canvas.height = n * cell;
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#0f172a';
  // simple hash from token
  var seed = 0; for (var i = 0; i < token.length; i++) seed = (seed * 31 + token.charCodeAt(i)) >>> 0;
  function rnd() { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; }
  for (var y = 0; y < n; y++) for (var x = 0; x < n; x++) {
    if (rnd() > 0.5) ctx.fillRect(x * cell + pad, y * cell + pad, cell, cell);
  }
  // finder squares (corners) to look QR-like
  function finder(ox, oy) {
    ctx.fillStyle = '#0f172a'; ctx.fillRect(ox * cell, oy * cell, 7 * cell, 7 * cell);
    ctx.fillStyle = '#fff'; ctx.fillRect((ox + 1) * cell, (oy + 1) * cell, 5 * cell, 5 * cell);
    ctx.fillStyle = '#0f172a'; ctx.fillRect((ox + 2) * cell, (oy + 2) * cell, 3 * cell, 3 * cell);
  }
  finder(0, 0); finder(n - 7, 0); finder(0, n - 7);
}

/* requires a session of a given role, else redirects to landing */
function requireRole(role) {
  var s = Store.session();
  if (!s || s.role !== role) { go('index.html'); return null; }
  return s;
}

document.addEventListener('DOMContentLoaded', topbar);
