import { getApp, getApps, initializeApp } from 'firebase/app'
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'firebase/auth'
import { getFirestore, doc, getDoc, writeBatch } from 'firebase/firestore'
import { splitChunks } from './storage'

const firebaseConfig = {
  apiKey: 'AIzaSyBxV-rLc-Wf9R2pv1zGlklzJFBIkhFLHzk',
  authDomain: 'eventmanagerdavidtbilisi.firebaseapp.com',
  projectId: 'eventmanagerdavidtbilisi',
  storageBucket: 'eventmanagerdavidtbilisi.firebasestorage.app',
  messagingSenderId: '377277020601',
  appId: '1:377277020601:web:e24e2cd745eab8f605de68',
}

const app = getApps().length ? getApp() : initializeApp(firebaseConfig)
const auth = getAuth(app)
const db = getFirestore(app)
const provider = new GoogleAuthProvider()
provider.setCustomParameters({ prompt: 'select_account' })

export function signInWithGoogle() {
  return signInWithPopup(auth, provider)
}

export function signOutUser() {
  return signOut(auth)
}

export function onAuthUserChanged(callback) {
  return onAuthStateChanged(auth, callback)
}

export function getCurrentUser() {
  return auth.currentUser
}

export function getFirestoreDb() {
  return db
}

// Firestore caps a document at 1 MiB, and uploaded pictures make deckImages bigger than that.
// Values are split across `key`, `key#1`, ...; 300k chars stay under 1 MiB even at 3 bytes per char.
const CHUNK_CHARS = 300000

export async function saveUserData(key, value) {
  const user = auth.currentUser
  if (!user) return
  const parts = splitChunks(JSON.stringify(value || {}), CHUNK_CHARS)
  const batch = writeBatch(db)
  parts.forEach((v, i) => {
    batch.set(doc(db, 'users', user.uid, 'data', i ? `${key}#${i}` : key), i ? { v } : { v, parts: parts.length })
  })
  await batch.commit()
}

export async function loadUserData(key) {
  const user = auth.currentUser
  if (!user) return null

  // Errors propagate: a failed read must abort the sync, or the merge would overwrite cloud data with local.
  const snap = await getDoc(doc(db, 'users', user.uid, 'data', key))
  if (!snap.exists()) return null
  const { v, parts = 1 } = snap.data()
  const rest = await Promise.all(
    Array.from({ length: parts - 1 }, (_, i) => getDoc(doc(db, 'users', user.uid, 'data', `${key}#${i + 1}`))),
  )
  return JSON.parse(v + rest.map((s) => s.data().v).join(''))
}
