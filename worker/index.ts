/// <reference path="../worker-configuration.d.ts" />

export interface PartnerPrivacyConfig {
  shareFertility: boolean;
  shareSymptoms: boolean;
  shareMoods: boolean;
  shareNotes: boolean;
  shareIntimacy: boolean;
}

export interface PartnerSosSignal {
  kind: string;
  label: string;
  note?: string;
  createdAt: string;
}

export interface PartnerAckSignal {
  message: string;
  createdAt: string;
}

interface VaultRow {
  id: string;
  owner_token_hash: string;
  partner_token_hash: string;
  state_json: string;
  partner_privacy_json: string;
  partner_sos_json: string | null;
  partner_ack_json: string | null;
  revision: number;
  created_at: string;
  updated_at: string;
}

const MAX_BODY_BYTES = 512 * 1024; // 512 KB bounded JSON guard
const TOKEN_ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';

const DEFAULT_PARTNER_PRIVACY: PartnerPrivacyConfig = {
  shareFertility: true,
  shareSymptoms: true,
  shareMoods: true,
  shareNotes: false,
  shareIntimacy: false,
};

function generateSecureCode(prefix: string, groups: number, groupLen: number): string {
  const total = groups * groupLen;
  const bytes = new Uint8Array(total);
  crypto.getRandomValues(bytes);
  const parts: string[] = [prefix];
  let idx = 0;
  for (let g = 0; g < groups; g++) {
    let chunk = '';
    for (let c = 0; c < groupLen; c++) {
      chunk += TOKEN_ALPHABET[bytes[idx++] % TOKEN_ALPHABET.length];
    }
    parts.push(chunk);
  }
  return parts.join('-');
}

async function sha256Hex(input: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(input.trim().toUpperCase()));
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

async function timingSafeHexEqual(a: string, b: string): Promise<boolean> {
  const enc = new TextEncoder();
  const [ha, hb] = await Promise.all([
    crypto.subtle.digest('SHA-256', enc.encode(a)),
    crypto.subtle.digest('SHA-256', enc.encode(b)),
  ]);
  return crypto.subtle.timingSafeEqual(ha, hb);
}

function corsHeadersFor(request: Request): Record<string, string> {
  const origin = request.headers.get('Origin') || '';
  const allowedOrigins = new Set([
    'https://underland.jaguar009.workers.dev',
    'https://jaguar009.github.io',
    'http://localhost:5173',
    'http://127.0.0.1:5173',
    'http://127.0.0.1:4173',
  ]);
  const allowOrigin = allowedOrigins.has(origin) ? origin : 'https://underland.jaguar009.workers.dev';
  return {
    'Access-Control-Allow-Origin': allowOrigin,
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, X-Underland-Token',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };
}

function jsonResponse(
  request: Request,
  data: unknown,
  status = 200
): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...corsHeadersFor(request),
    },
  });
}

async function readBoundedJson<T>(request: Request): Promise<T | null> {
  const contentLen = Number(request.headers.get('Content-Length') || '0');
  if (contentLen > MAX_BODY_BYTES) {
    throw new Error('PAYLOAD_TOO_LARGE');
  }
  const text = await request.text();
  if (text.length > MAX_BODY_BYTES) {
    throw new Error('PAYLOAD_TOO_LARGE');
  }
  if (!text.trim()) return null;
  return JSON.parse(text) as T;
}

/**
 * Server-side privacy filter: strips sensitive fields BEFORE sending vault state to Partner role.
 * Owner PIN hash is ALWAYS stripped from Partner payload.
 */
