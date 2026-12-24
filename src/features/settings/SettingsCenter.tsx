import React, { useRef, useState } from 'react';
import {
  AlertTriangle,
  Download,
  Keyboard,
  Leaf,
  Moon,
  RotateCcw,
  Sun,
  Upload,
} from 'lucide-react';
import { CloudSyncCard } from '@/components/ui/CloudSyncCard';
import { Card, Keycap, Modal } from '@/components/ui/primitives';
import { validateBackupPayload } from '@/db/database';
import { useMathStore } from '@/stores/useMathStore';
import type { AnkiExportScope, AppTheme, PacePreset } from '@/types';

const THEME_PREVIEWS: Array<{ id: AppTheme; name: string; desc: string; bg: string; fg: string; accent: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'paper', name: '暖纸演算', desc: '经典草稿暖白 + 靛蓝墨水', bg: '#FAF8F3', fg: '#1A1917', accent: '#1E40AF', icon: Sun },
  { id: 'midnight', name: '深夜草稿', desc: '黑板深蓝 + 暖白粉笔字', bg: '#0C1118', fg: '#F1EEE8', accent: '#60A5FA', icon: Moon },
  { id: 'forest', name: '护眼墨韵', desc: '柔和豆沙绿 + 松墨正文', bg: '#EDF3EE', fg: '#192D21', accent: '#15803D', icon: Leaf },
];

const PACE_PRESETS: Array<{ id: PacePreset; name: string; desc: string }> = [
  { id: 'gentle', name: '佛系护航', desc: '新 8 / 复 40 / 微目标 3' },
  { id: 'steady', name: '稳扎稳打', desc: '新 15 / 复 80 / 微目标 5' },
  { id: 'sprint', name: '硬核冲刺', desc: '新 25 / 复 120 / 微目标 8' },
];

