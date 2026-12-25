import React, { useRef, useState } from 'react';
import {
  Download,
  Leaf,
  Moon,
  RotateCcw,
  SlidersHorizontal,
  Sun,
  Upload,
  Video,
} from 'lucide-react';
import { CloudSyncCard } from '@/components/ui/CloudSyncCard';
import { Card } from '@/components/ui/primitives';
import { useMathStore } from '@/stores/useMathStore';
import type {
  AnkiExportScope,
  AppTheme,
  BackupPayload,
  CalculusTeacherId,
  LinearTeacherId,
  ProbabilityTeacherId,
} from '@/types';

const THEME_OPTIONS: readonly { id: AppTheme; label: string; desc: string; Icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'paper', label: '暖纸演算', desc: '模拟草稿纸暖白底色，久看柔和', Icon: Sun },
  { id: 'midnight', label: '深夜草稿', desc: '低眩光暗色黑板，适合夜间专注', Icon: Moon },
  { id: 'forest', label: '护眼墨韵', desc: '豆沙青墨色调，缓解长期阅读疲劳', Icon: Leaf },
];

export function SettingsCenter(): React.ReactElement {
  const settings = useMathStore((s) => s.settings);
  const updateSettings = useMathStore((s) => s.updateSettings);
  const exportUserData = useMathStore((s) => s.exportUserData);
  const importUserData = useMathStore((s) => s.importUserData);
  const exportAnkiDeck = useMathStore((s) => s.exportAnkiDeck);
  const resetAllProgress = useMathStore((s) => s.resetAllProgress);
  const showToast = useMathStore((s) => s.showToast);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const handleExportJson = async (): Promise<void> => {
    const payload = await exportUserData();
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `kaoyan-math1-v3-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('已导出 v3.0 完整 JSON 备份', 'success');
  };

  const handleImportJson = async (e: React.ChangeEvent<HTMLInputElement>): Promise<void> => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as BackupPayload;
      await importUserData(parsed, 'merge');
      showToast('已合并导入备份进度', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : '导入失败，请确认 JSON 文件有效', 'error');
    } finally {
      e.target.value = '';
    }
  };

  const handleExportAnki = (scope: AnkiExportScope): void => {
    const tsv = exportAnkiDeck(scope);
    const blob = new Blob([tsv], { type: 'text/tab-separated-values;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `kaoyan-math1-${scope}.tsv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`已导出 ${scope} Anki TSV 卡片`, 'success');
  };

  return (
    <div className="mx-auto max-w-4xl space-y-5 pb-12">
      {/* Exam Goal Settings (Universal — zero school hardcoding) */}
      <Card className="space-y-4">
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="h-5 w-5 text-accent" />
          <div>
            <h2 className="font-editorial text-base font-bold text-ink">考研数学一（301）目标与偏好</h2>
            <p className="text-xs text-ink-muted">所有设置仅保存在本地设备，可通过下方云同步跨端合并</p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className="space-y-1 text-xs">
            <span className="font-semibold text-ink">目标初试日期</span>
            <input
              type="date"
              value={settings.examDate}
              onChange={(e) => void updateSettings({ examDate: e.target.value })}
              className="w-full rounded-xl border border-edge bg-surface px-3 py-2 font-mono-tech text-xs text-ink outline-none focus:border-accent"
            />
          </label>
          <label className="space-y-1 text-xs">
            <span className="font-semibold text-ink">目标分数（满分 150）</span>
            <div className="flex items-center gap-2">
              <input
                type="number"
                min={60}
                max={150}
                value={settings.targetScore}
                onChange={(e) =>
                  void updateSettings({
                    targetScore: Math.max(60, Math.min(150, Number(e.target.value) || 120)),
                  })
                }
                className="w-28 rounded-xl border border-edge bg-surface px-3 py-2 font-mono-tech text-xs text-ink outline-none focus:border-accent"
              />
              {[105, 120, 135].map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => void updateSettings({ targetScore: s })}
                  className="rounded-lg border border-edge-subtle bg-subtle px-2.5 py-1.5 font-mono-tech text-xs font-semibold text-ink-secondary hover:border-accent"
                >
                  {s}
                </button>
              ))}
            </div>
          </label>
        </div>

        <label className="block space-y-1 text-xs">
          <span className="font-semibold text-ink">个人备考备忘（选填，留空不显示）</span>
          <input
            type="text"
            value={settings.personalGoalNote ?? ''}
            onChange={(e) => void updateSettings({ personalGoalNote: e.target.value })}
            placeholder="例如：每天上午 8:30–11:30 固定学数学一"
            className="w-full rounded-xl border border-edge bg-surface px-3.5 py-2 text-xs text-ink outline-none focus:border-accent"
          />
        </label>
      </Card>

      {/* Preferred Teachers per Subject */}
      <Card className="space-y-4">
        <div className="flex items-center gap-2">
          <Video className="h-5 w-5 text-emerald-ink" />
          <div>
            <h3 className="font-editorial text-base font-bold text-ink">默认配套网课老师偏好</h3>
            <p className="text-xs text-ink-muted">决定每节精讲教室「配套网课」栏默认展开的 B 站搜索链接</p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <label className="space-y-1 text-xs">
            <span className="font-semibold text-ink">高等数学</span>
            <select
              value={settings.preferredTeachers.calculus}
              onChange={(e) =>
                void updateSettings({
                  preferredTeachers: {
                    ...settings.preferredTeachers,
                    calculus: e.target.value as CalculusTeacherId,
                  },
                })
              }
              className="w-full rounded-xl border border-edge bg-surface px-3 py-2 text-xs text-ink"
            >
              <option value="wuzhongxiang">武忠祥（稳健题型派）</option>
              <option value="zhangyu">张宇（直观拔高派）</option>
              <option value="tangjiafeng">汤家凤（地毯式基础）</option>
              <option value="songhao">宋浩（同济教材精讲）</option>
            </select>
          </label>
          <label className="space-y-1 text-xs">
            <span className="font-semibold text-ink">线性代数</span>
            <select
              value={settings.preferredTeachers.linear}
              onChange={(e) =>
                void updateSettings({
                  preferredTeachers: {
                    ...settings.preferredTeachers,
                    linear: e.target.value as LinearTeacherId,
                  },
                })
              }
              className="w-full rounded-xl border border-edge bg-surface px-3 py-2 text-xs text-ink"
            >
              <option value="liyongle">李永乐（权威体系派）</option>
              <option value="fanghao">方浩（几何整体派）</option>
              <option value="songhao">宋浩（零基板书精讲）</option>
            </select>
          </label>
          <label className="space-y-1 text-xs">
            <span className="font-semibold text-ink">概率论与数理统计</span>
            <select
              value={settings.preferredTeachers.probability}
              onChange={(e) =>
                void updateSettings({
                  preferredTeachers: {
                    ...settings.preferredTeachers,
                    probability: e.target.value as ProbabilityTeacherId,
                  },
                })
              }
              className="w-full rounded-xl border border-edge bg-surface px-3 py-2 text-xs text-ink"
            >
              <option value="yubingsen">余丙森（数一统计透彻）</option>
              <option value="fanghao">方浩（大白话建模）</option>
              <option value="songhao">宋浩（经典全集精讲）</option>
            </select>
          </label>
        </div>
      </Card>

      {/* Theme Picker */}
      <Card className="space-y-3">
        <h3 className="font-editorial text-base font-bold text-ink">三套演算主题</h3>
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          {THEME_OPTIONS.map(({ id, label, desc, Icon }) => {
            const active = settings.theme === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => void updateSettings({ theme: id })}
                className="flex flex-col items-start gap-1 rounded-2xl border p-3.5 text-left transition-all"
                style={
                  active
                    ? { backgroundColor: 'var(--accent-primary-soft)', borderColor: 'var(--accent-primary-border)' }
                    : { backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-subtle)' }
                }
              >
                <div className="flex items-center gap-2 text-sm font-bold text-ink">
                  <Icon className="h-4 w-4 text-accent" />
                  <span>{label}</span>
                </div>
                <p className="text-[11px] text-ink-muted">{desc}</p>
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 gap-3 border-t border-edge-subtle pt-3 sm:grid-cols-2">
          <label className="space-y-1 text-xs">
            <span className="font-semibold text-ink">
              错题 FSRS 目标留存率：{Math.round(settings.requestRetention * 100)}%
            </span>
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
          <label className="flex items-center justify-between rounded-xl bg-subtle px-3.5 py-2 text-xs">
            <span className="font-semibold text-ink">进入教室默认开启右侧分屏草稿纸（桌面/iPad）</span>
            <input
              type="checkbox"
              checked={settings.splitPaneDefault}
              onChange={(e) => void updateSettings({ splitPaneDefault: e.target.checked })}
            />
          </label>
        </div>
      </Card>

      {/* Multi-device Sync */}
      <CloudSyncCard />

      {/* Backup & Export */}
      <Card className="space-y-3">
        <h3 className="font-editorial text-base font-bold text-ink">本地 JSON 备份与 Anki 导出</h3>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => void handleExportJson()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-edge bg-surface px-3.5 py-2 text-xs font-semibold text-ink hover:border-accent"
          >
            <Download className="h-3.5 w-3.5 text-accent" />
            导出 v3.0 备份 JSON
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-edge bg-surface px-3.5 py-2 text-xs font-semibold text-ink hover:border-accent"
          >
            <Upload className="h-3.5 w-3.5 text-emerald-ink" />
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
            onClick={() => handleExportAnki('mistakes')}
            className="rounded-xl border border-edge-subtle bg-subtle px-3 py-2 text-xs font-medium text-ink-secondary hover:border-edge-strong"
          >
            导出错题 Anki TSV
          </button>
          <button
            type="button"
            onClick={() => handleExportAnki('weak-theorems')}
            className="rounded-xl border border-edge-subtle bg-subtle px-3 py-2 text-xs font-medium text-ink-secondary hover:border-edge-strong"
          >
            导出薄弱定理 TSV
          </button>
        </div>

        <div className="border-t border-edge-subtle pt-3">
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-crimson hover:underline"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              清空全部本地学习进度
            </button>
          ) : (
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-semibold text-crimson">确认清空所有课程进度、错题与笔记？（建议先导出备份）</span>
              <button
                type="button"
                onClick={() => {
                  void resetAllProgress();
                  setConfirmReset(false);
                  showToast('已重置全部本地学习进度', 'info');
                }}
                className="rounded-lg px-3 py-1 font-semibold text-ink-inverse"
                style={{ backgroundColor: 'var(--accent-crimson)' }}
              >
                确认清空
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="rounded-lg border border-edge px-3 py-1 text-ink-secondary"
              >
                取消
              </button>
            </div>
          )}
        </div>
      </Card>
    </div>
  );
}
