// Service worker — Dinislam (mode hors ligne + notifications push)

// ============ MODE HORS LIGNE ============
// RÈGLE ABSOLUE (Nadia, 2026-10-27, appliquée à Dinislam le 2026-11-02) : l'appli doit s'ouvrir 24h/24,
// sans réseau, en mode avion ou avec un wifi « connecté mais sans Internet ».
// Avant le 2026-11-02, aucun script de l'appli n'était gardé en mémoire : sans réseau = écran blanc.
//
// 1. À l'installation, TOUT le nécessaire est téléchargé d'un coup (page, scripts de toutes les pages,
//    styles, polices, icônes) : la liste PRECACHE est écrite à chaque mise en ligne par vite.config.ts.
// 2. Ouverture de l'appli : réseau limité à 3 s, sinon la page en mémoire.
// 3. Fichiers de l'appli : mémoire d'abord (instantané, marche sans réseau).
// 4. Données (Supabase /rest/) : réseau limité à 10 s en ligne (4 s hors ligne), sinon la dernière copie connue de la personne.
// 5. Audios et fichiers du stockage : toujours le réseau (trop lourds pour être tous gardés).
//    Vidéos (/videos/) et PDF (/pdf/, PDF publics du stockage) : gardés sur l'appareil dès la 1re ouverture.
//    Les pages du Coran ont leur propre mémoire (« dinislam-coran-pages-v1 », CoranReader) : jamais effacée ici.
var VERSION = '__BUILD_VERSION__';
var PRECACHE = self.__PRECACHE || [];
var STATIC_CACHE = 'dinislam-static-' + VERSION;
var RUNTIME_CACHE = 'dinislam-runtime';
var META_CACHE = 'dinislam-meta';
var API_CACHE_PREFIX = 'dinislam-api-v1-';
var SHELL = ['/', '/manifest.json', '/icon-192.png', '/icon-512.png'];
var NAV_TIMEOUT_MS = 3000;
var DATA_TIMEOUT_MS = 4000;
// 02/12 (audit TAZ) : en ligne, une connexion lente (3G, wifi chargé) mettait souvent plus de 4 s à répondre et l'appli
// abandonnait la vraie réponse pour une copie ancienne (ou « Hors connexion »). En ligne : 10 s ; hors ligne : on garde 4 s.
var DATA_TIMEOUT_EN_LIGNE_MS = 10000;
function dataTimeout() {
  return (self.navigator && self.navigator.onLine === false) ? DATA_TIMEOUT_MS : DATA_TIMEOUT_EN_LIGNE_MS;
}

// Identifie la personne connectée à partir de son jeton (sans vérifier la signature, juste pour
// séparer la mémoire par personne : un élève ne voit jamais hors ligne les données d'un autre
// élève qui a utilisé le même appareil).
function getUserIdFromRequest(request) {
  var auth = request.headers.get('Authorization');
  if (!auth) return null;
  try {
    var token = auth.replace('Bearer ', '');
    var payload = token.split('.')[1];
    var json = JSON.parse(atob(payload.replace(/-/g, '+').replace(/_/g, '/')));
    return json.sub || null; // la clé publique (anon) n'a pas de « sub »
  } catch (e) {
    return null;
  }
}

function isSupabaseDataRequest(url) {
  return url.hostname.indexOf('.supabase.co') !== -1 && url.pathname.indexOf('/rest/v1/') === 0;
}

// Réseau limité dans le temps : un wifi « sans Internet » peut laisser une requête en attente plusieurs minutes.
function withTimeout(promise, ms) {
  return new Promise(function(resolve, reject) {
    var t = setTimeout(function() { reject(new Error('timeout')); }, ms);
    promise.then(function(r) { clearTimeout(t); resolve(r); }, function(e) { clearTimeout(t); reject(e); });
  });
}

// Safari refuse une page « redirigée » servie par le service worker : on la recopie dans une réponse neuve.
function clean(response) {
  if (!response || !response.redirected) return Promise.resolve(response);
  return response.blob().then(function(body) {
    return new Response(body, { status: response.status, statusText: response.statusText, headers: response.headers });
  });
}

