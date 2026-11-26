/**
 * MotionAI Studio (motionaistudio.cloud) — Shared Supabase Client & Data Layer
 * Connects to aquaai.vn's Supabase project (omqyvuwdyqpolvxbntru) using
 * isolated motion_* tables + atomic SECURITY DEFINER RPCs.
 */

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.4';

export const SUPABASE_URL = 'https://omqyvuwdyqpolvxbntru.supabase.co';
export const SUPABASE_ANON_KEY = 'sb_publishable_mx4GztfvRIdSDKGG3JNPGw_C3Pa8G3s';
export const ADMIN_EMAILS = ['traderfinn0312@gmail.com', 'dinhhoangvan.hh@gmail.com'];
export const AQUA_ADMIN_MOTION_URL = 'https://aquaai.vn/admin?app=motion';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        storageKey: 'motion_sb_auth',
    },
});

export function toCompatTimestamp(isoVal) {
    if (!isoVal) return null;
    if (typeof isoVal === 'object' && typeof isoVal.toMillis === 'function') return isoVal;
    const ms = typeof isoVal === 'number' ? isoVal : Date.parse(String(isoVal));
    if (!Number.isFinite(ms)) return null;
    const seconds = Math.floor(ms / 1000);
    const iso = new Date(ms).toISOString();
    return {
        seconds,
        _seconds: seconds,
        toDate: () => new Date(ms),
        toMillis: () => ms,
        valueOf: () => ms,
        toISOString: () => iso,
        toString: () => iso,
    };
}

export function mapMotionUserRow(row) {
    if (!row) return null;
    const extra = (row.extra && typeof row.extra === 'object') ? row.extra : {};
    return {
        ...extra,
        uid: row.id,
        id: row.id,
        authUserId: row.auth_user_id || null,
        email: row.email || '',
        displayName: row.display_name || (row.email ? row.email.split('@')[0] : ''),
        photoURL: row.photo_url || '',
        coins: Number(row.coins ?? 0),
        role: row.role || 'user',
        apiKey: row.api_key || '',
        referralCode: row.referral_code || '',
        referredBy: row.referred_by || '',
        promo1CoinCount: Number(row.promo_1_coin_count ?? 0),
        promo1CoinLastDay: row.promo_1_coin_last_day || '',
        createdAt: toCompatTimestamp(row.created_at),
        updatedAt: toCompatTimestamp(row.updated_at),
    };
}

export function mapMotionOrderRow(row) {
    if (!row) return null;
    const extra = (row.extra && typeof row.extra === 'object') ? row.extra : {};
    return {
        ...extra,
        id: row.id,
        userId: row.user_id || '',
        userEmail: row.user_email || '',
        userName: row.user_name || '',
        packageName: row.package_name || '',
        status: row.status || 'pending',
        modelId: row.model_id || '',
        renderProvider: row.render_provider || '',
        maxVideoSec: row.max_video_sec ?? null,
        qualityMode: row.quality_mode || '',
        quality: row.quality || '',
        aspectRatio: row.aspect_ratio || '16:9',
        vaeResolution: row.vae_resolution || '',
        vaeDurationSec: row.vae_duration_sec ?? null,
        serviceType: row.service_type || '',
        serviceLabel: row.service_label || '',
        characterImageLink: row.character_image_link || '',
        referenceVideoLink: row.reference_video_link || '',
        resultLink: row.result_link || '',
        costCoins: Number(row.cost_coins ?? 0),
        promo1Coin: Boolean(row.promo_1_coin),
        roboneoTrial: Boolean(row.roboneo_trial),
        isBatchChannel: Boolean(row.is_batch_channel),
        batchChannelRunId: row.batch_channel_run_id || '',
        clientVersion: row.client_version ?? null,
        referer: row.referer || '',
        adminNote: row.admin_note || '',
        systemNote: row.system_note || '',
        errorMessage: row.error_message || '',
        submittedAt: toCompatTimestamp(row.submitted_at),
        createdAt: toCompatTimestamp(row.created_at),
        updatedAt: toCompatTimestamp(row.updated_at),
    };
}

