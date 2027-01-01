/* CashFolio cloud layer (Phase 2). Built into cloud.bundle.js with esbuild.
   Uses Firebase Authentication and Cloud Firestore on the free Spark plan. */
import { initializeApp } from 'firebase/app';
import { getAuth, onAuthStateChanged, GoogleAuthProvider, EmailAuthProvider, reauthenticateWithPopup, reauthenticateWithCredential, signInWithPopup, signInWithEmailAndPassword,
  createUserWithEmailAndPassword, sendPasswordResetEmail, updateProfile, signOut, deleteUser } from 'firebase/auth';
import { initializeFirestore, persistentLocalCache, persistentMultipleTabManager, collection, doc, query, where,
  onSnapshot, writeBatch, getDoc, getDocs, getDocsFromServer, setDoc, updateDoc, deleteDoc, serverTimestamp, orderBy, limit,
  Timestamp, deleteField, arrayUnion, arrayRemove, increment, waitForPendingWrites, terminate, clearIndexedDbPersistence } from 'firebase/firestore';

const app = initializeApp(window.FIREBASE_CONFIG);
const auth = getAuth(app);
const db = initializeFirestore(app, { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) });

let user = null, authKnown = false, lastAuth = null, unsubBooks = null;
const itemSubs = {}, pending = new Set(), listeners = new Set();
const emit = (type, data) => listeners.forEach(f => { try { f(type, data); } catch (e) { console.error(e); } });
const clean = o => JSON.parse(JSON.stringify(o));
const meName = () => user ? (user.displayName || (user.email || '').split('@')[0] || 'Member') : '';
const info = u => u ? { uid: u.uid, name: meName(), email: u.email || '' } : null;
const fail = e => emit('error', e);
// A write goes into a queue on this phone first. Firestore answers "unavailable" only when the phone could not store it
// there (it is full), so nothing was kept: the app is told with false. Every other refusal is reported as usual.
const kept = p => p.then(() => true, e => { if (e && e.code === 'unavailable') return false; fail(e); return true; });

