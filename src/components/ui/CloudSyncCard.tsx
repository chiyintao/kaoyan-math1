import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Cloud, QrCode, RefreshCw, Smartphone, Wifi } from 'lucide-react';
import { Badge, Card } from '@/components/ui/primitives';
import {
  checkLanSyncStatus,
  decodePairingCode,
  encodePairingCode,
  loadSyncConfig,
  saveSyncConfig,
  syncWithGitHubGist,
  syncWithLanServer,
  type LanSyncStatus,
  type SyncConfig,
} from '@/engine/cloudSync';
import { useMathStore } from '@/stores/useMathStore';

/**
 * Multi-device sync card: GitHub Secret Gist + KYLX1: QR pairing + LAN /api/sync + PWA install tips.
 */
export function CloudSyncCard(): React.ReactElement {
  const showToast = useMathStore((s) => s.showToast);

  const [config, setConfig] = useState<SyncConfig>(() => loadSyncConfig());
  const [lanStatus, setLanStatus] = useState<LanSyncStatus | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [pairInput, setPairInput] = useState('');
  const [qrDataUrl, setQrDataUrl] = useState<string>('');

  useEffect(() => {
    void checkLanSyncStatus().then(setLanStatus);
  }, []);

  useEffect(() => {
    if (!config.githubToken || !config.gistId) {
      setQrDataUrl('');
      return;
    }
    const code = encodePairingCode(config.githubToken, config.gistId);
    void QRCode.toDataURL(code, { width: 168, margin: 1 })
      .then(setQrDataUrl)
      .catch(() => setQrDataUrl(''));
  }, [config.githubToken, config.gistId]);

  const updateCfg = (patch: Partial<SyncConfig>): void => {
    const next = saveSyncConfig(patch);
    setConfig(next);
  };

  const handleSyncGist = async (): Promise<void> => {
    if (!config.githubToken) {
      showToast('请先填写 GitHub Personal Access Token（需 gist 权限）', 'warning');
      return;
    }
    setSyncing(true);
    try {
      const st = useMathStore.getState();
      const res = await syncWithGitHubGist(
        config,
        () => st.exportUserData(),
        (payload) => st.importUserData(payload, 'replace'),
      );
      if (res.gistId && res.gistId !== config.gistId) {
        updateCfg({ gistId: res.gistId, lastSyncedAt: res.syncedAt, provider: 'github-gist' });
      } else {
        updateCfg({ lastSyncedAt: res.syncedAt, provider: 'github-gist' });
      }
      showToast(`Gist 同步完成（已合并 ${res.progressCount} 条公式进度）`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'GitHub Gist 同步失败', 'error');
    } finally {
      setSyncing(false);
    }
  };

  const handleSyncLan = async (): Promise<void> => {
    setSyncing(true);
    try {
      const st = useMathStore.getState();
      const res = await syncWithLanServer(
        () => st.exportUserData(),
        (payload) => st.importUserData(payload, 'replace'),
      );
      updateCfg({ lastSyncedAt: res.syncedAt, provider: 'lan' });
      showToast(`局域网同步完成（已合并 ${res.progressCount} 条公式进度）`, 'success');
      void checkLanSyncStatus().then(setLanStatus);
    } catch (err) {
      showToast(err instanceof Error ? err.message : '局域网同步失败', 'error');
    } finally {
      setSyncing(false);
    }
  };

  const handleApplyPairingCode = (): void => {
    try {
      const decoded = decodePairingCode(pairInput.trim());
      updateCfg({
        provider: 'github-gist',
        githubToken: decoded.token,
        gistId: decoded.gistId,
      });
      setPairInput('');
      showToast('已解析配对码，点击「立即同步」即可合并进度', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : '配对码格式无效（应以 KYLX1: 开头）', 'error');
    }
  };

  return (
    <Card className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Cloud className="h-5 w-5 text-accent" />
          <div>
            <h3 className="font-editorial text-base font-bold text-ink">三端云同步与离线安装</h3>
            <p className="text-xs text-ink-muted">PC · 手机 · 平板通过 GitHub Secret Gist 或局域网确定性合并进度</p>
          </div>
        </div>
        {config.lastSyncedAt && (
          <Badge tone="emerald" className="font-mono-tech">
            上次 {new Date(config.lastSyncedAt).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })}
          </Badge>
        )}
      </div>

      {/* LAN Sync */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-edge-subtle bg-subtle p-4">
        <div className="flex items-start gap-2.5">
          <Wifi className="mt-0.5 h-4 w-4 shrink-0" style={{ color: lanStatus?.available ? 'var(--accent-emerald)' : 'var(--text-muted)' }} />
          <div>
            <div className="flex items-center gap-2 text-xs font-bold text-ink">
              局域网 Wi-Fi 直连同步
              <Badge tone={lanStatus?.available ? 'emerald' : 'neutral'}>
                {lanStatus?.available ? '本机服务在线' : '未连接本地服务'}
              </Badge>
            </div>
            <p className="mt-0.5 text-[11px] text-ink-muted">
              运行 start-lan.bat 后手机扫码访问同一 Wi-Fi，自动写入 .sync-data/snapshot.json
            </p>
          </div>
        </div>
        <button
          type="button"
          disabled={syncing || !lanStatus?.available}
          onClick={() => void handleSyncLan()}
          className="inline-flex items-center gap-1.5 rounded-xl border border-edge bg-surface px-3.5 py-2 text-xs font-semibold text-ink hover:border-edge-strong disabled:opacity-50"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${syncing ? 'animate-spin' : ''}`} />
          局域网同步
        </button>
      </div>

      {/* GitHub Secret Gist */}
      <div className="space-y-3 rounded-2xl border border-edge-subtle bg-subtle p-4">
        <div className="flex items-center justify-between gap-2">
          <div className="text-xs font-bold text-ink">GitHub Secret Gist 跨网同步</div>
          <label className="inline-flex cursor-pointer items-center gap-1.5 text-[11px] text-ink-secondary">
            <input
              type="checkbox"
              checked={config.autoSync}
              onChange={(e) => updateCfg({ autoSync: e.target.checked })}
            />
            启动自动静默合并
          </label>
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <input
            type="password"
            value={config.githubToken}
            onChange={(e) => updateCfg({ githubToken: e.target.value })}
            placeholder="GitHub PAT (仅需 gist 权限)"
            className="rounded-xl border border-edge bg-surface px-3 py-2 text-xs text-ink outline-none focus:border-accent"
          />
          <input
            type="text"
            value={config.gistId}
            onChange={(e) => updateCfg({ gistId: e.target.value })}
            placeholder="Gist ID（首次留空自动创建私有 Gist）"
            className="rounded-xl border border-edge bg-surface px-3 py-2 font-mono-tech text-xs text-ink outline-none focus:border-accent"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={syncing}
            onClick={() => void handleSyncGist()}
            className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-ink-inverse hover:opacity-90 disabled:opacity-60"
            style={{ backgroundColor: 'var(--accent-primary)' }}
          >
            <RefreshCw className={`h-3.5 w-3.5 ${syncing ? 'animate-spin' : ''}`} />
            立即合并同步 Gist
          </button>
        </div>

        {/* KYLX1: QR Pairing */}
        <div className="flex flex-col gap-3 border-t border-edge-subtle pt-3 sm:flex-row sm:items-center">
          <div className="flex-1 space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-ink">
              <QrCode className="h-3.5 w-3.5 text-accent" />
              KYLX1: 设备配对码
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={pairInput}
                onChange={(e) => setPairInput(e.target.value)}
                placeholder="粘贴来自另一台设备的 KYLX1:... 配对码"
                className="flex-1 rounded-xl border border-edge bg-surface px-3 py-1.5 font-mono-tech text-[11px] text-ink outline-none focus:border-accent"
              />
              <button
                type="button"
                onClick={handleApplyPairingCode}
                className="rounded-xl border border-edge bg-surface px-3 py-1.5 text-xs font-medium text-ink hover:border-edge-strong"
              >
                导入
              </button>
            </div>
          </div>

          {qrDataUrl && (
            <img
              src={qrDataUrl}
              alt="KYLX1 配对二维码"
              className="h-24 w-24 shrink-0 rounded-xl border border-edge bg-white p-1"
            />
          )}
        </div>
      </div>

      {/* Mobile Install Guide */}
      <div className="rounded-2xl border border-edge-subtle bg-subtle/70 p-4 text-xs text-ink-secondary">
        <div className="mb-1.5 flex items-center gap-1.5 font-bold text-ink">
          <Smartphone className="h-4 w-4 text-emerald-ink" />
          添加到手机 / iPad 主屏幕（离线秒开 App）
        </div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <div>
            <strong className="text-ink">iPhone / iPad (Safari)：</strong>
            点击底部「分享」图标 →「添加到主屏幕」，即可全屏离线刷公式与手写草稿纸。
          </div>
          <div>
            <strong className="text-ink">Android (Chrome / Edge)：</strong>
            点击右上角菜单「⋮」→「安装应用 / 添加到主屏幕」，支持离线缓存全部题库。
          </div>
        </div>
      </div>
    </Card>
  );
}