export function mapMotionTopupRow(row) {
    if (!row) return null;
    const extra = (row.extra && typeof row.extra === 'object') ? row.extra : {};
    return {
        ...extra,
        id: row.id,
        userId: row.user_id || '',
        userEmail: row.user_email || '',
        userName: row.user_name || '',
        packageId: row.package_id || '',
        packageName: row.package_name || '',
        coins: Number(row.coins ?? 0),
        amount: Number(row.amount ?? 0),
        currency: row.currency || 'VND',
        transferContent: row.transfer_content || '',
        status: row.status || 'pending',
        isAutomated: row.is_automated !== false,
        gateway: row.gateway || 'casso',
        createdAt: toCompatTimestamp(row.created_at),
        updatedAt: toCompatTimestamp(row.updated_at),
    };
}

export function mapReferralEarningRow(row) {
    if (!row) return null;
    return {
        id: row.id,
        topupId: row.topup_id || row.id,
        referrerId: row.referrer_id || '',
        referrerName: row.referrer_name || '',
        referrerEmail: row.referrer_email || '',
        referredUserId: row.referred_user_id || '',
        referredUserEmail: row.referred_user_email || '',
        referredUserName: row.referred_user_name || '',
        baseCoins: Number(row.base_coins ?? 0),
        baseAmount: Number(row.base_amount ?? 0),
        commissionCoins: Number(row.commission_coins ?? 0),
        commissionAmount: Number(row.commission_amount ?? 0),
        commissionRate: Number(row.commission_rate ?? 0.10),
        currency: row.currency || 'VND',
        gateway: row.gateway || 'casso',
        payoutStatus: row.payout_status || 'credited',
        createdAt: toCompatTimestamp(row.created_at),
    };
}

export function mapBatchConfigRow(row) {
    if (!row) return null;
    const extra = (row.extra && typeof row.extra === 'object') ? row.extra : {};
    return {
        ...extra,
        id: row.id,
        channelUrl: row.channel_url || '',
        channelUsername: row.channel_username || '',
        sourceMode: row.source_mode || '',
        templateImageUrl: row.template_image_url || '',
        wardrobeReplace: row.wardrobe_replace || 'full',
        batchModelKey: row.batch_model_key || 'ad10',
        modelId: row.model_id || '',
        renderProvider: row.render_provider || '',
        serviceLabel: row.service_label || '',
        costCoins: row.cost_coins != null ? Number(row.cost_coins) : null,
        maxVideoSec: row.max_video_sec ?? null,
        vaeDurationSec: row.vae_duration_sec ?? null,
        vaeResolution: row.vae_resolution || '',
        cronHour: row.cron_hour ?? 3,
        frameSec: row.frame_sec != null ? Number(row.frame_sec) : 2.5,
        enabled: Boolean(row.enabled),
        selectedOrderIds: Array.isArray(row.selected_order_ids) ? row.selected_order_ids : [],
        activeRunId: row.active_run_id || '',
        activeRunPhase: row.active_run_phase || '',
        activeRunStatus: row.active_run_status || '',
        activeRunVideosFound: row.active_run_videos_found ?? 0,
        activeRunOrdersCreated: row.active_run_orders_created ?? 0,
        activeRunErrors: Array.isArray(row.active_run_errors) ? row.active_run_errors : [],
        runNowRequestedAt: toCompatTimestamp(row.run_now_requested_at),
        runNowHandledAt: toCompatTimestamp(row.run_now_handled_at),
        runNowMode: row.run_now_mode || '',
        lastRunAt: toCompatTimestamp(row.last_run_at),
        lastRunStatus: row.last_run_status || '',
        lastRunMessage: row.last_run_message || '',
        lastDailyCronDateVN: row.last_daily_cron_date_vn || '',
        yesterdayVideoCount: row.yesterday_video_count ?? 0,
        createdBy: row.created_by || '',
        createdByEmail: row.created_by_email || '',
        createdByName: row.created_by_name || '',
        startedAt: toCompatTimestamp(row.started_at),
        updatedAt: toCompatTimestamp(row.updated_at),
    };
}