// 🛡️ 22/11 (Test 3 bloqué sur « Nouvelle version de l'appli… ») : un fichier /assets/ ne doit JAMAIS être une page HTML.
// Pendant une mise en ligne, un fichier manquant pouvait revenir comme la page d'accueil (code 200) : gardé en mémoire,
// ce morceau de l'appli restait cassé sur l'appareil, même après « Recharger ».
function estFauxFichier(path, response) {
  if (!response || path.indexOf('/assets/') !== 0) return false;
  var t = (response.headers && response.headers.get('content-type')) || '';
  return t.indexOf('text/html') !== -1;
}

// Dernière personne connectée sur cet appareil : secours hors ligne quand le jeton a expiré.
function getLastUser() {
  return caches.open(META_CACHE).then(function(c) { return c.match('/__last_user'); })
    .then(function(r) { return r ? r.text() : null; }).catch(function() { return null; });
}

self.addEventListener('message', function(event) {
  var d = event.data || {};
  if (d.type === 'CURRENT_USER' && d.id) {
    event.waitUntil(caches.open(META_CACHE).then(function(c) { return c.put('/__last_user', new Response(String(d.id))); }));
  }
  if (d.type === 'SKIP_WAITING') self.skipWaiting();
});

// ⚡ 02/12 (audit TAZ) : à chaque mise en ligne, les ~45 images de public/ (fonds de saison…, ~3,7 Mo) étaient
// retéléchargées alors qu'elles étaient déjà sur l'appareil. On réutilise aussi l'ancienne copie des images et polices
// (jamais index.html, version.json ni sw.js, qui doivent toujours être neufs). Limite : une image de public/ modifiée
// SANS changer de nom garderait l'ancienne copie → pour changer une image, lui donner un nouveau nom de fichier.
var EXT_REUTILISABLES = /\.(png|jpe?g|webp|svg|gif|woff2?|ico)$/i;
function peutReutiliser(u) {
  if (u.indexOf('/assets/') === 0) return true;
  var chemin = u.split('?')[0];
  if (chemin === '/' || chemin === '/index.html' || chemin === '/version.json' || chemin === '/sw.js') return false;
  return EXT_REUTILISABLES.test(chemin);
}

self.addEventListener('install', function(event) {
  self.skipWaiting();
  event.waitUntil(
    caches.open(STATIC_CACHE).then(function(cache) {
      var urls = SHELL.concat(PRECACHE.filter(function(u) { return SHELL.indexOf(u) === -1; }));
      // Un fichier à la fois : un fichier manquant n'empêche pas les autres d'être mis en mémoire.
      // ⚡ Les fichiers /assets/ ne changent jamais de contenu (leur nom change) : ceux déjà gardés par la version
      // précédente sont recopiés sans être retéléchargés (mise à jour légère sur les forfaits mobiles des élèves).
      return Promise.all(urls.map(function(u) {
        var reuse = peutReutiliser(u) ? caches.match(u) : Promise.resolve(null);
        return reuse.then(function(old) {
          // 02/12 (audit TAZ) : une image réutilisée ne doit pas être une page HTML (adresse inconnue = page d'accueil)
          var ancienneHtml = old && u.indexOf('/assets/') !== 0 && ((old.headers.get('content-type') || '').indexOf('text/html') !== -1);
          if (old && !estFauxFichier(u, old) && !ancienneHtml) return cache.put(u, old);
          return fetch(new Request(u, { cache: 'reload' })).then(function(res) {
          if (!res || !res.ok || estFauxFichier(u, res)) return;
            return clean(res).then(function(r) { return cache.put(u, r); });
          });
        }).catch(function() { /* réessayé à la prochaine visite */ });
      }));
    })
  );
});

self.addEventListener('activate', function(event) {
  event.waitUntil(
    caches.keys().then(function(names) {
      var hadOldVersion = names.some(function(n) {
        return n.indexOf('dini-bismillah-') === 0 || (n.indexOf('dinislam-static-') === 0 && n !== STATIC_CACHE);
      });
      return caches.open(STATIC_CACHE).then(function(c) { return c.match('/'); }).then(function(ok) {
        // On n'efface une ancienne version QUE si la nouvelle contient bien la page d'accueil.
        // Jamais effacés : la mémoire des pages du Coran, les données, le repère de la personne.
        if (!ok) return hadOldVersion;
        return Promise.all(names.filter(function(n) {
          return n.indexOf('dini-bismillah-') === 0 || (n.indexOf('dinislam-static-') === 0 && n !== STATIC_CACHE) || n === RUNTIME_CACHE;
        }).map(function(n) { return caches.delete(n); })).then(function() { return hadOldVersion; });
      });
    }).then(function(hadOldVersion) {
      return self.clients.claim().then(function() {
        // Nouvelle version mise en ligne : les pages ouvertes se rechargent dessus (comme avant).
        if (!hadOldVersion) return;
        return self.clients.matchAll({ type: 'window' }).then(function(list) {
          list.forEach(function(client) { client.postMessage({ type: 'FORCE_RELOAD' }); });
        });
      });
    })
  );
});

