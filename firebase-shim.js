/* Connects the Clearance Tracker to Firebase Firestore so everyone sees the same live data.
   1) Paste your firebaseConfig below.  2) Keep this file next to index.html. */
(function () {
  'use strict';

  // // Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyDfkBZhExtEGbp6mLu6KtLNr5P_hvZT0B4",
  authDomain: "hr-clearance-tracker.firebaseapp.com",
  projectId: "hr-clearance-tracker",
  storageBucket: "hr-clearance-tracker.firebasestorage.app",
  messagingSenderId: "302367525374",
  appId: "1:302367525374:web:021ea497dac590106dd8af"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
  };
  // ============================================================================================

  firebase.initializeApp(firebaseConfig);
  const fs = firebase.firestore();

  // Turn {rows:{KEY:{st:{hr:{s:'2026-01-01'}}}}} into field paths so updates MERGE instead of replacing.
  function flatten(obj, path, out) {
    Object.keys(obj).forEach(function (k) {
      const v = obj[k];
      if (v === undefined) return;
      const p = path.concat(k);
      if (v && typeof v === 'object' && !Array.isArray(v) && Object.keys(v).length) flatten(v, p, out);
      else out.push([p, v]);
    });
    return out;
  }

  function wrapDoc(ref) {
    return {
      get: function () { return ref.get(); },
      set: function (data) { return ref.set(data); },
      update: function (data) {
        const args = [];
        flatten(data, [], []).forEach(function (pv) {
          args.push(new firebase.firestore.FieldPath(...pv[0]), pv[1]);
        });
        return ref.update(...args);
      },
      onSnapshot: function (ok, err) { return ref.onSnapshot(ok, err); }
    };
  }

  const db = {
    doc: function (path) { return wrapDoc(fs.doc(path)); },
    collection: function (name) {
      const c = fs.collection(name);
      return { onSnapshot: function (ok, err) { return c.onSnapshot({ includeMetadataChanges: true }, ok, err); } };
    }
  };

  // No login: each browser just gets a random ID so "last edited" can be tracked.
  const user = {
    id: async function () {
      let id = null;
      try { id = localStorage.getItem('dbl_uid'); } catch (e) {}
      if (!id) {
        id = 'u' + Math.random().toString(36).slice(2, 10);
        try { localStorage.setItem('dbl_uid', id); } catch (e) {}
      }
      return id;
    },
    can: async function () { return true; }
  };

  const downloads = {
    save: async function (o) {
      const blob = new Blob([o.data], { type: 'application/octet-stream' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = o.filename;
      document.body.appendChild(a);
      a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
    }
  };

  window.claude = { use: async function (n) { return { db: db, user: user, downloads: downloads }[n]; } };
})();