export function batchConfigPayloadToRow(configId, payload) {
    const nowIso = new Date().toISOString();
    const row = {
        id: configId,
        enabled: Boolean(payload.enabled),
        channel_url: payload.channelUrl || '',
        channel_username: payload.channelUsername || '',
        template_image_url: payload.templateImageUrl || '',
        source_mode: payload.sourceMode || 'tiktok',
        batch_model_key: payload.batchModelKey || 'ad10',
        model_id: String(payload.modelId || ''),
        render_provider: payload.renderProvider || '',
        vae_duration_sec: payload.vaeDurationSec ?? null,
        vae_resolution: payload.vaeResolution || '',
        max_video_sec: payload.maxVideoSec ?? null,
        cost_coins: payload.costCoins != null ? Number(payload.costCoins) : null,
        service_label: payload.serviceLabel || '',
        cron_hour: payload.cronHour ?? 3,
        yesterday_video_count: payload.yesterdayVideoCount ?? 0,
        wardrobe_replace: payload.wardrobeReplace || 'full',
        frame_sec: payload.frameSec != null ? Number(payload.frameSec) : 2.5,
        selected_order_ids: Array.isArray(payload.selectedOrderIds) ? payload.selectedOrderIds : [],
        created_by: payload.createdBy || configId,
        created_by_email: (payload.createdByEmail || '').trim().toLowerCase(),
        created_by_name: payload.createdByName || '',
        updated_at: nowIso,
    };
    if (payload.setStartedAt) {
        row.started_at = nowIso;
    }
    if (payload.triggerRun) {
        row.run_now_requested_at = nowIso;
        row.run_now_mode = payload.runNowMode || 'full';
        row.active_run_status = payload.activeRunStatus || 'queued';
        row.active_run_phase = payload.activeRunPhase || '';
        row.active_run_videos_found = 0;
        row.active_run_orders_created = 0;
        row.active_run_errors = [];
    }
    return row;
}

function generateId(prefix = 'ms_') {
    const arr = new Uint8Array(10);
    if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
        crypto.getRandomValues(arr);
    } else {
        for (let i = 0; i < arr.length; i++) arr[i] = Math.floor(Math.random() * 256);
    }
    return prefix + Array.from(arr, (b) => b.toString(16).padStart(2, '0')).join('');
}