export function SettingsCenter(): React.ReactElement {
  const settings = useMathStore((s) => s.settings);
  const updateSettings = useMathStore((s) => s.updateSettings);
  const applyPacePreset = useMathStore((s) => s.applyPacePreset);
  const exportUserData = useMathStore((s) => s.exportUserData);
  const importUserData = useMathStore((s) => s.importUserData);
  const exportAnkiDeck = useMathStore((s) => s.exportAnkiDeck);
  const resetAllProgress = useMathStore((s) => s.resetAllProgress);
  const showToast = useMathStore((s) => s.showToast);

  const [resetModalOpen, setResetModalOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleExportJson = async (): Promise<void> => {
    const payload = await exportUserData();
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `kaoyanmath-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('JSON 全量备份已下载', 'success');
  };

  const handleImportJson = async (e: React.ChangeEvent<HTMLInputElement>): Promise<void> => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = validateBackupPayload(JSON.parse(text));
      await importUserData(parsed, 'merge');
      showToast('备份已安全合并导入', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : '备份文件格式无效', 'error');
    }
  };

  const handleExportAnki = (scope: AnkiExportScope): void => {
    const tsv = exportAnkiDeck(scope);
    const blob = new Blob([tsv], { type: 'text/tab-separated-values;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `kaoyanmath-anki-${scope}.tsv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`已导出 Anki TSV（${scope}）`, 'success');
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6 pb-12">
      {/* Multi-device Sync */}
      <CloudSyncCard />

      {/* 3 Editorial Theme Previews */}
      <Card className="space-y-4">
        <h3 className="font-editorial text-base font-bold text-ink">演算主题配色</h3>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {THEME_PREVIEWS.map((t) => {
            const Icon = t.icon;
            const active = settings.theme === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => void updateSettings({ theme: t.id })}
                className="overflow-hidden rounded-2xl border p-3.5 text-left transition-all"
                style={{
                  borderColor: active ? 'var(--accent-primary)' : 'var(--border-default)',
                  boxShadow: active ? '0 0 0 2px var(--accent-primary-soft)' : undefined,
                  backgroundColor: 'var(--bg-surface)',
                }}
              >
                <div
                  className="mb-3 flex h-12 items-center justify-between rounded-xl px-3"
                  style={{ backgroundColor: t.bg, color: t.fg }}
                >
                  <span className="font-editorial text-sm font-bold">∫ f(x)dx</span>
                  <span className="h-3.5 w-3.5 rounded-full" style={{ backgroundColor: t.accent }} />
                </div>
                <div className="flex items-center gap-1.5 text-xs font-bold text-ink">
                  <Icon className="h-3.5 w-3.5" />
                  {t.name}
                </div>
                <p className="mt-0.5 text-[11px] text-ink-muted">{t.desc}</p>
              </button>
            );
          })}
        </div>
      </Card>

      {/* SZU Target & Pace Presets */}
      <Card className="space-y-4">
        <h3 className="font-editorial text-base font-bold text-ink">深圳大学备考目标与节奏</h3>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="space-y-1 text-xs">
            <span className="font-medium text-ink-secondary">目标院校</span>
            <input
              type="text"
              value={settings.targetSchool}
              onChange={(e) => void updateSettings({ targetSchool: e.target.value })}
              className="w-full rounded-xl border border-edge bg-surface px-3 py-2 text-sm text-ink outline-none focus:border-accent"
            />
          </label>
          <label className="space-y-1 text-xs">
            <span className="font-medium text-ink-secondary">目标初试日期</span>
            <input
              type="date"
              value={settings.examDate}
              onChange={(e) => void updateSettings({ examDate: e.target.value })}
              className="w-full rounded-xl border border-edge bg-surface px-3 py-2 font-mono-tech text-sm text-ink outline-none focus:border-accent"
            />
          </label>
          <label className="space-y-1 text-xs">
            <span className="font-medium text-ink-secondary">目标分数（满分 150）</span>
            <input
              type="number"
              min={60}
              max={150}
              value={settings.targetScore}
              onChange={(e) => void updateSettings({ targetScore: Math.max(60, Math.min(150, Number(e.target.value) || 120)) })}
              className="w-full rounded-xl border border-edge bg-surface px-3 py-2 font-mono-tech text-sm text-ink outline-none focus:border-accent"
            />
          </label>
          <div className="space-y-1 text-xs">
            <span className="font-medium text-ink-secondary">快速切换备考节奏</span>
            <div className="grid grid-cols-3 gap-1.5">
              {PACE_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => void applyPacePreset(p.id)}
                  title={p.desc}
                  className="rounded-xl border border-edge bg-subtle px-2 py-2 text-xs font-medium text-ink hover:border-accent"
                >
                  {p.name}
                </button>
              ))}
            </div>
          </div>
        </div>
      </Card>

      {/* FSRS-6 Tuning */}
      <Card className="space-y-4">
        <h3 className="font-editorial text-base font-bold text-ink">FSRS-6 算法与专注体验</h3>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="space-y-1.5 text-xs">
            <div className="flex justify-between">
              <span className="font-medium text-ink-secondary">目标记忆留存率</span>
              <span className="font-mono-tech font-bold text-accent">
                {Math.round(settings.requestRetention * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0.8}
              max={0.97}
              step={0.01}
              value={settings.requestRetention}
              onChange={(e) => void updateSettings({ requestRetention: Number(e.target.value) })}
              className="w-full"
            />
          </label>

          <label className="space-y-1 text-xs">
            <span className="font-medium text-ink-secondary">每日新公式上限</span>
            <input
              type="number"
              min={1}
              max={80}
              value={settings.dailyNewLimit}
              onChange={(e) => void updateSettings({ dailyNewLimit: Math.max(1, Math.min(80, Number(e.target.value) || 15)) })}
              className="w-full rounded-xl border border-edge bg-surface px-3 py-2 font-mono-tech text-sm text-ink outline-none focus:border-accent"
            />
          </label>
        </div>

        <div className="flex flex-wrap gap-4 pt-1 text-xs text-ink-secondary">
          <label className="inline-flex cursor-pointer items-center gap-2">
            <input
              type="checkbox"
              checked={settings.soundEffects}
              onChange={(e) => void updateSettings({ soundEffects: e.target.checked })}
            />
            翻卡与答题反馈音效
          </label>
          <label className="inline-flex cursor-pointer items-center gap-2">
            <input
              type="checkbox"
              checked={settings.microLoopEnabled}
              onChange={(e) => void updateSettings({ microLoopEnabled: e.target.checked })}
            />
            每 7 张开启巩固微闭环
          </label>
          <label className="inline-flex cursor-pointer items-center gap-2">
            <input
              type="checkbox"
              checked={settings.celebrationEffects}
              onChange={(e) => void updateSettings({ celebrationEffects: e.target.checked })}
            />
            里程碑轻庆贺提醒
          </label>
        </div>
      </Card>

      {/* Export / Import / Reset */}
      <Card className="space-y-4">
        <h3 className="font-editorial text-base font-bold text-ink">数据备份与 Anki 导出</h3>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => void handleExportJson()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-edge bg-subtle px-3.5 py-2 text-xs font-semibold text-ink hover:border-edge-strong"
          >
            <Download className="h-3.5 w-3.5" />
            导出 JSON 全量备份
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-edge bg-subtle px-3.5 py-2 text-xs font-semibold text-ink hover:border-edge-strong"
          >
            <Upload className="h-3.5 w-3.5" />
            合并导入 JSON
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json"
            onChange={(e) => void handleImportJson(e)}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => handleExportAnki('math1-exclusive')}
            className="rounded-xl border border-edge bg-surface px-3 py-2 text-xs font-medium text-ink-secondary hover:border-edge-strong"
          >
            导出 Anki（数一专属）
          </button>
          <button
            type="button"
            onClick={() => handleExportAnki('starred')}
            className="rounded-xl border border-edge bg-surface px-3 py-2 text-xs font-medium text-ink-secondary hover:border-edge-strong"
          >
            导出 Anki（星标）
          </button>
          <button
            type="button"
            onClick={() => void updateSettings({ onboardingDone: false })}
            className="rounded-xl border border-edge bg-surface px-3 py-2 text-xs font-medium text-accent hover:border-accent"
          >
            重看首次引导
          </button>
          <button
            type="button"
            onClick={() => setResetModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium"
            style={{
              backgroundColor: 'var(--accent-crimson-soft)',
              borderColor: 'var(--accent-crimson-border)',
              color: 'var(--accent-crimson)',
            }}
          >
            <RotateCcw className="h-3.5 w-3.5" />
            重置全部进度
          </button>
        </div>
      </Card>

      {/* Keyboard Shortcuts Reference */}
      <Card className="space-y-3">
        <div className="flex items-center gap-2">
          <Keyboard className="h-4 w-4 text-ink-muted" />
          <h3 className="font-editorial text-base font-bold text-ink">全局快捷键速查</h3>
        </div>
        <div className="grid grid-cols-1 gap-2 text-xs text-ink-secondary sm:grid-cols-2">
          <div className="flex items-center justify-between rounded-xl bg-subtle px-3 py-2">
            <span>全局命令面板 / 公式秒搜</span>
            <Keycap>Ctrl+K</Keycap>
          </div>
          <div className="flex items-center justify-between rounded-xl bg-subtle px-3 py-2">
            <span>呼出 / 收起演算草稿纸</span>
            <Keycap>D</Keycap>
          </div>
          <div className="flex items-center justify-between rounded-xl bg-subtle px-3 py-2">
            <span>公式翻面查看答案</span>
            <Keycap>Space</Keycap>
          </div>
          <div className="flex items-center justify-between rounded-xl bg-subtle px-3 py-2">
            <span>两阶提示阶梯（直觉/口诀）</span>
            <Keycap>H</Keycap>
          </div>
          <div className="flex items-center justify-between rounded-xl bg-subtle px-3 py-2">
            <span>FSRS 四档评分</span>
            <span className="font-mono-tech">1 / 2 / 3 / 4</span>
          </div>
          <div className="flex items-center justify-between rounded-xl bg-subtle px-3 py-2">
            <span>撤销评分 / 标星 / 斩公式</span>
            <span className="font-mono-tech">Z / S / M</span>
          </div>
        </div>
      </Card>

      <Modal
        open={resetModalOpen}
        onClose={() => setResetModalOpen(false)}
        title="确认重置全部本地学习进度？"
        subtitle="建议先点击「导出 JSON 全量备份」留存历史记录"
      >
        <div className="space-y-4">
          <div
            className="flex items-start gap-2.5 rounded-xl border p-3 text-xs"
            style={{
              backgroundColor: 'var(--accent-crimson-soft)',
              borderColor: 'var(--accent-crimson-border)',
              color: 'var(--accent-crimson)',
            }}
          >
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>此操作将清空公式记忆进度、错题本、复习记录、热力图与个人笔记，无法撤销。</span>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setResetModalOpen(false)}
              className="rounded-xl border border-edge bg-surface px-4 py-2 text-xs font-medium text-ink"
            >
              取消
            </button>
            <button
              type="button"
              onClick={() => {
                void resetAllProgress().then(() => {
                  setResetModalOpen(false);
                  showToast('已重置全部本地学习进度', 'info');
                });
              }}
              className="rounded-xl px-4 py-2 text-xs font-semibold text-ink-inverse"
              style={{ backgroundColor: 'var(--accent-crimson)' }}
            >
              确认清空重置
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