// Cherche une réponse dans la mémoire de l'appli (version actuelle d'abord).
// ignoreVary : un fichier mis en mémoire à l'installation doit être retrouvé même si le serveur l'a marqué
// « Vary: Origin » (les scripts de l'appli sont demandés avec un en-tête Origin, pas à l'installation) —
// sinon : écran blanc hors ligne (constaté au test du 2026-11-02).
var MATCH_OPTS = { ignoreVary: true };
function fromCache(key) {
  return caches.open(STATIC_CACHE).then(function(c) { return c.match(key, MATCH_OPTS); }).then(function(r) {
    return r || caches.open(RUNTIME_CACHE).then(function(c) { return c.match(key, MATCH_OPTS); });
  });
}

// 🎬 Mémoire des vidéos : jamais effacée lors d'une mise à jour (comme la mémoire du Coran).
// Une vidéo modifiée doit donc changer de nom de fichier.
var VIDEO_CACHE = 'dinislam-videos';
// Le lecteur vidéo demande des « plages » (Range) : on les découpe dans la vidéo gardée en mémoire.
function rangeFromCached(cached, request) {
  return cached.blob().then(function(blob) {
    var type = cached.headers.get('content-type') || 'video/mp4';
    var range = request.headers.get('range');
    var m = range && /bytes=(\d*)-(\d*)/.exec(range);
    if (!m) return new Response(blob, { status: 200, headers: { 'Content-Type': type, 'Content-Length': String(blob.size), 'Accept-Ranges': 'bytes' } });
    var size = blob.size;
    var start = m[1] === '' ? Math.max(0, size - Number(m[2])) : Number(m[1]);
    var end = m[1] !== '' && m[2] !== '' ? Math.min(Number(m[2]), size - 1) : size - 1;
    if (start >= size || start > end) return new Response(null, { status: 416, headers: { 'Content-Range': 'bytes */' + size } });
    return new Response(blob.slice(start, end + 1), { status: 206, headers: {
      'Content-Type': type, 'Content-Length': String(end - start + 1),
      'Content-Range': 'bytes ' + start + '-' + end + '/' + size, 'Accept-Ranges': 'bytes' } });
  });
}
// 🎙️ Voix fabriquées (/sons/voix/…, Nadia 2026-11-26) : même règle que les vidéos, dans leur propre mémoire jamais effacée
// lors d'une mise à jour → chaque phrase entendue une fois se réécoute sans réseau. Jamais préchargées toutes d'un coup
// (vite.config.ts les retire de PRECACHE). Le nom d'un fichier change avec son texte : pas de vieille voix gardée par erreur.
var VOIX_CACHE = 'dinislam-voix';
function videoResponse(event, request, key, cacheName) {
  return caches.open(cacheName || VIDEO_CACHE).then(function(cache) {
    return cache.match(key).then(function(cached) {
      if (cached) return rangeFromCached(cached, request);
      // Pas encore gardée : on la télécharge entière une fois, en arrière-plan, pour la prochaine fois
      event.waitUntil(fetch(key).then(function(full) {
        if (full && full.ok && full.status === 200) return cache.put(key, full);
      }).catch(function() {}));
      return fetch(request).catch(function() { return Response.error(); });
    });
  });
}