onAuthStateChanged(auth, u => {
  user = u; authKnown = true; stopAll();
  lastAuth = info(u); emit('auth', lastAuth);
  if (u) startBooks();
});
function stopAll() {
  if (unsubBooks) { unsubBooks(); unsubBooks = null; }
  for (const k in itemSubs) { itemSubs[k](); delete itemSubs[k]; }
  pending.clear();
}
function mark(key, meta) {
  if (meta.hasPendingWrites) pending.add(key); else pending.delete(key);
  emit('sync', { pending: pending.size > 0 });
}
function startBooks() {
  const q = query(collection(db, 'books'), where('memberUids', 'array-contains', user.uid));
  unsubBooks = onSnapshot(q, { includeMetadataChanges: true }, snap => {
    // metadata changes are included, so a book created on this phone is listened to as soon as it is really stored
    snap.docChanges({ includeMetadataChanges: true }).forEach(ch => {
      const id = ch.doc.id, x = ch.doc.data();
      if (ch.type === 'removed') { if (itemSubs[id]) { itemSubs[id](); delete itemSubs[id]; } emit('bookRemoved', id); }
      // Wait until Firebase has really stored a new book before listening to its entries;
      // listening earlier is refused because the security rules cannot see the book yet.
      else if (!itemSubs[id] && !ch.doc.metadata.hasPendingWrites && (!x.moving || Date.now() - (x.upd || 0) > 864e5)) subItems(id);
      // a code written into the book by an older version is cancelled and cleared by the owner's phone
      if (ch.type !== 'removed' && x.joinCode && x.owner === user.uid && !snap.metadata.fromCache && !ch.doc.metadata.hasPendingWrites) spent(id, x.joinCode);
    });
    snap.docs.forEach(d => { names[d.id] = (d.data().names || {})[user.uid]; });
    emit('books', snap.docs.map(d => Object.assign({}, d.data(), { id: d.id })));
    mark('books', snap.metadata);
  }, fail);
}
const cleared = new Set();
function spent(b, code) {
  if (cleared.has(b + code)) return; cleared.add(b + code);
  const batch = writeBatch(db);
  batch.update(doc(db, 'books', b), { joinCode: deleteField() });
  batch.delete(doc(db, 'invites', code));
  batch.commit().catch(() => updateDoc(doc(db, 'books', b), { joinCode: deleteField() }).catch(() => { }));
}
const names = {};
const retries = {};
function subItems(b) {
  itemSubs[b] = onSnapshot(collection(db, 'books', b, 'items'), { includeMetadataChanges: true }, snap => {
    retries[b] = 0;
    const up = [], rm = [];
    snap.docChanges().forEach(ch => {
      if (ch.type === 'removed') rm.push(ch.doc.id);
      else up.push(Object.assign({}, ch.doc.data(), { id: ch.doc.id, book: b }));
    });
    if (up.length || rm.length) emit('items', { book: b, up, rm });
    mark('i:' + b, snap.metadata);
  }, err => {
    // The listener stops after an error. Try again quietly a few times (a book that was just
    // created or joined can take a moment to reach the server) before telling the user.
    delete itemSubs[b];
    const n = retries[b] = (retries[b] || 0) + 1;
    if (err && err.code === 'permission-denied' && n <= 5) setTimeout(() => { if (user && !itemSubs[b]) subItems(b); }, 1500 * n);
    else fail(err);
  });
}
const logRef = b => doc(collection(db, 'books', b, 'log'));
const logData = (text, b) => ({ at: serverTimestamp(), uid: user.uid, name: names[b] || meName(), text: String(text).slice(0, 300) });
// everything the app stores on an entry, vehicle, reminder or recurring entry; anything else stays on the phone
const ITEM_FIELDS = ['id', 'kind', 'book', 'by', 'byName', 'upd', 'ts', 'status', 'dir', 'amt', 'date', 'time', 'note', 'cat', 'pm', 'pp', 'veh', 'odo', 'qty', 'svc', 'hasReceipt', 'xfer', 'xbook', 'rid', 'bf', 'imp',
  'name', 'plate', 'unit', 'start', 'sd', 'reads', 'title', 'dueDate', 'dueKm', 'everyKm', 'everyMonths', 'every', 'next', 'day', 'paused'];
const BOOK_FIELDS = ['name', 'currency', 'mode', 'vehicles', 'cats', 'budget', 'catBudgets', 'approval', 'archived', 'tpl', 'created', 'goal'];

function bookData(book) {
  const f = {};
  BOOK_FIELDS.forEach(k => { if (book[k] !== undefined) f[k] = clean(book[k]); });
  f.upd = Date.now();
  return f;
}
function itemData(b, o) {
  const d = clean(o);
  for (const k in d) if (!ITEM_FIELDS.includes(k)) delete d[k];
  d.book = b;
  d.by = d.by || user.uid;
  d.byName = d.byName || meName();
  return d;
}