function filterStateForPartner(
  rawState: Record<string, unknown>,
  privacy: PartnerPrivacyConfig
): Record<string, unknown> {
  const rawLogs = (rawState.logs && typeof rawState.logs === 'object'
    ? rawState.logs
    : {}) as Record<string, Record<string, unknown>>;

  const filteredLogs: Record<string, Record<string, unknown>> = {};
  for (const [dateKey, log] of Object.entries(rawLogs)) {
    if (!log || typeof log !== 'object') continue;
    const cleanLog: Record<string, unknown> = {
      date: dateKey,
      flow: log.flow ?? 'none',
      clots: Boolean(log.clots),
      forceCycleStart: Boolean(log.forceCycleStart),
      cervicalMucus: privacy.shareFertility ? (log.cervicalMucus ?? 'none') : 'none',
      vaginalSensation: privacy.shareFertility ? (log.vaginalSensation ?? 'none') : 'none',
      ovulationTest: privacy.shareFertility ? (log.ovulationTest ?? 'none') : 'none',
      bbt: privacy.shareFertility ? (log.bbt ?? null) : null,
      bbtDisturbed: privacy.shareFertility ? Boolean(log.bbtDisturbed) : false,
      cramps: privacy.shareSymptoms ? (log.cramps ?? 0) : 0,
      symptoms: privacy.shareSymptoms && Array.isArray(log.symptoms) ? log.symptoms : [],
      moods: privacy.shareMoods && Array.isArray(log.moods) ? log.moods : [],
      stressLevel: privacy.shareMoods ? (log.stressLevel ?? 0) : 0,
      medications: privacy.shareSymptoms && Array.isArray(log.medications) ? log.medications : [],
      disruptors: privacy.shareSymptoms && Array.isArray(log.disruptors) ? log.disruptors : [],
      sleepHours: privacy.shareSymptoms ? (log.sleepHours ?? null) : null,
      waterGlasses: privacy.shareSymptoms ? (log.waterGlasses ?? null) : null,
      intimacy: privacy.shareIntimacy ? (log.intimacy ?? 'none') : 'none',
      pregnancyTest: privacy.shareIntimacy ? (log.pregnancyTest ?? 'none') : 'none',
      notes: privacy.shareNotes ? (log.notes ?? '') : '',
    };
    filteredLogs[dateKey] = cleanLog;
  }

  const rawSettings = (rawState.settings && typeof rawState.settings === 'object'
    ? rawState.settings
    : {}) as Record<string, unknown>;

  const safeSettings = {
    ...rawSettings,
    pinHash: null, // Never expose owner's local PIN hash to partner
    onboardingDone: true,
    isDemoData: false,
  };

  return {
    schemaVersion: 1,
    logs: filteredLogs,
    settings: safeSettings,
  };
}

async function resolveVaultByToken(
  env: Env,
  rawToken: string | null
): Promise<{ row: VaultRow; role: 'owner' | 'partner' } | null> {
  if (!rawToken || rawToken.trim().length < 8) return null;
  const tokenHash = await sha256Hex(rawToken);
  const row = await env.DB.prepare(
    `SELECT * FROM vaults WHERE owner_token_hash = ?1 OR partner_token_hash = ?1 LIMIT 1`
  )
    .bind(tokenHash)
    .first<VaultRow>();

  if (!row) return null;

  const isOwner = await timingSafeHexEqual(tokenHash, row.owner_token_hash);
  if (isOwner) return { row, role: 'owner' };

  const isPartner = await timingSafeHexEqual(tokenHash, row.partner_token_hash);
  if (isPartner) return { row, role: 'partner' };

  return null;
}