// 📄 Mémoire des PDF (Coran › Vocabulaire du Coran, 2026-11-26 ; règle « appli libre ») : un PDF ouvert une fois
// reste lisible sans réseau. Jamais effacée lors d'une mise à jour, jamais préchargée d'office (des dizaines de Mo).
// Un PDF modifié doit changer de nom de fichier. Le lecteur PDF demande parfois des « plages » : découpées dans la copie.
var PDF_CACHE = 'dinislam-pdf';
function estVraiPdf(response) {
  if (!response || !response.ok || response.status !== 200 || response.type === 'opaque') return false;
  var type = response.headers.get('content-type') || '';
  // Une adresse inconnue renvoie la page d'accueil (text/html) : jamais gardée comme un PDF
  return type.indexOf('pdf') !== -1 || type.indexOf('octet-stream') !== -1;
}
function pdfResponse(event, request, key) {
  return caches.open(PDF_CACHE).then(function(cache) {
    return cache.match(key).then(function(cached) {
      if (cached) return rangeFromCached(cached, request);
      if (!request.headers.has('range')) {
        return fetch(request).then(function(response) {
          if (estVraiPdf(response)) { var copy = response.clone(); event.waitUntil(cache.put(key, copy).catch(function() {})); }
          return response;
        }).catch(function() { return Response.error(); });
      }
      // Demande d'une plage : on garde le PDF entier en arrière-plan pour la prochaine fois
      event.waitUntil(fetch(key, { mode: 'cors', credentials: 'omit' }).then(function(full) {
        if (estVraiPdf(full)) return cache.put(key, full);
      }).catch(function() {}));
      return fetch(request).catch(function() { return Response.error(); });
    });
  });
}

function shellResponse() {
  return fromCache('/').then(function(r) {
    if (r) return clean(r);
    return fromCache('/index.html').then(function(r2) { return r2 ? clean(r2) : null; });
  });
}