export const motionApi = {
    supabase,

    async signInWithGoogle() {
        const redirectTo = window.location.origin + window.location.pathname;
        const { error } = await supabase.auth.signInWithOAuth({
            provider: 'google',
            options: {
                redirectTo,
                queryParams: { prompt: 'select_account' },
            },
        });
        if (error) throw error;
    },

    async signOut() {
        const { error } = await supabase.auth.signOut();
        if (error) throw error;
    },

    onAuthChange(cb) {
        let lastSessionUid = '__INIT__';
        const emit = (session) => {
            const uid = session?.user?.id || null;
            if (uid === lastSessionUid) return;
            lastSessionUid = uid;
            cb(session?.user || null, session || null);
        };

        supabase.auth.getSession().then(({ data }) => {
            emit(data?.session || null);
        }).catch((err) => {
            console.error('[MotionSB] getSession failed:', err);
            emit(null);
        });

        const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
            if (event === 'SIGNED_OUT') {
                lastSessionUid = '__SIGNED_OUT__';
                emit(null);
            } else if (event === 'SIGNED_IN' || event === 'INITIAL_SESSION' || event === 'USER_UPDATED') {
                emit(session || null);
            }
        });

        return () => sub?.subscription?.unsubscribe?.();
    },

    async linkOrCreateUser(pendingRefCode = null) {
        const { data, error } = await supabase.rpc('motion_link_or_create_user', {
            p_referred_by: pendingRefCode || null,
        });
        if (error) throw error;
        return {
            user: mapMotionUserRow(data?.user),
            isNew: Boolean(data?.is_new),
            isReferralAllowed: true,
            isBatchChannelAllowed: Boolean(data?.is_batch_channel_allowed),
        };
    },

    async getUserProfile(uid) {
        const { data, error } = await supabase
            .from('motion_users')
            .select('*')
            .eq('id', uid)
            .maybeSingle();
        if (error) throw error;
        return mapMotionUserRow(data);
    },

    subscribeUserProfile(uid, onData) {
        let stopped = false;
        let lastJson = '';

        const pull = async () => {
            if (stopped) return;
            try {
                const u = await motionApi.getUserProfile(uid);
                if (!u || stopped) return;
                const sig = `${u.coins}|${u.role}|${u.apiKey}|${u.referralCode}|${u.displayName}|${u.promo1CoinCount}|${u.promo1CoinLastDay}`;
                if (sig !== lastJson) {
                    lastJson = sig;
                    onData(u);
                }
            } catch (e) {
                console.warn('[MotionSB] profile pull:', e.message);
            }
        };

        pull();

        const channel = supabase
            .channel(`motion-user-${uid}`)
            .on(
                'postgres_changes',
                { event: '*', schema: 'public', table: 'motion_users', filter: `id=eq.${uid}` },
                (payload) => {
                    if (stopped || !payload?.new) return;
                    const u = mapMotionUserRow(payload.new);
                    if (!u) return;
                    const sig = `${u.coins}|${u.role}|${u.apiKey}|${u.referralCode}|${u.displayName}|${u.promo1CoinCount}|${u.promo1CoinLastDay}`;
                    lastJson = sig;
                    onData(u);
                }
            )
            .subscribe();

        const timer = setInterval(() => {
            const topupOpen = document.getElementById('topup-modal')?.style?.display === 'flex';
            if (topupOpen) pull();
        }, 4000);

        return () => {
            stopped = true;
            clearInterval(timer);
            supabase.removeChannel(channel);
        };
    },

    async fetchMyOrders(uid, maxRows = 200) {
        const { data, error } = await supabase
            .from('motion_orders')
            .select('*')
            .eq('user_id', uid)
            .order('created_at', { ascending: false })
            .limit(maxRows);
        if (error) throw error;
        return (data || []).map(mapMotionOrderRow);
    },

    async getOrderById(orderId) {
        const { data, error } = await supabase
            .from('motion_orders')
            .select('*')
            .eq('id', orderId)
            .maybeSingle();
        if (error) throw error;
        return mapMotionOrderRow(data);
    },

    subscribeMyOrders(uid, onList) {
        let stopped = false;
        let byId = new Map();
        let initialized = false;

        const emit = (changes = []) => {
            if (stopped) return;
            const list = Array.from(byId.values()).sort(
                (a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0)
            );
            onList(list, changes);
        };

        const pull = async () => {
            if (stopped) return;
            try {
                const rows = await motionApi.fetchMyOrders(uid, 200);
                if (stopped) return;
                const changes = [];
                const nextMap = new Map();
                for (const r of rows) {
                    nextMap.set(r.id, r);
                    if (initialized) {
                        const prev = byId.get(r.id);
                        if (prev && prev.status !== r.status) {
                            changes.push({ type: 'modified', doc: r });
                        }
                    }
                }
                byId = nextMap;
                initialized = true;
                emit(changes);
            } catch (e) {
                console.warn('[MotionSB] orders pull:', e.message);
            }
        };

        pull();

        const channel = supabase
            .channel(`motion-orders-${uid}`)
            .on(
                'postgres_changes',
                { event: '*', schema: 'public', table: 'motion_orders', filter: `user_id=eq.${uid}` },
                (payload) => {
                    if (stopped) return;
                    if (payload.eventType === 'DELETE') {
                        const oldId = payload.old?.id;
                        if (oldId && byId.has(oldId)) {
                            byId.delete(oldId);
                            emit([]);
                        }
                        return;
                    }
                    const mapped = mapMotionOrderRow(payload.new);
                    if (!mapped) return;
                    const prev = byId.get(mapped.id);
                    const changes = [];
                    if (initialized && prev && prev.status !== mapped.status) {
                        changes.push({ type: 'modified', doc: mapped });
                    }
                    byId.set(mapped.id, mapped);
                    emit(changes);
                }
            )
            .subscribe();

        const timer = setInterval(() => {
            const hasActive = Array.from(byId.values()).some(
                (o) => o.status === 'pending' || o.status === 'processing'
            );
            if (hasActive) pull();
        }, 12000);

        return () => {
            stopped = true;
            clearInterval(timer);
            supabase.removeChannel(channel);
        };
    },

    async createOrderAtomic(orderPayload, costCoins, isPromo1Coin = false, promoDay = null, maxPromoTotal = 3) {
        const { data, error } = await supabase.rpc('motion_create_order', {
            p_order: orderPayload,
            p_cost_coins: Number(costCoins),
            p_is_promo_1_coin: Boolean(isPromo1Coin),
            p_promo_day: promoDay,
            p_max_promo_total: Number(maxPromoTotal || 3),
        });
        if (error) throw error;
        return data; // { order_id, remaining_coins }
    },

    async fetchMyTopups(uid, maxRows = 200) {
        const { data, error } = await supabase
            .from('motion_topups')
            .select('*')
            .eq('user_id', uid)
            .order('created_at', { ascending: false })
            .limit(maxRows);
        if (error) throw error;
        return (data || []).map(mapMotionTopupRow);
    },

    subscribeMyTopups(uid, onList) {
        let stopped = false;
        let prevStatuses = new Map();
        let initialized = false;

        const pull = async () => {
            if (stopped) return;
            try {
                const rows = await motionApi.fetchMyTopups(uid, 200);
                if (stopped) return;
                const changes = [];
                const nextStatuses = new Map();
                for (const r of rows) {
                    nextStatuses.set(r.id, r.status);
                    if (initialized) {
                        const prev = prevStatuses.get(r.id);
                        if (prev && prev !== r.status) {
                            changes.push({ type: 'modified', doc: r });
                        }
                    }
                }
                prevStatuses = nextStatuses;
                initialized = true;
                onList(rows, changes);
            } catch (e) {
                console.warn('[MotionSB] topups pull:', e.message);
            }
        };

        pull();

        const timer = setInterval(() => {
            const topupOpen = document.getElementById('topup-modal')?.style?.display === 'flex';
            const topupPageOpen = document.getElementById('topup-history-page')?.style?.display === 'block';
            if (topupOpen || topupPageOpen) pull();
        }, 5000);

        return () => {
            stopped = true;
            clearInterval(timer);
        };
    },

    async createOrReusePendingTopup(user, pkg, prefix = 'MS') {
        const { data: existingRows, error: qErr } = await supabase
            .from('motion_topups')
            .select('*')
            .eq('user_id', user.uid)
            .eq('status', 'pending')
            .eq('package_name', pkg.name)
            .order('created_at', { ascending: false })
            .limit(1);
        if (qErr) throw qErr;

        const genCode = () => {
            const randomStr = Math.random().toString(36).substring(2, 6).toUpperCase();
            return `${prefix}${pkg.coins}${randomStr}`;
        };

        if (existingRows && existingRows.length > 0) {
            const existing = existingRows[0];
            const staleCoins = Number(existing.coins) !== Number(pkg.coins);
            const staleAmount = Number(existing.amount) !== Number(pkg.amount);
            const badPrefix = !String(existing.transfer_content || '').toUpperCase().startsWith(prefix);
            if (staleCoins || staleAmount || badPrefix) {
                const transferContent = genCode();
                const { error: uErr } = await supabase
                    .from('motion_topups')
                    .update({
                        package_id: pkg.id || '',
                        coins: pkg.coins,
                        amount: pkg.amount,
                        transfer_content: transferContent,
                        updated_at: new Date().toISOString(),
                    })
                    .eq('id', existing.id);
                if (uErr) throw uErr;
                return { topupId: existing.id, transferContent, reused: true, updated: true };
            }
            return { topupId: existing.id, transferContent: existing.transfer_content, reused: true, updated: false };
        }

        const topupId = generateId('tp_');
        const transferContent = genCode();
        const nowIso = new Date().toISOString();
        const { error: iErr } = await supabase.from('motion_topups').insert({
            id: topupId,
            site: 'motion',
            user_id: user.uid,
            user_email: (user.email || '').trim().toLowerCase(),
            user_name: user.displayName || '',
            package_id: pkg.id || '',
            package_name: pkg.name,
            coins: pkg.coins,
            amount: pkg.amount,
            currency: 'VND',
            transfer_content: transferContent,
            status: 'pending',
            is_automated: true,
            gateway: 'casso',
            created_at: nowIso,
            updated_at: nowIso,
        });
        if (iErr) throw iErr;
        return { topupId, transferContent, reused: false, updated: false };
    },

    async ensureReferralCode(generateFn) {
        for (let attempt = 0; attempt < 5; attempt++) {
            const candidate = generateFn();
            const { data, error } = await supabase.rpc('motion_ensure_referral_code', {
                p_candidate: candidate,
            });
            if (!error && data) return String(data);
            const msg = String(error?.message || '');
            if (msg.includes('duplicate key') || msg.includes('unique')) continue;
            throw error;
        }
        throw new Error('Could not allocate unique referral code after 5 attempts');
    },

    subscribeReferralEarnings(uid, onRows, onError) {
        let stopped = false;
        const pull = async () => {
            if (stopped) return;
            try {
                const { data, error } = await supabase
                    .from('motion_referral_earnings')
                    .select('*')
                    .eq('referrer_id', uid)
                    .order('created_at', { ascending: false })
                    .limit(200);
                if (error) throw error;
                if (!stopped) onRows((data || []).map(mapReferralEarningRow));
            } catch (e) {
                if (!stopped && onError) onError(e);
            }
        };
        pull();
        const timer = setInterval(() => {
            if (document.getElementById('referral-page')?.style?.display === 'block') pull();
        }, 15000);
        return () => {
            stopped = true;
            clearInterval(timer);
        };
    },

    async getBatchChannelConfig(configId) {
        const { data, error } = await supabase
            .from('motion_batch_channel_config')
            .select('*')
            .eq('id', configId)
            .maybeSingle();
        if (error) throw error;
        return mapBatchConfigRow(data);
    },

    async upsertBatchChannelConfig(configId, payload) {
        const row = batchConfigPayloadToRow(configId, payload);
        const { error } = await supabase
            .from('motion_batch_channel_config')
            .upsert(row, { onConflict: 'id' });
        if (error) throw error;
    },

    async updateBatchChannelCronHour(configId, cronHour) {
        const { error } = await supabase
            .from('motion_batch_channel_config')
            .update({ cron_hour: Number(cronHour), updated_at: new Date().toISOString() })
            .eq('id', configId);
        if (error) throw error;
    },

    subscribeBatchChannelConfig(configId, onCfg, onError) {
        let stopped = false;
        const pull = async () => {
            if (stopped) return;
            try {
                const cfg = await motionApi.getBatchChannelConfig(configId);
                if (!stopped) onCfg(cfg);
            } catch (e) {
                if (!stopped && onError) onError(e);
            }
        };
        pull();
        const timer = setInterval(() => {
            const modalOpen = document.getElementById('batch-channel-modal')?.style?.display === 'flex';
            if (modalOpen) pull();
        }, 4000);
        return () => {
            stopped = true;
            clearInterval(timer);
        };
    },

    async setApiKey(newKey) {
        const { data, error } = await supabase.rpc('motion_set_api_key', {
            p_api_key: newKey,
        });
        if (error) throw error;
        return String(data || newKey);
    },
};
