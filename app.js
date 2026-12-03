/* ==========================================================================
   Jawad — school portfolio
   Everything that makes the page work lives here.
   ========================================================================== */
(function () {
  "use strict";

  var PASS = "shawarma";        // <-- the password goes here
  var SESSION_KEY = "portfolio-unlocked";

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
     Scroll reveal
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
     Password gate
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
     Small helpers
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

  /* ------------------------------------------------------------------
     My day — entries the user types on the page
     ------------------------------------------------------------------ */
  var ENTRIES_KEY = "portfolio-entries-v1";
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
    try {
      var raw = localStorage.getItem(ENTRIES_KEY);
      if (raw === null) return DEFAULT_ENTRIES.slice();
      var list = JSON.parse(raw);
      return Array.isArray(list) ? list : [];
    } catch (e) {
      return DEFAULT_ENTRIES.slice();
    }
  }

  function saveEntries(list) {
    try {
      localStorage.setItem(ENTRIES_KEY, JSON.stringify(list));
      return true;
    } catch (e) {
      return false;
    }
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
          setMsg(entryMsg, "Impossible d'enregistrer — le stockage du navigateur est plein.", "err");
        }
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
      setMsg(entryMsg, "Impossible d'enregistrer — le navigateur n'a plus d'espace. Supprime une ancienne entrée et réessaie.", "err");
      return;
    }

    renderEntries();
    entryTitle.value = "";
    entryText.value = "";
    entryDate.value = todayISO();
    setMsg(entryMsg, "Enregistré dans ma journée.", "ok");
    entryTitle.focus();
  });

  /* ------------------------------------------------------------------
     Journey — photos picked from the computer / phone
     ------------------------------------------------------------------ */
  var PHOTOS_KEY = "portfolio-photos-v1";
  var gallery = document.getElementById("gallery");
  var photoInput = document.getElementById("photoInput");
  var photoDrop = document.getElementById("photoDrop");
  var photoMsg = document.getElementById("photoMsg");

  function loadPhotos() {
    try {
      var raw = localStorage.getItem(PHOTOS_KEY);
      var list = raw ? JSON.parse(raw) : [];
      return Array.isArray(list) ? list : [];
    } catch (e) {
      return [];
    }
  }

  function savePhotos(list) {
    try {
      localStorage.setItem(PHOTOS_KEY, JSON.stringify(list));
      return true;
    } catch (e) {
      return false;
    }
  }

  var photos = loadPhotos();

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
        if (!savePhotos(photos)) {
          setMsg(photoMsg, "Impossible d'enregistrer — le stockage du navigateur est plein.", "err");
        }
        renderPhotos();
      });

      figure.appendChild(img);
      figure.appendChild(caption);
      figure.appendChild(del);
      gallery.appendChild(figure);
      showNow(figure);
    });
  }

  /* read a file, shrink it, and hand back a data URL */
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
          src = canvas.toDataURL("image/jpeg", 0.8);
        } catch (e) {
          src = reader.result;
        }
        done(null, src);
      };
      img.onerror = function () { done(new Error("not an image")); };
      img.src = reader.result;
    };
    reader.onerror = function () { done(new Error("could not read")); };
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

    function next() {
      if (index >= list.length) {
        busy = false;
        photoInput.disabled = false;
        photoInput.value = "";

        if (added && failed) {
          setMsg(photoMsg, added + (added === 1 ? " photo ajoutée" : " photos ajoutées") +
                 ", " + failed + (failed === 1 ? " fichier ignoré." : " fichiers ignorés."), "err");
        } else if (added) {
          setMsg(photoMsg, added + (added === 1 ? " photo ajoutée." : " photos ajoutées."), "ok");
        } else {
          setMsg(photoMsg, "Ces fichiers n'ont pas pu être ajoutés. Essaie des images jpg ou png.", "err");
        }
        renderPhotos();
        return;
      }

      var file = list[index];
      setMsg(photoMsg, "Ajout de la photo " + (index + 1) + " sur " + list.length + "…");

      if (!/^image\//.test(file.type)) {
        failed++;
        index++;
        next();
        return;
      }

      fileToImage(file, 1400, function (err, src) {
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
        if (savePhotos(photos)) {
          added++;
        } else {
          photos.pop();
          failed++;
          setMsg(photoMsg, "Le navigateur n'a plus d'espace pour les photos. Supprime-en une et réessaie.", "err");
        }
        index++;
        next();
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
     First paint
     ------------------------------------------------------------------ */
  renderEntries();
  renderPhotos();
  revealCheck();
})();
