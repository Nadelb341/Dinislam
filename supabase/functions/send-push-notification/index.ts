import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";
import { addMoodEmojis } from '../_shared/moodEmojis.ts';

const ALLOWED_ORIGINS = ['https://dinislam-app.vercel.app', 'http://localhost:8080'];

function getCorsHeaders(req: Request) {
  const origin = req.headers.get('Origin') || '';
  const allowedOrigin = ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0];
  return {
    'Access-Control-Allow-Origin': allowedOrigin,
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
  };
}

// ── Rate limiting ──
const rateLimitMap = new Map<string, number[]>();
const RATE_LIMIT = 5; // max requests
const RATE_WINDOW = 60000; // per minute

function checkRateLimit(userId: string): boolean {
  const now = Date.now();
  const timestamps = rateLimitMap.get(userId) || [];
  const recent = timestamps.filter(t => now - t < RATE_WINDOW);
  if (recent.length >= RATE_LIMIT) return false;
  recent.push(now);
  rateLimitMap.set(userId, recent);
  return true;
}

// ── Base64url helpers ──

function b64urlEncode(data: Uint8Array): string {
  let b = "";
  for (let i = 0; i < data.length; i++) b += String.fromCharCode(data[i]);
  return btoa(b).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function b64urlDecode(str: string): Uint8Array {
  const padding = "=".repeat((4 - (str.length % 4)) % 4);
  const b64 = (str + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(b64);
  const out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

function b64urlEncodeStr(str: string): string {
  return btoa(str).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function concat(...arrays: Uint8Array[]): Uint8Array {
  const len = arrays.reduce((a, b) => a + b.length, 0);
  const out = new Uint8Array(len);
  let offset = 0;
  for (const arr of arrays) { out.set(arr, offset); offset += arr.length; }
  return out;
}

// ── VAPID JWT generation using Web Crypto ES256 ──

async function createVapidJwt(
  audience: string,
  subject: string,
  vapidPublicKey: string,
  vapidPrivateKey: string,
  expSeconds = 86400
): Promise<string> {
  const pubBytes = b64urlDecode(vapidPublicKey);
  if (pubBytes.length !== 65 || pubBytes[0] !== 4) throw new Error("Invalid VAPID public key");

  const x = b64urlEncode(pubBytes.slice(1, 33));
  const y = b64urlEncode(pubBytes.slice(33, 65));
  const d = b64urlEncode(b64urlDecode(vapidPrivateKey));

  const jwk: JsonWebKey = { kty: "EC", crv: "P-256", x, y, d };
  const key = await crypto.subtle.importKey("jwk", jwk, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);

  const header = b64urlEncodeStr(JSON.stringify({ typ: "JWT", alg: "ES256" }));
  const now = Math.floor(Date.now() / 1000);
  const payload = b64urlEncodeStr(JSON.stringify({ aud: audience, exp: now + expSeconds, sub: subject }));
  const input = new TextEncoder().encode(`${header}.${payload}`);

  const sigDer = new Uint8Array(await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, key, input));
  // Convert DER signature to raw r||s (64 bytes)
  const sig = derToRaw(sigDer);
  return `${header}.${payload}.${b64urlEncode(sig)}`;
}

function derToRaw(der: Uint8Array): Uint8Array {
  // ECDSA DER: 0x30 <len> 0x02 <rlen> <r> 0x02 <slen> <s>
  if (der[0] === 0x30) {
    let offset = 2;
    const rLen = der[offset + 1];
    const r = der.slice(offset + 2, offset + 2 + rLen);
    offset = offset + 2 + rLen;
    const sLen = der[offset + 1];
    const s = der.slice(offset + 2, offset + 2 + sLen);
    // Pad or trim to 32 bytes each
    const rPad = padTo32(r);
    const sPad = padTo32(s);
    return concat(rPad, sPad);
  }
  // Already raw 64 bytes
  return der;
}

function padTo32(buf: Uint8Array): Uint8Array {
  if (buf.length === 32) return buf;
  if (buf.length > 32) return buf.slice(buf.length - 32);
  const out = new Uint8Array(32);
  out.set(buf, 32 - buf.length);
  return out;
}

// ── Web Push payload encryption (RFC 8291 aes128gcm) ──

async function encryptPayload(
  p256dhB64: string,
  authB64: string,
  payload: Uint8Array
): Promise<{ ciphertext: Uint8Array; salt: Uint8Array; localPubKey: Uint8Array }> {
  const userPubBytes = b64urlDecode(p256dhB64);
  const authSecret = b64urlDecode(authB64);

  // Import subscriber public key
  const subscriberKey = await crypto.subtle.importKey(
    "raw", userPubBytes, { name: "ECDH", namedCurve: "P-256" }, false, []
  );

  // Generate local ECDH keypair
  const localKp = await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]);
  const localPubRaw = new Uint8Array(await crypto.subtle.exportKey("raw", localKp.publicKey));

  // ECDH shared secret
  const sharedBits = new Uint8Array(await crypto.subtle.deriveBits(
    { name: "ECDH", public: subscriberKey }, localKp.privateKey, 256
  ));

  // Salt
  const salt = crypto.getRandomValues(new Uint8Array(16));

  // HKDF to derive IKM (RFC 8291)
  const authInfo = concat(
    new TextEncoder().encode("WebPush: info\0"),
    userPubBytes,
    localPubRaw
  );
  const ikm = await hkdfSha256(authSecret, sharedBits, authInfo, 32);

  // Derive CEK and nonce
  const cekInfo = new TextEncoder().encode("Content-Encoding: aes128gcm\0");
  const nonceInfo = new TextEncoder().encode("Content-Encoding: nonce\0");
  const cek = await hkdfSha256(salt, ikm, cekInfo, 16);
  const nonce = await hkdfSha256(salt, ikm, nonceInfo, 12);

  // Pad payload (add delimiter 0x02)
  const padded = concat(payload, new Uint8Array([2]));

  // AES-128-GCM encrypt
  const aesKey = await crypto.subtle.importKey("raw", cek, "AES-GCM", false, ["encrypt"]);
  const encrypted = new Uint8Array(await crypto.subtle.encrypt(
    { name: "AES-GCM", iv: nonce }, aesKey, padded
  ));

  // Build aes128gcm content-coding header: salt(16) + rs(4) + idlen(1) + keyid(65) + ciphertext
  const rs = new Uint8Array(4);
  new DataView(rs.buffer).setUint32(0, 4096, false);
  const header = concat(salt, rs, new Uint8Array([localPubRaw.length]), localPubRaw);
  const body = concat(header, encrypted);

  return { ciphertext: body, salt, localPubKey: localPubRaw };
}

async function hkdfSha256(salt: Uint8Array, ikm: Uint8Array, info: Uint8Array, length: number): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey("raw", ikm, "HKDF", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits(
    { name: "HKDF", hash: "SHA-256", salt, info },
    key, length * 8
  );
  return new Uint8Array(bits);
}

// ── Send push to a single endpoint ──

async function sendPushToEndpoint(
  sub: { endpoint: string; p256dh: string; auth: string },
  payloadObj: unknown,
  vapidPublicKey: string,
  vapidPrivateKey: string
): Promise<{ success: boolean; statusCode?: number; error?: string }> {
  try {
    const payloadBytes = new TextEncoder().encode(JSON.stringify(payloadObj));
    const { ciphertext } = await encryptPayload(sub.p256dh, sub.auth, payloadBytes);

    const url = new URL(sub.endpoint);
    const audience = `${url.protocol}//${url.host}`;
    const jwt = await createVapidJwt(audience, "mailto:admin@dini-bismillah.app", vapidPublicKey, vapidPrivateKey);

    const response = await fetch(sub.endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/octet-stream",
        "Content-Encoding": "aes128gcm",
        "TTL": "86400",
        "Urgency": "normal",
        "Authorization": `vapid t=${jwt}, k=${vapidPublicKey}`,
      },
      body: ciphertext,
    });

    if (!response.ok) {
      const errorText = await response.text().catch(() => "");
      return { success: false, statusCode: response.status, error: errorText };
    }
    return { success: true, statusCode: response.status };
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Unknown";
    return { success: false, error: message };
  }
}

