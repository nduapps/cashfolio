/* CashFolio cloud layer (Phase 2). Built into cloud.bundle.js with esbuild.
   Uses Firebase Authentication and Cloud Firestore on the free Spark plan. */
import { initializeApp } from 'firebase/app';
import { getAuth, onAuthStateChanged, GoogleAuthProvider, signInWithPopup, signInWithEmailAndPassword,
  createUserWithEmailAndPassword, sendPasswordResetEmail, updateProfile, signOut, deleteUser } from 'firebase/auth';
import { initializeFirestore, persistentLocalCache, persistentMultipleTabManager, collection, doc, query, where,
  onSnapshot, writeBatch, getDoc, getDocs, setDoc, updateDoc, deleteDoc, serverTimestamp, orderBy, limit,
  Timestamp, deleteField, arrayUnion, arrayRemove, terminate, clearIndexedDbPersistence } from 'firebase/firestore';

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
    snap.docChanges().forEach(ch => {
      const id = ch.doc.id;
      if (ch.type === 'removed') { if (itemSubs[id]) { itemSubs[id](); delete itemSubs[id]; } emit('bookRemoved', id); }
      // Wait until Firebase has really stored a new book before listening to its entries;
      // listening earlier is refused because the security rules cannot see the book yet.
      else if (!itemSubs[id] && !ch.doc.metadata.hasPendingWrites) subItems(id);
    });
    emit('books', snap.docs.map(d => Object.assign({}, d.data(), { id: d.id })));
    mark('books', snap.metadata);
  }, fail);
}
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
const logData = text => ({ at: serverTimestamp(), uid: user.uid, name: meName(), text: String(text).slice(0, 300) });
const BOOK_FIELDS = ['name', 'currency', 'mode', 'vehicles', 'cats', 'budget', 'catBudgets', 'approval', 'archived', 'tpl', 'created', 'goal'];

function bookData(book) {
  const f = {};
  BOOK_FIELDS.forEach(k => { if (book[k] !== undefined) f[k] = clean(book[k]); });
  f.upd = Date.now();
  return f;
}
function itemData(b, o) {
  const d = clean(o);
  delete d.receiptData;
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

  // a new book in the cloud, or a phone-only book moved to the cloud
  async uploadBook(book, children, receipts, text) {
    const b = book.id, bd = bookData(book);
    bd.owner = user.uid; bd.members = { [user.uid]: 'owner' }; bd.memberUids = [user.uid]; bd.names = { [user.uid]: meName() };
    await setDoc(doc(db, 'books', b), bd);
    for (let i = 0; i < children.length; i += 200) {
      const batch = writeBatch(db);
      children.slice(i, i + 200).forEach(o => { const d = itemData(b, o); d.by = user.uid; d.byName = meName(); batch.set(doc(db, 'books', b, 'items', o.id), d); });
      await batch.commit();
    }
    for (const r of (receipts || [])) await setDoc(doc(db, 'books', b, 'receipts', r.id), { data: r.data, by: user.uid, at: Date.now() });
    if (text) await setDoc(logRef(b), logData(text));
  },
  saveItems(b, list, text) {
    const batch = writeBatch(db);
    list.forEach(o => batch.set(doc(db, 'books', b, 'items', o.id), itemData(b, o)));
    if (text) batch.set(logRef(b), logData(text));
    return batch.commit().catch(fail);
  },
  deleteItems(b, ids, receiptIds, text) {
    const batch = writeBatch(db);
    ids.forEach(id => batch.delete(doc(db, 'books', b, 'items', id)));
    (receiptIds || []).forEach(id => batch.delete(doc(db, 'books', b, 'receipts', id)));
    if (text) batch.set(logRef(b), logData(text));
    return batch.commit().catch(fail);
  },
  saveBook(book, text) {
    const batch = writeBatch(db);
    batch.update(doc(db, 'books', book.id), bookData(book));
    if (text) batch.set(logRef(book.id), logData(text));
    return batch.commit().catch(fail);
  },
  async deleteBook(b) {
    for (const sub of ['items', 'receipts', 'log']) {
      const s = await getDocs(collection(db, 'books', b, sub));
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
    await setDoc(doc(db, 'invites', code), { book: b, bookName, role, by: user.uid, byName: meName(), expires: Timestamp.fromMillis(Date.now() + 7 * 864e5), created: serverTimestamp() });
    return code;
  },
  async getInvite(code) {
    const s = await getDoc(doc(db, 'invites', code));
    if (!s.exists()) return null;
    const d = s.data();
    return { code, book: d.book, bookName: d.bookName, role: d.role, byName: d.byName, expired: d.expires.toMillis() < Date.now() };
  },
  async joinBook(inv) {
    await updateDoc(doc(db, 'books', inv.book), { ['members.' + user.uid]: inv.role, memberUids: arrayUnion(user.uid), ['names.' + user.uid]: meName(), joinCode: inv.code, upd: Date.now() });
  },
  logJoin: (b, text) => setDoc(logRef(b), logData(text)).catch(fail),
  setRole(b, uid, role, text) {
    const batch = writeBatch(db);
    batch.update(doc(db, 'books', b), { ['members.' + uid]: role, upd: Date.now() });
    if (text) batch.set(logRef(b), logData(text));
    return batch.commit().catch(fail);
  },
  removeMember(b, uid, text) {
    const batch = writeBatch(db);
    if (text) batch.set(logRef(b), logData(text));
    batch.update(doc(db, 'books', b), { ['members.' + uid]: deleteField(), ['names.' + uid]: deleteField(), memberUids: arrayRemove(uid), upd: Date.now() });
    return batch.commit();
  },

  // receipts (compressed photos, stored in Firestore)
  saveReceipt: (b, id, data) => setDoc(doc(db, 'books', b, 'receipts', id), { data, by: user.uid, at: Date.now() }).catch(fail),
  deleteReceipt: (b, id) => deleteDoc(doc(db, 'books', b, 'receipts', id)).catch(fail),
  async getReceipt(b, id) { const s = await getDoc(doc(db, 'books', b, 'receipts', id)); return s.exists() ? s.data().data : null; },

  async getLog(b) {
    const s = await getDocs(query(collection(db, 'books', b, 'log'), orderBy('at', 'desc'), limit(100)));
    return s.docs.map(d => { const x = d.data(); return { text: x.text, name: x.name, at: x.at ? x.at.toMillis() : Date.now() }; });
  }
};
window.dispatchEvent(new Event('cloud-ready'));