self.addEventListener('fetch', function(event) {
  var request = event.request;
  // Écritures (POST/PATCH/DELETE) : toujours le réseau, jamais de mémoire
  if (request.method !== 'GET') return;
  if (request.url.indexOf('http') !== 0) return;
  var url = new URL(request.url);

  // Ouverture de l'appli / navigation : réseau 3 s maximum, sinon la page en mémoire.
  if (request.mode === 'navigate') {
    var net = fetch(request);
    event.respondWith(
      withTimeout(net, NAV_TIMEOUT_MS).then(function(response) {
        var type = response.headers.get('content-type') || '';
        if (!response.ok || type.indexOf('text/html') === -1) throw new Error('bad');
        return clean(response);
      }).catch(function() {
        return shellResponse().then(function(cached) {
          if (cached) return cached;
          // Rien en mémoire (tout premier lancement sans réseau) : on attend quand même le réseau
          return net.then(clean, function() {
            return new Response(
              '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
              '<body style="font-family:-apple-system,sans-serif;background:#1e3a5f;color:#fff;display:flex;align-items:center;justify-content:center;height:100vh;margin:0;text-align:center;padding:24px">' +
              '<div><div style="font-size:48px">📡</div><h2>Pas de connexion</h2><p>L\'appli n\'a pas encore été enregistrée sur cet appareil.<br>Ouvre-la une fois avec Internet : ensuite elle s\'ouvrira toujours, même sans réseau.</p>' +
              '<button onclick="location.reload()" style="padding:10px 18px;border-radius:12px;border:0;background:#D4AF37;color:#1e3a5f;font-weight:bold;font-size:16px">Réessayer</button></div></body>',
              { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
          });
        });
      })
    );
    return;
  }

  // Données Supabase : réseau 10 s maximum en ligne (4 s hors ligne), mise en mémoire par personne, sinon dernière copie.
  if (isSupabaseDataRequest(url)) {
    var uid = getUserIdFromRequest(request);
    var net2 = fetch(request);
    event.respondWith(
      (uid ? Promise.resolve(uid) : getLastUser()).then(function(who) {
        var cacheName = API_CACHE_PREFIX + (who || 'anon');
        net2.then(function(response) {
          // Seules les réponses avec le jeton d'une personne sont mémorisées (jamais la clé publique)
          if (uid && response && response.ok) {
            var copy = response.clone();
            caches.open(cacheName).then(function(cache) { cache.put(request, copy); });
          }
        }).catch(function() {});
        return withTimeout(net2, dataTimeout()).then(function(response) {
          // Jeton expiré hors ligne → refus du serveur : on préfère la dernière copie connue
          if (!uid && response && !response.ok) throw new Error('anon');
          // Jeton expiré refusé par le serveur (réveil de l'ordinateur, renouvellement pas encore fait) :
          // la dernière copie de la personne plutôt qu'un écran vide (accueil vide de Nadia, 2026-11-09)
          if (response && response.status === 401) throw new Error('jeton expiré');
          return response;
        }).catch(function() {
          return caches.open(cacheName).then(function(cache) {
            return cache.match(request).then(function(cached) {
              if (cached) return cached;
              // Jamais de fausse réponse vide : une erreur claire « hors connexion », que l'appli sait gérer.
              return new Response(JSON.stringify({ message: 'Hors connexion', code: 'OFFLINE' }),
                { status: 503, headers: { 'Content-Type': 'application/json' } });
            });
          });
        });
      })
    );
    return;
  }

  // Fichiers de l'appli (même adresse) : mémoire d'abord, sinon réseau puis mise en mémoire.
  if (url.origin === self.location.origin) {
    var p = url.pathname;
    // 🎬 Vidéos de l'appli (/videos/…) : gardées sur l'appareil dès la 1re lecture → visibles sans réseau
    // (règle « appli libre » du 2026-11-08). Jamais préchargées toutes d'un coup.
    if (p.indexOf('/videos/') === 0) {
      event.respondWith(videoResponse(event, request, p));
      return;
    }
    // 🗣️ Voix fabriquées (/sons/voix/…) : gardées dès la 1re écoute
    if (p.indexOf('/sons/voix/') === 0) {
      event.respondWith(videoResponse(event, request, p, VOIX_CACHE));
      return;
    }
    // 📄 PDF de l'appli (/pdf/…) : gardés sur l'appareil dès la 1re ouverture → lisibles sans réseau
    if (p.indexOf('/pdf/') === 0) {
      event.respondWith(pdfResponse(event, request, p));
      return;
    }
    // Toujours le réseau : numéro de version, audios/PDF lourds, morceaux demandés par plages (lecture audio)
    if (p === '/version.json' || p.indexOf('/audio/') === 0 ||
        request.headers.has('range') || request.destination === 'audio' || request.destination === 'video') return;
    event.respondWith(
      fromCache(request).then(function(cached) {
        if (cached && estFauxFichier(p, cached)) {
          // Faux fichier gardé par erreur : on l'efface et on va le chercher pour de vrai
          caches.keys().then(function(ns) { ns.forEach(function(n) { caches.open(n).then(function(c) { c.delete(request, MATCH_OPTS); }); }); });
          cached = null;
          request = new Request(request, { cache: 'reload' });
        }
        var network = fetch(request).then(function(response) {
          if (response && response.ok && response.type === 'basic' && !estFauxFichier(p, response)) {
            var copy = response.clone();
            caches.open(RUNTIME_CACHE).then(function(cache) { cache.put(request, copy); });
          }
          return response;
        });
        if (cached) {
          // Hors /assets/ (icônes, manifeste…) : rafraîchi en arrière-plan pour la prochaine fois
          if (p.indexOf('/assets/') !== 0) network.catch(function() {});
          return cached;
        }
        return network.catch(function() { return Response.error(); });
      })
    );
  }
  // 🖼️ Images du stockage Supabase (images des cartes, photos…) : gardées sur l'appareil → visibles sans réseau
  // (2026-11-09 : « ? » à la place des images des Invocations en mode avion). Mémoire d'abord, rafraîchie
  // en arrière-plan. Réponse « opaque » (balise <img>) renvoyée telle quelle, jamais prise pour une erreur.
  if (request.destination === 'image' && url.hostname.indexOf('.supabase.co') !== -1 &&
      url.pathname.indexOf('/storage/v1/object/public/') === 0) {
    event.respondWith(imageResponse(event, request));
    return;
  }
  // 🎬 Vidéos envoyées dans le stockage public (Alphabet : particularités, tout-petits… — 2026-11-21) : même règle que
  // les vidéos de l'appli → gardées sur l'appareil dès la 1re lecture, regardables sans réseau. Chaque envoi a un nom unique.
  if (request.destination === 'video' && url.hostname.indexOf('.supabase.co') !== -1 &&
      url.pathname.indexOf('/storage/v1/object/public/') === 0) {
    event.respondWith(videoResponse(event, request, url.href));
    return;
  }
  // 📄 PDF envoyés dans le stockage public (ex. une partie ajoutée par Nadia au Vocabulaire du Coran) : même règle
  // que les PDF de l'appli. Chaque envoi a un nom unique.
  if (url.hostname.indexOf('.supabase.co') !== -1 && url.pathname.indexOf('/storage/v1/object/public/') === 0 &&
      /\.pdf$/i.test(url.pathname)) {
    event.respondWith(pdfResponse(event, request, url.href));
    return;
  }
  // 🔒🖼️ Images PRIVÉES (lien signé ?token=…, pièces jointes du carnet, photos des devoirs) — 2026-11-12 :
  // le jeton change toutes les heures, donc on les garde sous leur chemin SANS le jeton. Réseau d'abord (4 s) ;
  // si le lien a expiré, si la signature a échoué (adresse sans jeton) ou sans réseau : la copie déjà vue sur cet appareil.
  if (request.destination === 'image' && url.hostname.indexOf('.supabase.co') !== -1 &&
      url.pathname.indexOf('/storage/v1/object/sign/') === 0) {
    event.respondWith(imagePriveeResponse(event, request, url));
    return;
  }
  // Autres adresses (YouTube…) : le navigateur s'en occupe normalement.
});

var IMAGE_PRIVEE_CACHE = 'dinislam-images-privees';
function imagePriveeResponse(event, request, url) {
  var cle = url.origin + url.pathname;
  return caches.open(IMAGE_PRIVEE_CACHE).then(function(cache) {
    var secours = function() {
      return cache.match(cle).then(function(c) { return c || fetch(request).catch(function() { return Response.error(); }); });
    };
    if (!url.search) return secours(); // pas de jeton : seulement la copie gardée
    // « cors » : on voit le vrai statut (une erreur n'est jamais gardée à la place de l'image)
    return withTimeout(fetch(url.href, { mode: 'cors', credentials: 'omit' }), DATA_TIMEOUT_MS).then(function(response) {
      if (!response || !response.ok) return secours();
      var copy = response.clone();
      event.waitUntil(cache.put(cle, copy).then(function() {
        return cache.keys().then(function(keys) {
          return Promise.all(keys.slice(0, Math.max(0, keys.length - IMAGE_MAX)).map(function(k) { return cache.delete(k); }));
        });
      }).catch(function() {}));
      return response;
    }).catch(secours);
  });
}

var IMAGE_CACHE = 'dinislam-images';
var IMAGE_MAX = 300;
function imageResponse(event, request) {
  return caches.open(IMAGE_CACHE).then(function(cache) {
    return cache.match(request, MATCH_OPTS).then(function(cached) {
      var network = fetch(request).then(function(response) {
        if (response && (response.ok || response.type === 'opaque')) {
          var copy = response.clone();
          event.waitUntil(cache.put(request, copy).then(function() {
            return cache.keys().then(function(keys) {
              // Mémoire bornée : on retire les plus anciennes au-delà de 300 images
              return Promise.all(keys.slice(0, Math.max(0, keys.length - IMAGE_MAX)).map(function(k) { return cache.delete(k); }));
            });
          }).catch(function() {}));
        }
        return response;
      });
      if (cached) { network.catch(function() {}); return cached; }
      return network.catch(function() { return Response.error(); });
    });
  });
}

// ============ NOTIFICATIONS PUSH ============

// Push notification handler (VAPID Web Push)
self.addEventListener('push', function(event) {
  if (!event.data) return;

  let payload;
  try {
    payload = event.data.json();
  } catch {
    payload = { title: 'Dinislam', body: event.data.text() };
  }

  const title = payload.title || 'Dinislam';
  const options = {
    body: payload.body || '',
    icon: payload.icon || '/icon-192.png',
    badge: payload.badge || '/icon-192.png',
    tag: payload.tag || 'dini-bismillah',
    data: payload.data || {},
    vibrate: payload.vibrate || [200, 100, 200],
    // Réglage « Silencieux (vibration seulement) » de l'élève
    silent: payload.silent === true,
    requireInteraction: false
  };

  event.waitUntil(
    self.registration.showNotification(title, options)
  );
});

// Notification click handler — navigate to the URL from notification data
self.addEventListener('notificationclick', function(event) {
  event.notification.close();

  const url = event.notification.data?.url || '/';
  const fullUrl = self.location.origin + url;

  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true })
      .then(clientList => {
        for (const client of clientList) {
          if (client.url.startsWith(self.location.origin) && 'focus' in client) {
            client.focus();
            client.postMessage({ type: 'NAVIGATE', url });
            return;
          }
        }
        if (clients.openWindow) {
          return clients.openWindow(fullUrl);
        }
      })
  );
});
