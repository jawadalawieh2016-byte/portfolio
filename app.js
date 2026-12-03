/* ==========================================================================
   Jawad — portfolio scolaire
   Tout ce qui fait fonctionner la page est ici.

   Enregistrement :
   - les journées : localStorage (petit, très rapide)
   - les photos    : IndexedDB (beaucoup plus de place), sinon localStorage
   - secours       : le bouton « Télécharger ma sauvegarde » écrit un fichier
                     JSON que tu peux garder sur ta clé USB et recharger
                     ensuite, sans internet.
   ========================================================================== */
(function () {
  "use strict";

  var PASS = "shawarma";        // <-- le mot de passe
  var SESSION_KEY = "portfolio-unlocked";

  var ENTRIES_KEY = "portfolio-entries-v1";
  var PHOTOS_KEY = "portfolio-photos-v1";      // secours si IndexedDB manque
  var BACKUP_FILE = "sauvegarde-portfolio.json";

  var DB_NAME = "portfolio-db";
  var DB_STORE = "photos";
  var DB_VERSION = 1;

  var gate = document.getElementById("gate");
  var gateCard = document.getElementById("gateCard");
  var gateForm = document.getElementById("gateForm");
  var gateInput = document.getElementById("gateInput");
  var gateError = document.getElementById("gateError");
  var page = document.getElementById("page");
  var lockBtn = document.getElementById("lockBtn");
  var lightbox = document.getElementById("lightbox");
  var lightboxImg = document.getElementById("lightboxImg");

  /* ------------------------------------------------------------------
     Apparition au défilement
     ------------------------------------------------------------------ */
  var io = null;
  if ("IntersectionObserver" in window) {
    io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("in");
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
  }

  function revealCheck() {
    var items = document.querySelectorAll(".reveal:not(.in)");
    Array.prototype.forEach.call(items, function (el) {
      if (!io) { el.classList.add("in"); return; }
      io.observe(el);
    });
  }

  function showNow(el) {
    el.classList.add("in");
  }

  /* ------------------------------------------------------------------
     Mot de passe
     ------------------------------------------------------------------ */
  function showPage(instant) {
    gate.classList.add("is-open");
    document.body.classList.remove("locked");
    page.classList.add("is-visible");
    page.removeAttribute("aria-hidden");
    window.setTimeout(function () {
      if (gate.classList.contains("is-open")) gate.setAttribute("hidden", "");
    }, instant ? 0 : 460);
    revealCheck();
  }

  function showGate() {
    gate.removeAttribute("hidden");
    gate.classList.remove("is-open");
    document.body.classList.add("locked");
    page.classList.remove("is-visible");
    page.setAttribute("aria-hidden", "true");
    gateError.textContent = "";
    gateInput.value = "";
    window.setTimeout(function () { gateInput.focus(); }, 60);
    try { sessionStorage.removeItem(SESSION_KEY); } catch (e) {}
  }

  var wasUnlocked = false;
  try { wasUnlocked = sessionStorage.getItem(SESSION_KEY) === "1"; } catch (e) {}
  if (wasUnlocked) { showPage(true); } else { showGate(); }

  gateForm.addEventListener("submit", function (e) {
    e.preventDefault();
    if (gateInput.value.trim().toLowerCase() === PASS.toLowerCase()) {
      try { sessionStorage.setItem(SESSION_KEY, "1"); } catch (err) {}
      showPage(false);
    } else {
      gateError.textContent = "Mauvais mot de passe — réessaie.";
      gateCard.classList.remove("shake");
      void gateCard.offsetWidth;
      gateCard.classList.add("shake");
      gateInput.select();
    }
  });

  if (lockBtn) lockBtn.addEventListener("click", showGate);

  /* ------------------------------------------------------------------
     Petits outils
     ------------------------------------------------------------------ */
  var WEEKDAYS = ["dim.", "lun.", "mar.", "mer.", "jeu.", "ven.", "sam."];
  var MONTHS = ["janv.", "févr.", "mars", "avr.", "mai", "juin",
                "juil.", "août", "sept.", "oct.", "nov.", "déc."];

  function todayISO() {
    var d = new Date();
    var m = String(d.getMonth() + 1);
    var day = String(d.getDate());
    if (m.length < 2) m = "0" + m;
    if (day.length < 2) day = "0" + day;
    return d.getFullYear() + "-" + m + "-" + day;
  }

  function prettyDate(iso) {
    var p = String(iso || "").split("-");
    if (p.length !== 3) return String(iso || "");
    var d = new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
    if (isNaN(d.getTime())) return String(iso);
    return WEEKDAYS[d.getDay()] + " " + d.getDate() + " " +
           MONTHS[d.getMonth()] + " " + d.getFullYear();
  }

  function makeId() {
    return "x" + Date.now() + Math.random().toString(36).slice(2, 7);
  }

  function setMsg(el, text, kind) {
    el.textContent = text;
    el.className = "form-msg" + (kind ? " " + kind : "");
  }

  function plural(n, one, many) {
    return n + " " + (n === 1 ? one : many);
  }

  /* ------------------------------------------------------------------
     Enregistrement local
     ------------------------------------------------------------------ */
  var lsWorks = (function () {
    try {
      localStorage.setItem("__portfolio_test", "1");
      localStorage.removeItem("__portfolio_test");
      return true;
    } catch (e) {
      return false;
    }
  })();

  function lsGet(key) {
    if (!lsWorks) return null;
    try { return localStorage.getItem(key); } catch (e) { return null; }
  }

  function lsSet(key, value) {
    if (!lsWorks) return false;
    try { localStorage.setItem(key, value); return true; } catch (e) { return false; }
  }

  /* ------------------------------------------------------------------
     Ma journée
     ------------------------------------------------------------------ */
  var logEl = document.getElementById("log");
  var entryForm = document.getElementById("entryForm");
  var entryDate = document.getElementById("entryDate");
  var entryTitle = document.getElementById("entryTitle");
  var entryText = document.getElementById("entryText");
  var entryMsg = document.getElementById("entryMsg");

  var DEFAULT_ENTRIES = [
    {
      id: "seed-1",
      date: "2026-12-03",
      title: "Tout écrit noir sur blanc",
      text: "J'ai passé l'après-midi à monter cette page. Parti d'un fichier vide, arrivé à un portfolio — ça ressemble beaucoup à finir un projet à 23 h et à trouver encore un bug après."
    },
    {
      id: "seed-2",
      date: "2026-12-02",
      title: "La pluie et le chemin le plus long",
      text: "Il a plu tout le long du retour, alors j'ai pris le chemin le plus long sous les vitrines. Quatre photos, toutes grises. J'en ai gardé deux quand même. Les devoirs après le dîner, puis plus rien du tout : c'était le meilleur moment."
    },
    {
      id: "seed-3",
      date: "2026-12-01",
      title: "Un départ lent, un bon entraînement",
      text: "Réveillé en retard, couru après le bus, arrivé quand même. L'entraînement de l'après-midi était le meilleur depuis des semaines — tout s'est mis en place d'un coup. Rentré fatigué, mais bien fatigué."
    }
  ];

  function loadEntries() {
    var raw = lsGet(ENTRIES_KEY);
    if (raw === null) return DEFAULT_ENTRIES.slice();
    try {
      var list = JSON.parse(raw);
      return Array.isArray(list) ? list : [];
    } catch (e) {
      return DEFAULT_ENTRIES.slice();
    }
  }

  function saveEntries(list) {
    return lsSet(ENTRIES_KEY, JSON.stringify(list));
  }

  var entries = loadEntries();

  function renderEntries() {
    logEl.textContent = "";

    if (!entries.length) {
      var empty = document.createElement("p");
      empty.className = "log-empty";
      empty.textContent = "Aucune entrée pour l'instant. Écris ta journée dans la case au-dessus et elle apparaîtra ici.";
      logEl.appendChild(empty);
      return;
    }

    var sorted = entries.slice().sort(function (a, b) {
      if (a.date === b.date) return (b.created || 0) - (a.created || 0);
      return a.date < b.date ? 1 : -1;
    });

    sorted.forEach(function (item) {
      var article = document.createElement("article");
      article.className = "entry reveal";
      article.setAttribute("data-id", item.id);

      var time = document.createElement("time");
      time.setAttribute("datetime", item.date);
      time.textContent = prettyDate(item.date);

      var body = document.createElement("div");

      var h3 = document.createElement("h3");
      h3.textContent = item.title;

      var p = document.createElement("p");
      p.textContent = item.text;

      var del = document.createElement("button");
      del.type = "button";
      del.className = "entry-del";
      del.textContent = "Supprimer";
      del.title = "Supprimer cette entrée";
      del.addEventListener("click", function () {
        if (!window.confirm("Supprimer cette entrée ?")) return;
        entries = entries.filter(function (x) { return x.id !== item.id; });
        if (!saveEntries(entries)) {
          setMsg(entryMsg, "Impossible d'enregistrer — le navigateur ne donne pas d'espace. Pense à télécharger une sauvegarde.", "err");
        }
        markChanged();
        renderEntries();
      });

      body.appendChild(h3);
      body.appendChild(p);
      article.appendChild(time);
      article.appendChild(body);
      article.appendChild(del);
      logEl.appendChild(article);
      showNow(article);
    });
  }

  if (entryDate) entryDate.value = todayISO();

  entryForm.addEventListener("submit", function (e) {
    e.preventDefault();

    var title = entryTitle.value.trim();
    var text = entryText.value.trim();
    var date = entryDate.value || todayISO();

    if (!title && !text) {
      setMsg(entryMsg, "Écris d'abord un titre ou quelques mots.", "err");
      entryTitle.focus();
      return;
    }
    if (!title) title = "Ma journée";

    var item = {
      id: makeId(),
      date: date,
      title: title,
      text: text,
      created: Date.now()
    };

    entries.push(item);
    if (!saveEntries(entries)) {
      entries.pop();
      setMsg(entryMsg, "Impossible d'enregistrer — le navigateur ne donne pas d'espace. Supprime une ancienne entrée ou télécharge une sauvegarde.", "err");
      return;
    }

    markChanged();
    renderEntries();
    entryTitle.value = "";
    entryText.value = "";
    entryDate.value = todayISO();
    setMsg(entryMsg, "Enregistré dans ma journée.", "ok");
    entryTitle.focus();
  });

  /* ------------------------------------------------------------------
     Photos : IndexedDB d'abord (beaucoup de place), sinon localStorage
     ------------------------------------------------------------------ */
  var gallery = document.getElementById("gallery");
  var photoInput = document.getElementById("photoInput");
  var photoDrop = document.getElementById("photoDrop");
  var photoMsg = document.getElementById("photoMsg");

  var photos = [];
  var photoMode = "memory";      // "idb" | "local" | "memory"

  var dbPromise = null;

  function openDB() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise(function (resolve, reject) {
      if (!window.indexedDB) { reject(new Error("IndexedDB absent")); return; }

      var settled = false;
      function fail(err) {
        if (!settled) { settled = true; reject(err || new Error("IndexedDB indisponible")); }
      }
      function ok(db) {
        if (!settled) { settled = true; resolve(db); }
      }

      var req;
      try {
        req = window.indexedDB.open(DB_NAME, DB_VERSION);
      } catch (e) {
        fail(e);
        return;
      }

      req.onupgradeneeded = function () {
        var db = req.result;
        if (!db.objectStoreNames.contains(DB_STORE)) {
          db.createObjectStore(DB_STORE, { keyPath: "id" });
        }
      };
      req.onsuccess = function () { ok(req.result); };
      req.onerror = function () { fail(req.error); };
      req.onblocked = function () { fail(new Error("IndexedDB bloquée")); };
      window.setTimeout(function () { fail(new Error("IndexedDB ne répond pas")); }, 3000);
    });
    return dbPromise;
  }

  function photoAll() {
    return openDB().then(function (db) {
      return new Promise(function (resolve, reject) {
        var out = [];
        var tx = db.transaction(DB_STORE, "readonly");
        var req = tx.objectStore(DB_STORE).openCursor();
        req.onsuccess = function () {
          var cursor = req.result;
          if (!cursor) { resolve(out); return; }
          out.push(cursor.value);
          cursor.continue();
        };
        req.onerror = function () { reject(req.error); };
      });
    });
  }

  function photoPut(item) {
    return openDB().then(function (db) {
      return new Promise(function (resolve, reject) {
        var tx = db.transaction(DB_STORE, "readwrite");
        tx.objectStore(DB_STORE).put(item);
        tx.oncomplete = function () { resolve(true); };
        tx.onerror = function () { reject(tx.error); };
        tx.onabort = function () { reject(tx.error); };
      });
    });
  }

  function photoDelete(id) {
    return openDB().then(function (db) {
      return new Promise(function (resolve, reject) {
        var tx = db.transaction(DB_STORE, "readwrite");
        tx.objectStore(DB_STORE).delete(id);
        tx.oncomplete = function () { resolve(true); };
        tx.onerror = function () { reject(tx.error); };
        tx.onabort = function () { reject(tx.error); };
      });
    });
  }

  function photoClear() {
    return openDB().then(function (db) {
      return new Promise(function (resolve, reject) {
        var tx = db.transaction(DB_STORE, "readwrite");
        tx.objectStore(DB_STORE).clear();
        tx.oncomplete = function () { resolve(true); };
        tx.onerror = function () { reject(tx.error); };
        tx.onabort = function () { reject(tx.error); };
      });
    });
  }

  function savePhotosLocal() {
    if (!lsWorks) return false;
    try {
      localStorage.setItem(PHOTOS_KEY, JSON.stringify(photos));
      return true;
    } catch (e) {
      return false;
    }
  }

  function loadLocalPhotos() {
    var raw = lsGet(PHOTOS_KEY);
    var list = [];
    if (raw) {
      try {
        var parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) list = parsed;
      } catch (e) {}
    }
    return list;
  }

  function loadPhotos() {
    return photoAll().then(function (list) {
      photoMode = "idb";
      return list;
    }).catch(function () {
      photoMode = lsWorks ? "local" : "memory";
      return loadLocalPhotos();
    });
  }

  function rememberPhoto(item) {
    if (photoMode === "idb") {
      return photoPut(item).then(function () {
        return true;
      }).catch(function () {
        photoMode = "local";
        return savePhotosLocal();
      });
    }
    if (photoMode === "local") return Promise.resolve(savePhotosLocal());
    return Promise.resolve(false);
  }

  function forgetPhoto(id) {
    if (photoMode === "idb") return photoDelete(id).catch(function () {});
    if (photoMode === "local") savePhotosLocal();
    return Promise.resolve();
  }

  function replaceAllPhotos(list) {
    photos = list.slice();
    if (photoMode === "idb") {
      return photoClear().then(function () {
        return list.reduce(function (chain, item) {
          return chain.then(function () {
            return photoPut(item).catch(function () {});
          });
        }, Promise.resolve());
      }).catch(function () {
        return savePhotosLocal();
      });
    }
    return Promise.resolve(savePhotosLocal());
  }

  function openLightbox(src, alt) {
    lightboxImg.src = src;
    lightboxImg.alt = alt || "";
    lightbox.classList.add("is-open");
    lightbox.setAttribute("aria-hidden", "false");
  }

  function closeLightbox() {
    lightbox.classList.remove("is-open");
    lightbox.setAttribute("aria-hidden", "true");
    lightboxImg.removeAttribute("src");
  }

  lightbox.addEventListener("click", closeLightbox);
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") closeLightbox();
  });

  function renderPhotos() {
    gallery.textContent = "";

    if (!photos.length) {
      var empty = document.createElement("div");
      empty.className = "gallery-empty";
      var b = document.createElement("b");
      b.textContent = "Pas encore de photos";
      var span = document.createElement("span");
      span.textContent = "Utilise la case « Ajouter des photos » ci-dessous pour mettre ton voyage ici.";
      empty.appendChild(b);
      empty.appendChild(span);
      gallery.appendChild(empty);
      return;
    }

    photos.forEach(function (item) {
      var figure = document.createElement("figure");
      figure.className = "shot reveal";

      var img = document.createElement("img");
      img.src = item.src;
      img.alt = item.caption || "Photo du voyage";
      img.loading = "lazy";
      img.addEventListener("click", function () {
        openLightbox(item.src, item.caption);
      });

      var caption = document.createElement("figcaption");
      caption.textContent = item.caption || "Photo du voyage";

      var del = document.createElement("button");
      del.type = "button";
      del.className = "shot-del";
      del.innerHTML = "&times;";
      del.title = "Supprimer cette photo";
      del.setAttribute("aria-label", "Supprimer cette photo");
      del.addEventListener("click", function (e) {
        e.stopPropagation();
        if (!window.confirm("Supprimer cette photo ?")) return;
        photos = photos.filter(function (x) { return x.id !== item.id; });
        forgetPhoto(item.id).then(function () {
          markChanged();
          renderPhotos();
        });
      });

      figure.appendChild(img);
      figure.appendChild(caption);
      figure.appendChild(del);
      gallery.appendChild(figure);
      showNow(figure);
    });
  }

  /* lire un fichier, le réduire, et rendre une data URL */
  function fileToImage(file, maxSide, done) {
    var reader = new FileReader();
    reader.onload = function () {
      var img = new Image();
      img.onload = function () {
        var w = img.naturalWidth || img.width;
        var h = img.naturalHeight || img.height;
        var scale = Math.min(1, maxSide / Math.max(w, h));
        var cw = Math.max(1, Math.round(w * scale));
        var ch = Math.max(1, Math.round(h * scale));

        var canvas = document.createElement("canvas");
        canvas.width = cw;
        canvas.height = ch;
        var ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, cw, ch);

        var src;
        try {
          src = canvas.toDataURL("image/jpeg", 0.82);
        } catch (e) {
          src = reader.result;
        }
        done(null, src);
      };
      img.onerror = function () { done(new Error("ce n'est pas une image")); };
      img.src = reader.result;
    };
    reader.onerror = function () { done(new Error("lecture impossible")); };
    reader.readAsDataURL(file);
  }

  function captionFromName(name) {
    var base = String(name || "").replace(/\.[^.]+$/, "").replace(/[_]+/g, " ").trim();
    if (!base) return "Photo du voyage";
    return base.charAt(0).toUpperCase() + base.slice(1);
  }

  var busy = false;

  function addFiles(files) {
    if (busy || !files || !files.length) return;
    busy = true;
    photoInput.disabled = true;

    var list = Array.prototype.slice.call(files);
    var index = 0;
    var added = 0;
    var failed = 0;

    function finish() {
      busy = false;
      photoInput.disabled = false;
      photoInput.value = "";

      if (added && failed) {
        setMsg(photoMsg, plural(added, "photo ajoutée", "photos ajoutées") +
               ", " + plural(failed, "fichier ignoré", "fichiers ignorés") + ".", "err");
      } else if (added) {
        setMsg(photoMsg, plural(added, "photo ajoutée", "photos ajoutées") + ".", "ok");
      } else {
        setMsg(photoMsg, "Ces fichiers n'ont pas pu être ajoutés. Essaie des images jpg ou png.", "err");
      }

      markChanged();
      renderPhotos();
    }

    function next() {
      if (index >= list.length) { finish(); return; }

      var file = list[index];
      setMsg(photoMsg, "Ajout de la photo " + (index + 1) + " sur " + list.length + "…");

      if (!/^image\//.test(file.type)) {
        failed++;
        index++;
        next();
        return;
      }

      fileToImage(file, 1600, function (err, src) {
        if (err) {
          failed++;
          index++;
          next();
          return;
        }

        var item = {
          id: makeId(),
          src: src,
          caption: captionFromName(file.name),
          added: Date.now()
        };

        photos.push(item);
        rememberPhoto(item).then(function (saved) {
          if (saved) {
            added++;
          } else {
            photos.pop();
            failed++;
            setMsg(photoMsg, "Plus de place pour cette photo dans le navigateur. Télécharge une sauvegarde puis supprime d'anciennes photos.", "err");
          }
          index++;
          next();
        });
      });
    }

    next();
  }

  photoInput.addEventListener("change", function () {
    addFiles(photoInput.files);
  });

  ["dragenter", "dragover"].forEach(function (type) {
    photoDrop.addEventListener(type, function (e) {
      e.preventDefault();
      photoDrop.classList.add("is-over");
    });
  });
  ["dragleave", "drop"].forEach(function (type) {
    photoDrop.addEventListener(type, function (e) {
      e.preventDefault();
      photoDrop.classList.remove("is-over");
    });
  });
  photoDrop.addEventListener("drop", function (e) {
    if (e.dataTransfer && e.dataTransfer.files) addFiles(e.dataTransfer.files);
  });

  /* ------------------------------------------------------------------
     Sauvegarde : un fichier que tu gardes sur ta clé
     ------------------------------------------------------------------ */
  var backupSave = document.getElementById("backupSave");
  var backupInput = document.getElementById("backupInput");
  var backupMsg = document.getElementById("backupMsg");
  var backupInfo = document.getElementById("backupInfo");
  var storeNote = document.getElementById("storeNote");

  var dirty = false;

  function markChanged() {
    dirty = true;
    updateBackupInfo();
  }

  function updateBackupInfo() {
    if (!backupInfo) return;

    var where = photoMode === "idb"
      ? "enregistrées dans ce navigateur"
      : photoMode === "local"
        ? "enregistrées, espace limité"
        : "non enregistrées automatiquement";

    var bits = plural(entries.length, "entrée", "entrées") + " · " +
               plural(photos.length, "photo", "photos") + " · " + where;

    if (dirty) bits += " · modifications non sauvegardées";

    backupInfo.textContent = bits;
  }

  function updateStoreNote() {
    if (!storeNote) return;

    var text = "";
    if (!lsWorks || photoMode === "memory") {
      text = "Attention : ce navigateur n'autorise pas l'enregistrement automatique " +
             "de cette page. Ce que tu écris reste affiché seulement tant que la page " +
             "est ouverte — télécharge une sauvegarde avant de fermer, puis recharge-la " +
             "à la prochaine ouverture.";
    } else if (photoMode === "local") {
      text = "Les photos sont gardées dans un espace limité par le navigateur. " +
             "Quand l'ajout échoue, télécharge une sauvegarde et supprime d'anciennes photos.";
    }

    storeNote.textContent = text;
    storeNote.hidden = !text;
  }

  function backupPayload() {
    return {
      application: "portfolio-jawad",
      version: 2,
      savedAt: new Date().toISOString(),
      entries: entries,
      photos: photos.map(function (p) {
        return { id: p.id, src: p.src, caption: p.caption, added: p.added };
      })
    };
  }

  function downloadBackup() {
    try {
      var blob = new Blob([JSON.stringify(backupPayload())], { type: "application/json" });
      var url = URL.createObjectURL(blob);
      var a = document.createElement("a");
      a.href = url;
      a.download = BACKUP_FILE;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.setTimeout(function () { URL.revokeObjectURL(url); }, 5000);

      dirty = false;
      updateBackupInfo();
      setMsg(backupMsg, "Sauvegarde téléchargée : " + plural(entries.length, "entrée", "entrées") +
             " et " + plural(photos.length, "photo", "photos") +
             ". Garde le fichier à côté de la page, sur ta clé.", "ok");
    } catch (e) {
      setMsg(backupMsg, "Le téléchargement n'a pas pu démarrer. Essaie dans Chrome ou Edge.", "err");
    }
  }

  function readBackup(file) {
    var reader = new FileReader();

    reader.onload = function () {
      var data;
      try {
        data = JSON.parse(String(reader.result));
      } catch (e) {
        setMsg(backupMsg, "Ce fichier n'est pas une sauvegarde valide.", "err");
        return;
      }

      if (!data || !Array.isArray(data.entries)) {
        setMsg(backupMsg, "Ce fichier n'est pas une sauvegarde du portfolio.", "err");
        return;
      }

      var newEntries = data.entries.filter(function (x) {
        return x && typeof x === "object" && (x.title !== undefined || x.text !== undefined);
      }).map(function (x) {
        return {
          id: x.id || makeId(),
          date: x.date || todayISO(),
          title: x.title || "Ma journée",
          text: x.text || "",
          created: x.created || 0
        };
      });

      var newPhotos = (Array.isArray(data.photos) ? data.photos : []).filter(function (p) {
        return p && typeof p.src === "string" && p.src;
      }).map(function (p) {
        return {
          id: p.id || makeId(),
          src: p.src,
          caption: p.caption || "Photo du voyage",
          added: p.added || 0
        };
      });

      var question = "Charger cette sauvegarde ? Elle remplace ce qui est affiché maintenant (" +
                     plural(newEntries.length, "entrée", "entrées") + ", " +
                     plural(newPhotos.length, "photo", "photos") + ").";
      if (!window.confirm(question)) return;

      entries = newEntries;
      var entriesSaved = saveEntries(entries);

      replaceAllPhotos(newPhotos).then(function () {
        dirty = false;
        renderEntries();
        renderPhotos();
        updateBackupInfo();
        updateStoreNote();

        var partly = entriesSaved ? "" : " Les journées n'ont pas pu être enregistrées automatiquement : garde le fichier de sauvegarde.";
        setMsg(backupMsg, "Sauvegarde chargée : " + plural(entries.length, "entrée", "entrées") +
               " et " + plural(photos.length, "photo", "photos") + "." + partly, entriesSaved ? "ok" : "err");
      });
    };

    reader.onerror = function () {
      setMsg(backupMsg, "Ce fichier n'a pas pu être lu.", "err");
    };

    reader.readAsText(file);
  }

  if (backupSave) backupSave.addEventListener("click", downloadBackup);

  if (backupInput) {
    backupInput.addEventListener("change", function () {
      if (backupInput.files && backupInput.files[0]) readBackup(backupInput.files[0]);
      backupInput.value = "";
    });
  }

  /* ------------------------------------------------------------------
     Premier affichage
     ------------------------------------------------------------------ */
  renderEntries();

  loadPhotos().then(function (list) {
    photos = list;
    renderPhotos();
    updateBackupInfo();
    updateStoreNote();
  }).catch(function () {
    photoMode = "memory";
    photos = [];
    renderPhotos();
    updateBackupInfo();
    updateStoreNote();
  });

  revealCheck();
})();