// ── Main handler ──

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: getCorsHeaders(req) });
  }

  try {
    const body = await req.json();
    const { userId, userIds, sendToAll, excludeUserId, title, body: rawBody, tag, data, type, category } = body;
    // Émojis selon le ton, le sujet et la saison (2026-10-19) ; un texte qui a déjà un émoji ne change pas
    const notifBody = typeof rawBody === 'string' ? addMoodEmojis(rawBody) : rawBody;

    // Health check
    if (type === 'health-check' || type === 'health_check') {
      return new Response(
        JSON.stringify({ success: true, sent: 0, health: true }),
        { headers: { ...getCorsHeaders(req), 'Content-Type': 'application/json' } }
      );
    }

    // ── Auth: verify caller ──
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const authHeader = req.headers.get('Authorization');

    let isServiceCall = false;
    let callerId: string | null = null;

    // Appel interne (rappels de devoirs, notifications programmées) : secret partagé entre fonctions
    const internalSecret = Deno.env.get('INTERNAL_CALL_SECRET');
    if (internalSecret && req.headers.get('x-internal-secret') === internalSecret) {
      isServiceCall = true;
    } else if (authHeader) {
      const token = authHeader.replace('Bearer ', '');
      // Check if this is an internal service call
      if (token === supabaseServiceKey) {
        isServiceCall = true;
      } else {
        const supabaseAuth = createClient(supabaseUrl, Deno.env.get('SUPABASE_ANON_KEY')!);
        const { data: { user: caller }, error: authError } = await supabaseAuth.auth.getUser(token);
        if (authError || !caller) {
          return new Response(
            JSON.stringify({ error: 'Invalid token' }),
            { status: 401, headers: { ...getCorsHeaders(req), 'Content-Type': 'application/json' } }
          );
        }
        callerId = caller.id;
        // Rate limit (skip for service calls)
        if (!checkRateLimit(caller.id)) {
          return new Response(
            JSON.stringify({ error: 'Too many requests' }),
            { status: 429, headers: { ...getCorsHeaders(req), 'Content-Type': 'application/json' } }
          );
        }
      }
    } else {
      return new Response(
        JSON.stringify({ error: 'Missing authorization header' }),
        { status: 401, headers: { ...getCorsHeaders(req), 'Content-Type': 'application/json' } }
      );
    }

    // Only admins can broadcast to all
    if (!isServiceCall && sendToAll) {
      const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);
      const { data: role } = await supabaseAdmin
        .from('user_roles')
        .select('role')
        .eq('user_id', callerId!)
        .eq('role', 'admin')
        .maybeSingle();
      if (!role) {
        return new Response(
          JSON.stringify({ error: 'Admin role required for broadcast' }),
          { status: 403, headers: { ...getCorsHeaders(req), 'Content-Type': 'application/json' } }
        );
      }
    }

    if (!title) {
      return new Response(
        JSON.stringify({ error: 'title is required' }),
        { status: 400, headers: { ...getCorsHeaders(req), 'Content-Type': 'application/json' } }
      );
    }

    const vapidPublicKey = Deno.env.get('VAPID_PUBLIC_KEY');
    const vapidPrivateKey = Deno.env.get('VAPID_PRIVATE_KEY');

    if (!vapidPublicKey || !vapidPrivateKey) {
      return new Response(
        JSON.stringify({ error: 'VAPID keys not configured' }),
        { status: 500, headers: { ...getCorsHeaders(req), 'Content-Type': 'application/json' } }
      );
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Build target user IDs
    let targetIds: string[] = [];

    if (sendToAll) {
      const { data: allSubs } = await supabase.from('push_subscriptions').select('user_id').eq('is_active', true);
      targetIds = [...new Set((allSubs || []).map((r: { user_id: string }) => r.user_id))];
    } else if (userIds && Array.isArray(userIds)) {
      targetIds = userIds;
    } else if (userId) {
      targetIds = [userId];
    } else if (type === 'admin') {
      const { data: adminRoles } = await supabase.from('user_roles').select('user_id').eq('role', 'admin');
      targetIds = (adminRoles || []).map((r: { user_id: string }) => r.user_id);
    }

    if (targetIds.length === 0) {
      return new Response(
        JSON.stringify({ success: true, sent: 0, total: 0, reason: 'no target ids' }),
        { headers: { ...getCorsHeaders(req), 'Content-Type': 'application/json' } }
      );
    }

    if (excludeUserId) {
      targetIds = targetIds.filter(id => id !== excludeUserId);
    }

    // 🔒 Audit 2026-11-07 : un élève (ni admin ni appel serveur) ne peut prévenir QUE l'enseignante (ou lui-même).
    if (!isServiceCall && callerId) {
      const { data: callerAdmin } = await supabase.from('user_roles').select('role').eq('user_id', callerId).eq('role', 'admin').maybeSingle();
      if (!callerAdmin) {
        const { data: adminRows } = await supabase.from('user_roles').select('user_id').eq('role', 'admin');
        const allowed = new Set([callerId, ...(adminRows || []).map((r: { user_id: string }) => r.user_id)]);
        targetIds = [...new Set(targetIds)].filter(id => allowed.has(id));
        if (targetIds.length === 0) {
          return new Response(
            JSON.stringify({ error: 'Un élève ne peut prévenir que l\'enseignante' }),
            { status: 403, headers: { ...getCorsHeaders(req), 'Content-Type': 'application/json' } }
          );
        }
      }
    }

    // Interrupteurs de Paramètres › Notifications (piste B, 2026-09-30) : on retire les personnes
    // qui ont coupé cette catégorie, et celles en « mode calme » entre 21 h et 8 h (heure de Paris).
    // Une notification sans catégorie (test, envoi manuel de l'enseignante) passe toujours.
    const CATEGORY_COLUMNS: Record<string, string> = {
      msg: 'notif_msg', hw_new: 'notif_hw_new', hw_rem: 'notif_hw_rem', hw_res: 'notif_hw_res',
      rec: 'notif_rec', lesson: 'notif_lesson', act: 'notif_act', sched: 'notif_sched',
      adm_msg: 'notif_adm_msg', adm_hw: 'notif_adm_hw', adm_valid: 'notif_adm_valid', adm_reg: 'notif_adm_reg', adm_task: 'notif_adm_task',
      prog_week: 'notif_prog_week', adm_recap: 'notif_adm_recap', adm_crash: 'notif_adm_crash',
      coran: 'notif_coran', prog_eve: 'notif_prog_eve', cours_prep: 'notif_cours_prep', adm_bilan: 'notif_adm_bilan',
      // 👨‍👩‍👧 Espace parents (2026-10-28)
      par_bilan: 'notif_par_bilan', par_abs: 'notif_par_abs', adm_abs: 'notif_adm_abs', adm_par: 'notif_adm_par',
      // 👪 Devoirs des enfants (2026-11-18) : à part des devoirs du parent lui-même
      par_dev: 'notif_par_dev', par_rap: 'notif_par_rap',
      // 🏅 Note pour évaluation (16/12)
      eval: 'notif_eval', par_eval: 'notif_par_eval',
      // 📿 Rappels doux de la carte Dhikr (2026-11-27)
      dhikr_matin: 'notif_dhikr_matin', dhikr_soir: 'notif_dhikr_soir', dhikr_nuit: 'notif_dhikr_nuit', dhikr_vendredi: 'notif_dhikr_vendredi',
    };
    const prefColumn = typeof category === 'string' ? CATEGORY_COLUMNS[category] : undefined;
    if (prefColumn && targetIds.length > 0) {
      const parisHour = Number(new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris', hour: '2-digit', hourCycle: 'h23' }).format(new Date()));
      // Heures du mode calme choisies par chaque élève (par défaut 21 h – 8 h), y compris par-dessus minuit
      const inQuiet = (start: number, end: number) =>
        start === end ? false : start < end ? parisHour >= start && parisHour < end : parisHour >= start || parisHour < end;
      const { data: prefs } = await supabase
        .from('notification_preferences')
        .select(`user_id, quiet_mode, quiet_start, quiet_end, ${prefColumn}`)
        .in('user_id', targetIds);
      const blocked = new Set(
        (prefs || [])
          .filter((p: Record<string, unknown> & { quiet_mode?: boolean; quiet_start?: number; quiet_end?: number }) => p[prefColumn] === false || (p.quiet_mode === true && inQuiet(p.quiet_start ?? 21, p.quiet_end ?? 8)))
          .map((p: { user_id: string }) => p.user_id)
      );
      targetIds = targetIds.filter(id => !blocked.has(id));
      if (targetIds.length === 0) {
        return new Response(
          JSON.stringify({ success: true, sent: 0, total: 0, reason: 'coupé par les réglages' }),
          { headers: { ...getCorsHeaders(req), 'Content-Type': 'application/json' } }
        );
      }
    }

    // Query subscriptions filtered by is_active
    const { data: subscriptions, error } = await supabase
      .from('push_subscriptions')
      .select('*')
      .in('user_id', targetIds)
      .eq('is_active', true);

    if (error || !subscriptions || subscriptions.length === 0) {
      console.log('NO_SUBS_FOUND', error?.message || 'empty');
      return new Response(
        JSON.stringify({ success: true, sent: 0, total: 0, reason: error?.message || 'no subscriptions' }),
        { headers: { ...getCorsHeaders(req), 'Content-Type': 'application/json' } }
      );
    }

    const sanitizedTag = (tag || 'dini-bismillah')
      .replace(/[^a-zA-Z0-9-]/g, '').substring(0, 32) || 'dini-bismillah';

    // Destination quand on touche la notification : celle donnée par l'envoyeur, sinon selon la catégorie
    // (avant : aucune destination → toutes les notifications ramenaient à l'accueil)
    const DEFAULT_URLS: Record<string, string> = {
      msg: '/?open=messages', adm_msg: '/?open=messages',
      hw_new: '/?open=devoirs', hw_rem: '/?open=devoirs', hw_res: '/?open=devoirs',
      lesson: '/nourania', adm_hw: '/?admin=cahier-texte', adm_reg: '/?admin=users', adm_task: '/?open=todo',
      prog_week: '/?open=devoirs', adm_recap: '/?admin=cahier-texte', adm_crash: '/monitoring',
      coran: '/coran?tab=programme', prog_eve: '/?open=devoirs', cours_prep: '/?open=devoirs', adm_bilan: '/admin?section=bilan-trimestriel',
      par_bilan: '/?espace=parents', par_abs: '/', adm_abs: '/admin?section=attendance', adm_par: '/admin?section=students',
      par_dev: '/?open=enfants', par_rap: '/?open=enfants',
      eval: '/', par_eval: '/?espace=parents',
    };
    const givenData = (data && typeof data === 'object') ? data as Record<string, unknown> : {};
    const url = typeof givenData.url === 'string' ? givenData.url
      : typeof body.url === 'string' ? body.url
      : (typeof category === 'string' && DEFAULT_URLS[category]) || '/';

    const payload = {
      title,
      body: notifBody || '',
      tag: sanitizedTag,
      data: { ...givenData, url },
      icon: '/icon-192.png',
      badge: '/icon-192.png',
      vibrate: [200, 100, 200],
      requireInteraction: false
    };

    // Réglage « Silencieux (vibration seulement) »
    const { data: silentPrefs } = await supabase
      .from('notification_preferences').select('user_id').eq('notif_silent', true)
      .in('user_id', subscriptions.map((s: { user_id: string }) => s.user_id));
    const silentIds = new Set((silentPrefs || []).map((p: { user_id: string }) => p.user_id));

    // Messages au prénom de chaque élève (2026-10-08) : {prenom}, {e} (« e » pour une fille), {forme garçon|forme fille}
    const needsName = /\{prenom\}|\{e\}|\{[^{}|]*\|[^{}|]*\}/.test(`${title} ${notifBody || ''}`);
    const people = new Map<string, { full_name: string | null; gender: string | null }>();
    if (needsName) {
      const { data: profs } = await supabase.from('profiles').select('user_id, full_name, gender')
        .in('user_id', [...new Set(subscriptions.map((s: { user_id: string }) => s.user_id))]);
      for (const p of (profs || []) as { user_id: string; full_name: string | null; gender: string | null }[]) people.set(p.user_id, p);
    }
    const personalize = (text: string, userIdOf: string) => {
      const who = people.get(userIdOf);
      const prenom = (who?.full_name || '').trim().split(/\s+/)[0] || '';
      const girl = who?.gender === 'fille';
      let out = text.replace(/\{([^{}|]*)\|([^{}|]*)\}/g, (_m: string, m: string, f: string) => (girl ? f : m)).replace(/\{e\}/g, girl ? 'e' : '');
      if (!prenom) out = out.replace(/\{prenom\},\s*/g, '').replace(/,\s*\{prenom\}/g, '').replace(/\s*\{prenom\}/g, '');
      return out.replace(/\{prenom\}/g, prenom).replace(/\s{2,}/g, ' ').trim();
    };

    const results = await Promise.all(
      subscriptions.map(async (sub) => {
        const own = needsName ? { ...payload, title: personalize(title, sub.user_id), body: personalize(notifBody || '', sub.user_id) } : payload;
        const result = await sendPushToEndpoint(
          { endpoint: sub.endpoint, p256dh: sub.p256dh, auth: sub.auth_key },
          silentIds.has(sub.user_id) ? { ...own, silent: true } : own, vapidPublicKey, vapidPrivateKey
        );
        return result;
      })
    );

    // Log all errors for debugging
    const errorsArray: { endpoint: string; error?: string; statusCode?: number }[] = [];
    results.forEach((r, i) => {
      if (!r.success) {
        const errObj = {
          endpoint: subscriptions[i].endpoint?.substring(0, 80),
          error: r.error,
          statusCode: r.statusCode,
        };
        errorsArray.push(errObj);
        console.error('PUSH_SEND_ERROR', JSON.stringify(errObj));
      }
    });

    // Clean expired subscriptions (410 or 404)
    const expiredEndpoints = subscriptions
      .filter((_, i) => results[i].statusCode === 410 || results[i].statusCode === 404)
      .map(sub => sub.endpoint);
    if (expiredEndpoints.length > 0) {
      await supabase.from('push_subscriptions').delete().in('endpoint', expiredEndpoints);
    }

    const successCount = results.filter(r => r.success).length;

    // Log to notification_history (only use columns that exist in the table)
    if (successCount > 0) {
      await supabase.from('notification_history').insert({
        title,
        body: notifBody || '',
        type: type || 'push',
        target_type: sendToAll ? 'all' : (userId ? 'user' : 'group'),
        target_user_id: userId || null,
        successful_sends: successCount,
        total_recipients: subscriptions.length,
      }).then(({ error: histErr }) => {
        if (histErr) console.error('HISTORY_INSERT_ERROR', histErr.message);
      });
    }

    return new Response(
      JSON.stringify({
        success: true,
        sent: successCount,
        total: subscriptions.length,
        cleaned: expiredEndpoints.length,
        errors: errorsArray,
      }),
      { headers: { ...getCorsHeaders(req), 'Content-Type': 'application/json' } }
    );
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    console.error('Error:', message);
    return new Response(
      JSON.stringify({ error: message }),
      { status: 500, headers: { ...getCorsHeaders(req), 'Content-Type': 'application/json' } }
    );
  }
});