function parseJsonSafe<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default {
  async fetch(request: Request, env: Env, _ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);

    // Handle CORS preflight cleanly
    if (request.method === 'OPTIONS' && url.pathname.startsWith('/api/')) {
      return new Response(null, { status: 204, headers: corsHeadersFor(request) });
    }

    if (!url.pathname.startsWith('/api/')) {
      // Static assets fallback (Cloudflare serves static assets at the edge automatically)
      return env.ASSETS.fetch(request);
    }

    try {
      // 1. Health endpoint
      if (url.pathname === '/api/health' && request.method === 'GET') {
        const ping = await env.DB.prepare('SELECT 1 AS ok').first<{ ok: number }>();
        return jsonResponse(request, {
          ok: ping?.ok === 1,
          service: 'underland-worker',
          timestamp: new Date().toISOString(),
        });
      }

      // 2. Create a new private Cloud Vault (Owner iPhone)
      if (url.pathname === '/api/vault/create' && request.method === 'POST') {
        const body = await readBoundedJson<{
          state?: Record<string, unknown>;
          partnerPrivacy?: Partial<PartnerPrivacyConfig>;
        }>(request);

        const initialState = body?.state && typeof body.state === 'object'
          ? body.state
          : { schemaVersion: 1, logs: {}, settings: {} };

        const privacy: PartnerPrivacyConfig = {
          ...DEFAULT_PARTNER_PRIVACY,
          ...(body?.partnerPrivacy || {}),
        };

        const vaultId = crypto.randomUUID();
        const ownerToken = generateSecureCode('OWN', 3, 4);
        const partnerToken = generateSecureCode('LUNA', 3, 4);

        const [ownerHash, partnerHash] = await Promise.all([
          sha256Hex(ownerToken),
          sha256Hex(partnerToken),
        ]);

        const now = new Date().toISOString();
        await env.DB.prepare(
          `INSERT INTO vaults (
            id, owner_token_hash, partner_token_hash, state_json, partner_privacy_json,
            partner_sos_json, partner_ack_json, revision, created_at, updated_at
          ) VALUES (?1, ?2, ?3, ?4, ?5, NULL, NULL, 1, ?6, ?6)`
        )
          .bind(
            vaultId,
            ownerHash,
            partnerHash,
            JSON.stringify(initialState),
            JSON.stringify(privacy),
            now
          )
          .run();

        console.log(JSON.stringify({ event: 'vault_created', vaultId }));

        return jsonResponse(
          request,
          {
            ok: true,
            vaultId,
            role: 'owner',
            ownerToken,
            partnerToken,
            partnerPrivacy: privacy,
            revision: 1,
            updatedAt: now,
          },
          201
        );
      }

      // Authenticated vault endpoints require X-Underland-Token
      const token = request.headers.get('X-Underland-Token');
      const auth = await resolveVaultByToken(env, token);
      if (!auth) {
        return jsonResponse(
          request,
          { error: 'Llave no encontrada o revocada. Verifica el código.' },
          401
        );
      }

      const { row, role } = auth;
      const privacy = parseJsonSafe<PartnerPrivacyConfig>(
        row.partner_privacy_json,
        DEFAULT_PARTNER_PRIVACY
      );
      const partnerSos = parseJsonSafe<PartnerSosSignal | null>(row.partner_sos_json, null);
      const partnerAck = parseJsonSafe<PartnerAckSignal | null>(row.partner_ack_json, null);

      // 3. Read Vault (Owner gets full state; Partner gets server-filtered privacy state)
      if (url.pathname === '/api/vault' && request.method === 'GET') {
        const parsedState = parseJsonSafe<Record<string, unknown>>(row.state_json, {
          schemaVersion: 1,
          logs: {},
          settings: {},
        });

        return jsonResponse(request, {
          ok: true,
          vaultId: row.id,
          role,
          state: role === 'owner' ? parsedState : filterStateForPartner(parsedState, privacy),
          partnerPrivacy: privacy,
          partnerSos,
          partnerAck,
          revision: row.revision,
          updatedAt: row.updated_at,
        });
      }

      // 4. Owner Sync (push updated state & privacy settings)
      if (url.pathname === '/api/vault/sync' && request.method === 'PUT') {
        if (role !== 'owner') {
          return jsonResponse(request, { error: 'Solo la propietaria puede guardar cambios.' }, 403);
        }
        const body = await readBoundedJson<{
          state: Record<string, unknown>;
          partnerPrivacy?: Partial<PartnerPrivacyConfig>;
          expectedRevision?: number;
        }>(request);

        if (!body?.state || typeof body.state !== 'object') {
          return jsonResponse(request, { error: 'Estado inválido.' }, 400);
        }

        // Optimistic concurrency check so a second owner device never silently overwrites newer logs
        if (typeof body.expectedRevision === 'number' && body.expectedRevision < row.revision) {
          const latestState = parseJsonSafe<Record<string, unknown>>(row.state_json, {});
          return jsonResponse(
            request,
            {
              error: 'conflict',
              message: 'Hay una versión más reciente en la nube.',
              revision: row.revision,
              updatedAt: row.updated_at,
              state: latestState,
              partnerPrivacy: privacy,
              partnerSos,
              partnerAck,
            },
            409
          );
        }

        const nextPrivacy: PartnerPrivacyConfig = body.partnerPrivacy
          ? { ...privacy, ...body.partnerPrivacy }
          : privacy;
        const now = new Date().toISOString();
        const nextRev = row.revision + 1;

        await env.DB.prepare(
          `UPDATE vaults
           SET state_json = ?1, partner_privacy_json = ?2, revision = ?3, updated_at = ?4
           WHERE id = ?5`
        )
          .bind(
            JSON.stringify(body.state),
            JSON.stringify(nextPrivacy),
            nextRev,
            now,
            row.id
          )
          .run();

        return jsonResponse(request, {
          ok: true,
          revision: nextRev,
          updatedAt: now,
          partnerPrivacy: nextPrivacy,
        });
      }

      // 5. Owner live SOS signal ("Necesito bolsa de calor / mimos / antojo / espacio")
      if (url.pathname === '/api/vault/sos' && request.method === 'POST') {
        if (role !== 'owner') {
          return jsonResponse(request, { error: 'Solo la propietaria puede enviar señal SOS.' }, 403);
        }
        const body = await readBoundedJson<{
          clear?: boolean;
          kind?: string;
          label?: string;
          note?: string;
        }>(request);

        const now = new Date().toISOString();
        const nextSos: PartnerSosSignal | null = body?.clear
          ? null
          : {
              kind: String(body?.kind || 'care').slice(0, 32),
              label: String(body?.label || 'Necesito un poco de cariño hoy').slice(0, 120),
              note: body?.note ? String(body.note).slice(0, 200) : undefined,
              createdAt: now,
            };
        const nextRev = row.revision + 1;

        await env.DB.prepare(
          `UPDATE vaults
           SET partner_sos_json = ?1, partner_ack_json = NULL, revision = ?2, updated_at = ?3
           WHERE id = ?4`
        )
          .bind(nextSos ? JSON.stringify(nextSos) : null, nextRev, now, row.id)
          .run();

        console.log(JSON.stringify({ event: 'sos_updated', vaultId: row.id, cleared: !nextSos }));

        return jsonResponse(request, {
          ok: true,
          partnerSos: nextSos,
          partnerAck: null,
          revision: nextRev,
          updatedAt: now,
        });
      }

      // 6. Partner Acknowledgment ("¡Recibido! En camino con té y mantas ♡")
      if (url.pathname === '/api/vault/ack' && request.method === 'POST') {
        const body = await readBoundedJson<{ message?: string }>(request);
        const now = new Date().toISOString();
        const ack: PartnerAckSignal = {
          message: String(body?.message || 'Recibido, amor. Ya voy por ti ♡').slice(0, 140),
          createdAt: now,
        };
        const nextRev = row.revision + 1;

        await env.DB.prepare(
          `UPDATE vaults
           SET partner_ack_json = ?1, revision = ?2, updated_at = ?3
           WHERE id = ?4`
        )
          .bind(JSON.stringify(ack), nextRev, now, row.id)
          .run();

        return jsonResponse(request, {
          ok: true,
          partnerAck: ack,
          revision: nextRev,
          updatedAt: now,
        });
      }

      // 7. Rotate / Revoke Partner Code (Owner only)
      if (url.pathname === '/api/vault/rotate-partner' && request.method === 'POST') {
        if (role !== 'owner') {
          return jsonResponse(request, { error: 'Solo la propietaria puede rotar el código de pareja.' }, 403);
        }
        const newPartnerToken = generateSecureCode('LUNA', 3, 4);
        const newPartnerHash = await sha256Hex(newPartnerToken);
        const now = new Date().toISOString();

        await env.DB.prepare(
          `UPDATE vaults SET partner_token_hash = ?1, updated_at = ?2 WHERE id = ?3`
        )
          .bind(newPartnerHash, now, row.id)
          .run();

        console.log(JSON.stringify({ event: 'partner_token_rotated', vaultId: row.id }));

        return jsonResponse(request, {
          ok: true,
          partnerToken: newPartnerToken,
          updatedAt: now,
        });
      }

      // 8. Permanently delete cloud vault (Owner only)
      if (url.pathname === '/api/vault' && request.method === 'DELETE') {
        if (role !== 'owner') {
          return jsonResponse(request, { error: 'Solo la propietaria puede eliminar la bóveda.' }, 403);
        }
        await env.DB.prepare(`DELETE FROM vaults WHERE id = ?1`).bind(row.id).run();
        console.log(JSON.stringify({ event: 'vault_deleted', vaultId: row.id }));
        return jsonResponse(request, { ok: true });
      }

      return jsonResponse(request, { error: 'Ruta API no encontrada.' }, 404);
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      if (msg === 'PAYLOAD_TOO_LARGE') {
        return jsonResponse(request, { error: 'El respaldo excede el límite permitido.' }, 413);
      }
      console.error(JSON.stringify({ event: 'api_error', path: url.pathname, error: msg }));
      return jsonResponse(request, { error: 'Error interno en el servidor de Underland.' }, 500);
    }
  },
} satisfies ExportedHandler<Env>;