window.Cloud = {
  on(f) { listeners.add(f); if (authKnown) f('auth', lastAuth); },
  me: () => lastAuth,

  google: () => signInWithPopup(auth, new GoogleAuthProvider()),
  emailIn: (e, p) => signInWithEmailAndPassword(auth, e, p),
  async emailUp(name, e, p) {
    const c = await createUserWithEmailAndPassword(auth, e, p);
    await updateProfile(c.user, { displayName: name });
    user = c.user; lastAuth = info(c.user); emit('auth', lastAuth);
  },
  reset: e => sendPasswordResetEmail(auth, e),
  hasPassword: () => !!auth.currentUser && auth.currentUser.providerData.some(p => p.providerId === 'password'),
  // signs the same person in again, which Firebase needs before it deletes an account
  fresh(pw) {
    const u = auth.currentUser;
    if (pw != null) return reauthenticateWithCredential(u, EmailAuthProvider.credential(u.email, pw));
    const g = new GoogleAuthProvider(); if (u.email) g.setCustomParameters({ login_hint: u.email });
    return reauthenticateWithPopup(u, g);
  },
  // true when nothing on this phone is still waiting to reach the cloud
  async allSent(ms) {
    let tm;
    const r = await Promise.race([waitForPendingWrites(db).then(() => true, () => false), new Promise(r => { tm = setTimeout(() => r(false), ms); })]);
    clearTimeout(tm);
    return r;
  },
  async signOut() {
    stopAll();
    await signOut(auth);
    try { await terminate(db); await clearIndexedDbPersistence(db); } catch (e) { }
  },

  // Delete the account: the user's own books, their place in shared books, then the sign-in itself.
  async deleteAccount(ownedIds, sharedIds, leftText) {
    for (const b of ownedIds) await this.deleteBook(b);
    for (const b of sharedIds) await this.removeMember(b, user.uid, leftText);
    stopAll();
    await deleteUser(auth.currentUser);
    try { await terminate(db); await clearIndexedDbPersistence(db); } catch (e) { }
  },

  // a new, empty book in the cloud
  async uploadBook(book, text) {
    const b = book.id, bd = bookData(book);
    bd.owner = user.uid; bd.members = { [user.uid]: 'owner' }; bd.memberUids = [user.uid]; bd.names = { [user.uid]: meName() };
    await setDoc(doc(db, 'books', b), bd);
    if (text) await setDoc(logRef(b), logData(text, b));
  },
  // A phone-only book moved to the cloud, in steps that can be repeated. The book carries "moving" until finishMove,
  // and phones leave it out of sight until then, so nobody ever sees part of a book as if it were the whole.
  async startMove(book) {
    const b = book.id, ref = doc(db, 'books', b), bd = bookData(book);
    bd.owner = user.uid; bd.members = { [user.uid]: 'owner' }; bd.memberUids = [user.uid]; bd.names = { [user.uid]: meName() }; bd.moving = true;
    // never write over a book that has already arrived (reading a book that does not exist is refused, which is fine)
    const old = await getDoc(ref).catch(e => { if (e && e.code === 'permission-denied') return null; throw e; });
    if (old && old.exists() && !old.data().moving) return null;
    await setDoc(ref, bd);
    const s = await getDocs(collection(db, 'books', b, 'items'));
    return s.docs.map(d => d.id);
  },
  async moveItems(b, children, receipts, gone, alive) {
    for (let i = 0; i < children.length; i += 200) {
      const batch = writeBatch(db);
      children.slice(i, i + 200).forEach(o => { const d = itemData(b, o); d.by = user.uid; d.byName = meName(); batch.set(doc(db, 'books', b, 'items', o.id), d); });
      await batch.commit();
      if (!alive()) return;
    }
    for (const r of receipts) { await setDoc(doc(db, 'books', b, 'receipts', r.id), { data: r.data, by: user.uid, at: Date.now() }); if (!alive()) return; }
    for (let i = 0; i < gone.length; i += 200) {
      const batch = writeBatch(db);
      gone.slice(i, i + 200).forEach(id => batch.delete(doc(db, 'books', b, 'items', id)));
      await batch.commit();
      if (!alive()) return;
    }
  },
  async finishMove(b, text) {
    const batch = writeBatch(db);
    batch.update(doc(db, 'books', b), { moving: deleteField(), upd: Date.now() });
    if (text) batch.set(logRef(b), logData(text, b));
    await batch.commit();
  },
  // the ids of the entries the cloud itself holds for a book (not this phone's copy)
  async serverIds(b) { return (await getDocsFromServer(collection(db, 'books', b, 'items'))).docs.map(d => d.id); },
  saveItems(b, list, text) {
    const batch = writeBatch(db);
    list.forEach(o => batch.set(doc(db, 'books', b, 'items', o.id), itemData(b, o)));
    if (text) batch.set(logRef(b), logData(text, b));
    return kept(batch.commit());
  },
  deleteItems(b, ids, receiptIds, text) {
    const batch = writeBatch(db);
    ids.forEach(id => batch.delete(doc(db, 'books', b, 'items', id)));
    (receiptIds || []).forEach(id => batch.delete(doc(db, 'books', b, 'receipts', id)));
    if (text) batch.set(logRef(b), logData(text, b));
    return kept(batch.commit());
  },
  saveBook(book, text) {
    const batch = writeBatch(db);
    batch.update(doc(db, 'books', book.id), bookData(book));
    if (text) batch.set(logRef(book.id), logData(text, book.id));
    return kept(batch.commit());
  },
  async deleteBook(b) {
    for (const sub of ['items', 'receipts', 'log', 'joins']) {
      let s;
      try { s = await getDocsFromServer(collection(db, 'books', b, sub)); } catch (e) { if (sub === 'joins') continue; throw e; }
      for (let i = 0; i < s.docs.length; i += 400) {
        const batch = writeBatch(db);
        s.docs.slice(i, i + 400).forEach(d => batch.delete(d.ref));
        await batch.commit();
      }
    }
    await deleteDoc(doc(db, 'books', b));
  },

  // sharing
  async createInvite(b, bookName, role) {
    const a = new Uint8Array(14); crypto.getRandomValues(a);
    const code = [...a].map(x => 'abcdefghjkmnpqrstuvwxyz23456789'[x % 31]).join('');
    // epoch ties the link to the book as it is now: removing a member raises the book's number, which cancels every open link
    const bk = await getDoc(doc(db, 'books', b));
    await setDoc(doc(db, 'invites', code), { book: b, bookName, role, epoch: (bk.data() || {}).invEpoch || 0, by: user.uid, byName: meName(), expires: Timestamp.fromMillis(Date.now() + 7 * 864e5), created: serverTimestamp() });
    return code;
  },
  async getInvite(code) {
    const s = await getDoc(doc(db, 'invites', code));
    if (!s.exists()) return null;
    const d = s.data();
    return { code, used: !!d.usedBy, book: d.book, bookName: d.bookName, role: d.role, byName: d.byName, expired: d.expires.toMillis() < Date.now() };
  },
  async joinBook(inv) {
    const ref = doc(db, 'books', inv.book), me = { ['members.' + user.uid]: inv.role, memberUids: arrayUnion(user.uid), ['names.' + user.uid]: meName(), upd: Date.now() };
    // the link is used up in the same step, and its code goes where only the security rules can read it
    const batch = writeBatch(db);
    batch.set(doc(db, 'books', inv.book, 'joins', user.uid), { code: inv.code, at: serverTimestamp() });
    batch.update(doc(db, 'invites', inv.code), { usedBy: user.uid, usedAt: serverTimestamp() });
    batch.update(ref, me);
    try { await batch.commit(); }
    catch (e) { if (!e || e.code !== 'permission-denied') throw e; await updateDoc(ref, Object.assign(me, { joinCode: inv.code })); } // security rules from before 4.21.0
    names[inv.book] = meName();
  },
  logJoin: (b, text) => setDoc(logRef(b), logData(text, b)).catch(fail),
  setRole(b, uid, role, text) {
    const batch = writeBatch(db);
    batch.update(doc(db, 'books', b), { ['members.' + uid]: role, upd: Date.now() });
    if (text) batch.set(logRef(b), logData(text, b));
    return batch.commit().catch(fail);
  },
  removeMember(b, uid, text) {
    const batch = writeBatch(db);
    if (text) batch.set(logRef(b), logData(text, b));
    batch.update(doc(db, 'books', b), { ['members.' + uid]: deleteField(), ['names.' + uid]: deleteField(), memberUids: arrayRemove(uid), upd: Date.now(), ...(uid === user.uid ? {} : { invEpoch: increment(1) }) });
    return batch.commit();
  },

  // receipts (compressed photos, stored in Firestore)
  saveReceipt: (b, id, data) => kept(setDoc(doc(db, 'books', b, 'receipts', id), { data, by: user.uid, at: Date.now() })),
  deleteReceipt: (b, id) => deleteDoc(doc(db, 'books', b, 'receipts', id)).catch(fail),
  async getReceipt(b, id) { const s = await getDoc(doc(db, 'books', b, 'receipts', id)); return s.exists() ? s.data().data : null; },

  async getLog(b) {
    const s = await getDocs(query(collection(db, 'books', b, 'log'), orderBy('at', 'desc'), limit(100)));
    return s.docs.map(d => { const x = d.data(); return { text: x.text, name: x.name, uid: x.uid, at: x.at ? x.at.toMillis() : Date.now() }; });
  }
};
window.dispatchEvent(new Event('cloud-ready'));
