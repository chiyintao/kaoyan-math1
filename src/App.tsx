import React, { Component, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CalendarClock,
  Cloud,
  FileText,
  GraduationCap,
  Leaf,
  Menu,
  Moon,
  NotebookPen,
  PenTool,
  RefreshCw,
  RotateCcw,
  Search,
  Sigma,
  SlidersHorizontal,
  Sun,
  Target,
  X,
} from 'lucide-react';
import { CommandPalette } from '@/components/ui/CommandPalette';
import { OnboardingModal } from '@/components/ui/OnboardingModal';
import { PomodoroWidget } from '@/components/ui/PomodoroWidget';
import { computeDaysUntilExam } from '@/components/ui/primitives';
import { ScratchpadCanvas } from '@/components/ui/ScratchpadCanvas';
import { loadSyncConfig, syncWithGitHubGist, syncWithLanServer } from '@/engine/cloudSync';
import { CurriculumHome } from '@/features/curriculum/CurriculumHome';
import { FormulaHandbook } from '@/features/handbook/FormulaHandbook';
import { LessonClassroom } from '@/features/lesson/LessonClassroom';
import { PracticeArena } from '@/features/practice/PracticeArena';
import { MistakeReviewCenter } from '@/features/review/MistakeReviewCenter';
import { SettingsCenter } from '@/features/settings/SettingsCenter';
import { useMathStore } from '@/stores/useMathStore';
import type { AppRoute, AppTheme, MathStore } from '@/types';

interface NavItemConfig {
  route: AppRoute;
  label: string;
  shortLabel: string;
  subtitle: string;
  group: 'study' | 'reference';
  icon: React.ComponentType<{ className?: string }>;
}

const NAV_ITEMS: readonly NavItemConfig[] = [
  {
    route: 'curriculum',
    label: '课程大纲',
    shortLabel: '大纲',
    subtitle: '25 章 · 70 节线性进阶路线：高数上 → 高数下 → 线代 → 概率统计',
    group: 'study',
    icon: BookOpen,
  },
  {
    route: 'lesson',
    label: '精讲教室',
    shortLabel: '教室',
    subtitle: '网课配套、直觉引入、可展开完整推导、交互实验、例题与分层精练',
    group: 'study',
    icon: GraduationCap,
  },
  {
    route: 'practice',
    label: '专项刷题',
    shortLabel: '刷题',
    subtitle: '按章节组卷练、12 类计算无限营、跨章节混刷综测与 301 真题模考',
    group: 'study',
    icon: PenTool,
  },
  {
    route: 'review',
    label: '错题复盘',
    shortLabel: '复盘',
    subtitle: 'FSRS 重做调度错题与薄弱定理，支持纸质习题集录入与 4 类错因诊断',
    group: 'study',
    icon: RotateCcw,
  },
  {
    route: 'handbook',
    label: '公式手册',
    shortLabel: '手册',
    subtitle: '全书公式定理即时速查与 24 节点前置知识图谱（一键跳回原推导）',
    group: 'reference',
    icon: Sigma,
  },
  {
    route: 'settings',
    label: '设置与同步',
    shortLabel: '设置',
    subtitle: '目标分与老师偏好、三套演算主题、JSON 备份与多端云同步',
    group: 'reference',
    icon: SlidersHorizontal,
  },
] as const;

const THEME_META: Record<
  AppTheme,
  {
    label: string;
    shortLabel: string;
    metaColor: string;
    icon: React.ComponentType<{ className?: string }>;
  }
> = {
  paper: { label: '暖纸演算', shortLabel: '暖纸', metaColor: '#FAF8F3', icon: Sun },
  midnight: { label: '深夜草稿', shortLabel: '深夜', metaColor: '#0C1118', icon: Moon },
  forest: { label: '护眼墨韵', shortLabel: '墨韵', metaColor: '#EDF3EE', icon: Leaf },
};

const THEME_ORDER: readonly AppTheme[] = ['paper', 'midnight', 'forest'] as const;
const MOBILE_PRIMARY_ROUTES: readonly AppRoute[] = ['curriculum', 'lesson', 'practice', 'review'] as const;

interface ErrorBoundaryProps {
  routeKey: AppRoute;
  onReset: () => void;
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

class AppErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false, errorMessage: '' };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, errorMessage: error.message || '视图渲染出现意外错误' };
  }

  componentDidUpdate(prevProps: ErrorBoundaryProps): void {
    if (prevProps.routeKey !== this.props.routeKey && this.state.hasError) {
      this.setState({ hasError: false, errorMessage: '' });
    }
  }

  render(): React.ReactNode {
    if (this.state.hasError) {
      return (
        <div className="mx-auto my-12 max-w-lg rounded-2xl p-8 text-center ky-card-elevated animate-pop-in">
          <div
            className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl"
            style={{ backgroundColor: 'var(--accent-crimson-soft)', color: 'var(--accent-crimson)' }}
          >
            <AlertTriangle className="h-6 w-6" />
          </div>
          <h2 className="font-editorial text-xl font-bold text-ink">当前页面渲染异常</h2>
          <p className="mt-2 text-xs text-ink-muted">
            你的课程进度、错题与笔记均安全保存在本地 IndexedDB 中，不会丢失。
          </p>
          <p className="mt-3 rounded-lg bg-subtle px-3 py-2 font-mono-tech text-xs text-ink-secondary">
            {this.state.errorMessage}
          </p>
          <button
            type="button"
            onClick={() => {
              this.setState({ hasError: false, errorMessage: '' });
              this.props.onReset();
            }}
            className="mt-6 inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium text-ink-inverse hover:opacity-90"
            style={{ backgroundColor: 'var(--accent-primary)' }}
          >
            <RefreshCw className="h-4 w-4" />
            返回课程大纲
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

function CorpusLoadingSkeleton(): React.ReactElement {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-canvas px-6 py-12">
      <div className="w-full max-w-2xl rounded-3xl p-8 ky-card-elevated animate-fade-up">
        <div className="flex items-center gap-4">
          <img
            src={`${import.meta.env.BASE_URL}icon.svg`}
            alt="研数破晓"
            className="h-12 w-12 rounded-xl shadow-sm"
          />
          <div>
            <h1 className="font-editorial text-2xl font-bold tracking-tight text-ink">
              研数破晓 · KaoYanMath I
            </h1>
            <p className="mt-0.5 text-sm text-ink-muted">
              正在载入考研数学一（301）25 章精讲课程大纲与本地学习库…
            </p>
          </div>
        </div>
        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="h-24 rounded-2xl ky-skeleton" />
          <div className="h-24 rounded-2xl ky-skeleton" />
          <div className="h-24 rounded-2xl ky-skeleton" />
        </div>
        <div className="mt-4 h-44 rounded-2xl ky-skeleton" />
        <div className="mt-4 flex items-center justify-between text-xs text-ink-muted">
          <span className="font-mono-tech">LOADING CURRICULUM · KATEX · FSRS-6</span>
          <span>离线优先 · 零广告 · 开源纯粹</span>
        </div>
      </div>
    </div>
  );
}

function ActiveRouteView({ route }: { route: AppRoute }): React.ReactElement {
  switch (route) {
    case 'curriculum':
      return <CurriculumHome />;
    case 'lesson':
      return <LessonClassroom />;
    case 'practice':
      return <PracticeArena />;
    case 'review':
      return <MistakeReviewCenter />;
    case 'handbook':
      return <FormulaHandbook />;
    case 'settings':
      return <SettingsCenter />;
  }
}

export function App(): React.ReactElement {
  const initialized = useMathStore((s: MathStore) => s.initialized);
  const isLoading = useMathStore((s: MathStore) => s.isLoading);
  const loadError = useMathStore((s: MathStore) => s.loadError);
  const route = useMathStore((s: MathStore) => s.route);
  const settings = useMathStore((s: MathStore) => s.settings);
  const rightPaneMode = useMathStore((s: MathStore) => s.rightPaneMode);
  const activeLessonId = useMathStore((s: MathStore) => s.activeLessonId);
  const lessonProgressMap = useMathStore((s: MathStore) => s.lessonProgressMap);
  const mistakesMap = useMathStore((s: MathStore) => s.mistakesMap);
  const weakTheoremsMap = useMathStore((s: MathStore) => s.weakTheoremsMap);
  const toastMessage = useMathStore((s: MathStore) => s.toastMessage);
  const manifest = useMathStore((s: MathStore) => s.manifest);

  const initializeApp = useMathStore((s: MathStore) => s.initializeApp);
  const retryInitialize = useMathStore((s: MathStore) => s.retryInitialize);
  const navigate = useMathStore((s: MathStore) => s.navigate);
  const openLesson = useMathStore((s: MathStore) => s.openLesson);
  const setRightPaneMode = useMathStore((s: MathStore) => s.setRightPaneMode);
  const updateSettings = useMathStore((s: MathStore) => s.updateSettings);
  const dismissToast = useMathStore((s: MathStore) => s.dismissToast);
  const getReviewQueueSummary = useMathStore((s: MathStore) => s.getReviewQueueSummary);
  const getNextRecommendedLessonId = useMathStore((s: MathStore) => s.getNextRecommendedLessonId);

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [headerSyncing, setHeaderSyncing] = useState(false);
  const autoSyncAttemptedRef = React.useRef(false);

  useEffect(() => {
    void initializeApp();
  }, [initializeApp]);

  // Silent auto-sync on boot when user configured a remote provider
  useEffect(() => {
    if (!initialized || autoSyncAttemptedRef.current) return;
    autoSyncAttemptedRef.current = true;
    const cfg = loadSyncConfig();
    if (!cfg.autoSync || cfg.provider === 'none') return;
    if (cfg.provider === 'github-gist' && (!cfg.githubToken || !cfg.gistId)) return;

    const run = async (): Promise<void> => {
      setHeaderSyncing(true);
      try {
        const st = useMathStore.getState();
        if (cfg.provider === 'github-gist') {
          await syncWithGitHubGist(cfg, () => st.exportUserData(), (p) => st.importUserData(p, 'replace'));
        } else if (cfg.provider === 'lan') {
          await syncWithLanServer(() => st.exportUserData(), (p) => st.importUserData(p, 'replace'));
        }
      } catch {
        // Silent best-effort offline launch
      } finally {
        setHeaderSyncing(false);
      }
    };
    void run();
  }, [initialized]);

  // Sync theme attribute & theme-color meta
  useEffect(() => {
    const theme = settings.theme;
    document.documentElement.dataset.theme = theme;
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) metaTheme.setAttribute('content', THEME_META[theme].metaColor);
  }, [settings.theme]);

  // Auto-dismiss transient toasts
  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => dismissToast(), 3400);
    return () => window.clearTimeout(timer);
  }, [toastMessage, dismissToast]);

  const reviewSummary = useMemo(
    () => (initialized ? getReviewQueueSummary() : null),
    [initialized, getReviewQueueSummary, mistakesMap, weakTheoremsMap],
  );
  const dueReviewBadge = reviewSummary?.totalDueToday ?? 0;

  const masteredCount = useMemo(
    () => Object.values(lessonProgressMap).filter((p) => p.masteryStatus === 'mastered').length,
    [lessonProgressMap],
  );

  const totalLessonCount = useMemo(
    () => manifest?.chapters.reduce((acc, ch) => acc + ch.lessons.length, 0) || 70,
    [manifest],
  );

  const daysUntilExam = useMemo(
    () => computeDaysUntilExam(settings.examDate),
    [settings.examDate],
  );

  const currentNav = useMemo(
    () => NAV_ITEMS.find((item) => item.route === route) ?? NAV_ITEMS[0],
    [route],
  );

  const handleNavigate = (target: AppRoute): void => {
    setMobileMenuOpen(false);
    if (target === 'lesson') {
      const targetId = activeLessonId ?? getNextRecommendedLessonId() ?? 'les-01-01';
      void openLesson(targetId);
      return;
    }
    navigate(target);
  };

  const handleHeaderSyncClick = async (): Promise<void> => {
    const cfg = loadSyncConfig();
    if (cfg.provider === 'none' || (cfg.provider === 'github-gist' && !cfg.githubToken)) {
      handleNavigate('settings');
      return;
    }
    setHeaderSyncing(true);
    try {
      const st = useMathStore.getState();
      if (cfg.provider === 'github-gist') {
        const res = await syncWithGitHubGist(cfg, () => st.exportUserData(), (p) => st.importUserData(p, 'replace'));
        st.showToast(`三端同步完成（${res.progressCount} 条课程进度已合并）`, 'success');
      } else {
        const res = await syncWithLanServer(() => st.exportUserData(), (p) => st.importUserData(p, 'replace'));
        st.showToast(`局域网同步完成（${res.progressCount} 条课程进度已合并）`, 'success');
      }
    } catch (err) {
      useMathStore.getState().showToast(err instanceof Error ? err.message : '同步失败', 'error');
    } finally {
      setHeaderSyncing(false);
    }
  };

  const handleCycleTheme = (): void => {
    const idx = THEME_ORDER.indexOf(settings.theme);
    void updateSettings({ theme: THEME_ORDER[(idx + 1) % THEME_ORDER.length] });
  };

  if (!initialized && isLoading) {
    return <CorpusLoadingSkeleton />;
  }

  if (!initialized && loadError) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-canvas px-6 py-12">
        <div className="w-full max-w-md rounded-3xl p-8 text-center ky-card-elevated animate-pop-in">
          <div
            className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl"
            style={{ backgroundColor: 'var(--accent-crimson-soft)', color: 'var(--accent-crimson)' }}
          >
            <AlertTriangle className="h-6 w-6" />
          </div>
          <h1 className="font-editorial text-xl font-bold text-ink">课程库加载受阻</h1>
          <p className="mt-2 text-sm text-ink-muted">{loadError}</p>
          <button
            type="button"
            onClick={() => void retryInitialize()}
            className="mt-6 inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-medium text-ink-inverse hover:opacity-90"
            style={{ backgroundColor: 'var(--accent-primary)' }}
          >
            <RefreshCw className="h-4 w-4" />
            重新载入课程
          </button>
        </div>
      </div>
    );
  }

  const ActiveThemeIcon = THEME_META[settings.theme].icon;
  const splitOpen = rightPaneMode !== 'closed';

  const renderNavSection = (group: NavItemConfig['group'], heading: string): React.ReactElement => {
    const items = NAV_ITEMS.filter((item) => item.group === group);
    return (
      <div key={group} className="space-y-1">
        <div className="px-3 pb-1 pt-2 text-[11px] font-semibold tracking-widest text-ink-muted uppercase">
          {heading}
        </div>
        {items.map((item) => {
          const Icon = item.icon;
          const isActive = route === item.route;
          return (
            <button
              key={item.route}
              type="button"
              onClick={() => handleNavigate(item.route)}
              aria-current={isActive ? 'page' : undefined}
              className="group flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-sm font-medium transition-all"
              style={
                isActive
                  ? {
                      backgroundColor: 'var(--accent-primary-soft)',
                      color: 'var(--accent-primary)',
                      boxShadow: 'inset 0 0 0 1px var(--accent-primary-border)',
                    }
                  : { color: 'var(--text-secondary)' }
              }
            >
              <span className="flex items-center gap-2.5">
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </span>
              {item.route === 'review' && dueReviewBadge > 0 && (
                <span
                  className="rounded-full px-2 py-0.5 font-mono-tech text-[11px] font-semibold"
                  style={{
                    backgroundColor: isActive ? 'var(--accent-vermilion)' : 'var(--accent-vermilion-soft)',
                    color: isActive ? 'var(--text-inverse)' : 'var(--accent-vermilion)',
                  }}
                  title="今日待复盘错题与薄弱定理"
                >
                  {dueReviewBadge > 99 ? '99+' : dueReviewBadge}
                </span>
              )}
            </button>
          );
        })}
      </div>
    );
  };

  return (
    <div className="min-h-dvh overflow-x-clip bg-canvas text-ink">
      {/* Desktop Left Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col border-r border-edge-subtle bg-surface lg:flex">
        {/* Brand Masthead */}
        <div className="flex items-center gap-3 border-b border-edge-subtle px-4 py-4">
          <img
            src={`${import.meta.env.BASE_URL}icon.svg`}
            alt="研数破晓"
            className="h-9 w-9 shrink-0 rounded-lg shadow-xs"
          />
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="font-editorial text-lg font-bold tracking-tight text-ink">研数破晓</span>
              <span
                className="rounded px-1.5 py-0.5 font-mono-tech text-[10px] font-semibold"
                style={{
                  backgroundColor: 'var(--accent-vermilion-soft)',
                  color: 'var(--accent-vermilion)',
                }}
              >
                301
              </span>
            </div>
            <p className="truncate text-[11px] text-ink-muted">考研数学一 · 系统精讲</p>
          </div>
        </div>

        {/* Universal Exam Countdown & Mastery Progress Ribbon */}
        <div className="mx-3 mt-3 rounded-xl border border-edge-subtle bg-subtle px-3 py-2.5">
          <div className="flex items-center justify-between text-[11px] text-ink-muted">
            <span className="flex items-center gap-1">
              <CalendarClock className="h-3.5 w-3.5 text-accent" />
              距初试
            </span>
            <span className="font-mono-tech">{settings.examDate}</span>
          </div>
          <div className="mt-1 flex items-baseline justify-between gap-2">
            <span className="font-mono-tech text-xl font-bold text-ink">
              {daysUntilExam}
              <span className="ml-1 font-ui text-xs font-normal text-ink-muted">天</span>
            </span>
            <button
              type="button"
              onClick={() => handleNavigate('settings')}
              className="inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-mono-tech text-[10px] font-semibold hover:opacity-85"
              style={{
                backgroundColor: 'var(--accent-primary-soft)',
                borderColor: 'var(--accent-primary-border)',
                color: 'var(--accent-primary)',
              }}
            >
              <Target className="h-3 w-3" />
              目标 {settings.targetScore}
            </button>
          </div>
          <div className="mt-1.5 flex items-center justify-between border-t border-edge-subtle pt-1.5 font-mono-tech text-[10px] text-ink-muted">
            <span>已掌握 {masteredCount} / {totalLessonCount} 节</span>
            <span>{Math.round((masteredCount / totalLessonCount) * 100)}%</span>
          </div>
        </div>

        {/* Nav Links */}
        <nav aria-label="主导航" className="flex-1 space-y-3 overflow-y-auto px-3 py-3">
          {renderNavSection('study', '系统学习')}
          {renderNavSection('reference', '工具与设置')}
        </nav>

        {/* 3-Theme Switcher */}
        <div className="border-t border-edge-subtle p-3">
          <div className="grid grid-cols-3 gap-1 rounded-xl bg-subtle p-1">
            {THEME_ORDER.map((themeKey) => {
              const meta = THEME_META[themeKey];
              const Icon = meta.icon;
              const selected = settings.theme === themeKey;
              return (
                <button
                  key={themeKey}
                  type="button"
                  onClick={() => void updateSettings({ theme: themeKey })}
                  title={meta.label}
                  className="flex items-center justify-center gap-1 rounded-lg py-1.5 text-xs font-medium transition-all"
                  style={
                    selected
                      ? {
                          backgroundColor: 'var(--bg-surface)',
                          color: 'var(--accent-primary)',
                          boxShadow: 'var(--shadow-xs)',
                        }
                      : { color: 'var(--text-muted)' }
                  }
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{meta.shortLabel}</span>
                </button>
              );
            })}
          </div>
        </div>
      </aside>

      {/* Main Content Area — smoothly shifts left on desktop when right split-pane is open! */}
      <div
        className={`flex min-h-dvh flex-col transition-[padding] duration-200 lg:pl-60 ${
          splitOpen ? 'lg:pr-[390px] xl:pr-[440px]' : ''
        }`}
      >
        {/* Sticky Top Utility Header */}
        <header
          className="sticky top-0 z-20 border-b border-edge-subtle backdrop-blur-md"
          style={{ backgroundColor: 'var(--bg-glass)' }}
        >
          <div className="mx-auto flex h-15 max-w-6xl items-center justify-between gap-2 px-4 sm:px-6">
            <div className="flex min-w-0 items-center gap-2.5">
              <img
                src={`${import.meta.env.BASE_URL}icon.svg`}
                alt="研数破晓"
                className="h-7 w-7 shrink-0 rounded-md lg:hidden"
              />
              <div className="min-w-0">
                <h1 className="truncate font-editorial text-base font-bold text-ink sm:text-lg">
                  {currentNav.label}
                </h1>
                <p className="hidden truncate text-[11px] text-ink-muted md:block">
                  {currentNav.subtitle}
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                onClick={() => window.dispatchEvent(new CustomEvent('kaoyanmath:open-palette'))}
                aria-label="搜索课程或公式 (Ctrl+K)"
                title="搜索课程或公式 (Ctrl+K)"
                className="inline-flex h-9 items-center gap-2 rounded-xl border border-edge-subtle bg-surface px-2.5 text-xs font-medium text-ink-secondary hover:border-edge-strong hover:text-ink"
              >
                <Search className="h-4 w-4 shrink-0 text-ink-muted" />
                <span className="hidden sm:inline">搜课程 / 公式</span>
                <span className="hidden md:inline-flex">
                  <span className="ky-kbd">Ctrl+K</span>
                </span>
              </button>

              {/* Non-Blocking Split-Pane Toggles: 草稿纸 / 笔记 */}
              <button
                type="button"
                onClick={() => setRightPaneMode(rightPaneMode === 'scratchpad' ? 'closed' : 'scratchpad')}
                aria-label="切换分屏草稿纸"
                title="分屏草稿纸（D 键切换）"
                className="inline-flex h-9 items-center gap-1.5 rounded-xl border px-2.5 text-xs font-medium transition-colors"
                style={
                  rightPaneMode === 'scratchpad'
                    ? {
                        backgroundColor: 'var(--accent-primary-soft)',
                        borderColor: 'var(--accent-primary-border)',
                        color: 'var(--accent-primary)',
                      }
                    : {
                        backgroundColor: 'var(--bg-surface)',
                        borderColor: 'var(--border-subtle)',
                        color: 'var(--text-secondary)',
                      }
                }
              >
                <NotebookPen className="h-4 w-4 shrink-0" />
                <span className="hidden xl:inline">草稿纸</span>
              </button>

              <button
                type="button"
                onClick={() => setRightPaneMode(rightPaneMode === 'notes' ? 'closed' : 'notes')}
                aria-label="切换本节笔记"
                title="本节 Markdown + LaTeX 笔记"
                className="hidden h-9 items-center gap-1.5 rounded-xl border px-2.5 text-xs font-medium transition-colors sm:inline-flex"
                style={
                  rightPaneMode === 'notes'
                    ? {
                        backgroundColor: 'var(--accent-emerald-soft)',
                        borderColor: 'var(--accent-emerald-border)',
                        color: 'var(--accent-emerald)',
                      }
                    : {
                        backgroundColor: 'var(--bg-surface)',
                        borderColor: 'var(--border-subtle)',
                        color: 'var(--text-secondary)',
                      }
                }
              >
                <FileText className="h-4 w-4 shrink-0" />
                <span className="hidden xl:inline">笔记</span>
              </button>

              <div className="hidden sm:block">
                <PomodoroWidget compact />
              </div>

              <button
                type="button"
                onClick={() => void handleHeaderSyncClick()}
                disabled={headerSyncing}
                aria-label="云同步"
                title="多端云同步"
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-edge-subtle bg-surface text-ink-secondary hover:border-edge-strong hover:text-ink disabled:opacity-60"
              >
                {headerSyncing ? (
                  <RefreshCw className="h-4 w-4 animate-spin text-sky-ink" />
                ) : (
                  <Cloud className="h-4 w-4" />
                )}
              </button>

              <button
                type="button"
                onClick={handleCycleTheme}
                aria-label="切换主题"
                title={`当前：${THEME_META[settings.theme].label}`}
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-edge-subtle bg-surface text-ink-secondary lg:hidden"
              >
                <ActiveThemeIcon className="h-4 w-4" />
              </button>
            </div>
          </div>
        </header>

        {/* Active Route */}
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-24 pt-5 sm:px-6 sm:pt-6 lg:pb-10">
          <AppErrorBoundary routeKey={route} onReset={() => handleNavigate('curriculum')}>
            <div key={route} className="animate-fade-up">
              <ActiveRouteView route={route} />
            </div>
          </AppErrorBoundary>
        </main>
      </div>

      {/* Non-blocking Right Split Pane (`草稿纸` / `本节笔记`) on lg+ / Bottom Sheet on mobile */}
      <ScratchpadCanvas />

      {/* Mobile Bottom Navigation Bar */}
      <nav
        aria-label="移动端导航"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-edge-subtle bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden"
      >
        <div className="grid grid-cols-5 px-1 py-1.5">
          {MOBILE_PRIMARY_ROUTES.map((r) => {
            const item = NAV_ITEMS.find((n) => n.route === r)!;
            const Icon = item.icon;
            const isActive = route === item.route;
            return (
              <button
                key={item.route}
                type="button"
                onClick={() => handleNavigate(item.route)}
                className="relative flex flex-col items-center justify-center gap-0.5 rounded-xl py-1 text-[11px] font-medium transition-colors"
                style={{ color: isActive ? 'var(--accent-primary)' : 'var(--text-muted)' }}
              >
                <Icon className="h-5 w-5" />
                <span>{item.shortLabel}</span>
                {item.route === 'review' && dueReviewBadge > 0 && (
                  <span
                    className="absolute right-3.5 top-0.5 h-2 w-2 rounded-full"
                    style={{ backgroundColor: 'var(--accent-vermilion)' }}
                  />
                )}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            className="flex flex-col items-center justify-center gap-0.5 rounded-xl py-1 text-[11px] font-medium text-ink-muted"
          >
            <Menu className="h-5 w-5" />
            <span>更多</span>
          </button>
        </div>
      </nav>

      {/* Mobile More Drawer */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end bg-black/40 backdrop-blur-[1px] lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        >
          <div
            className="w-full space-y-3 rounded-t-3xl border-t border-edge bg-elevated p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] animate-fade-up"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <span className="font-editorial text-base font-bold text-ink">更多工具与设置</span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg p-1 text-ink-muted"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              {(['handbook', 'settings'] as AppRoute[]).map((r) => {
                const item = NAV_ITEMS.find((n) => n.route === r)!;
                const Icon = item.icon;
                return (
                  <button
                    key={r}
                    type="button"
                    onClick={() => handleNavigate(r)}
                    className="flex items-center gap-2 rounded-2xl border border-edge-subtle bg-subtle px-4 py-3 text-sm font-semibold text-ink"
                  >
                    <Icon className="h-4 w-4 text-accent" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setRightPaneMode('notes');
                }}
                className="flex items-center gap-2 rounded-2xl border border-edge-subtle bg-subtle px-4 py-3 text-sm font-semibold text-ink"
              >
                <FileText className="h-4 w-4 text-emerald-ink" />
                <span>本节笔记</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setRightPaneMode('scratchpad');
                }}
                className="flex items-center gap-2 rounded-2xl border border-edge-subtle bg-subtle px-4 py-3 text-sm font-semibold text-ink"
              >
                <NotebookPen className="h-4 w-4 text-vermilion" />
                <span>手写草稿纸</span>
              </button>
            </div>
            <div className="flex items-center justify-between rounded-2xl bg-subtle px-4 py-2.5 text-xs text-ink-muted">
              <span>距初试 {daysUntilExam} 天 · 目标 {settings.targetScore} 分</span>
              <span>已掌握 {masteredCount}/{totalLessonCount}</span>
            </div>
          </div>
        </div>
      )}

      {/* Global Overlays */}
      <CommandPalette />
      <OnboardingModal />

      {/* Transient Toast */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 left-1/2 z-50 -translate-x-1/2 rounded-full border border-edge bg-elevated px-4 py-2 text-xs font-semibold text-ink shadow-xl animate-pop-in lg:bottom-6"
          style={
            toastMessage.tone === 'success'
              ? { borderColor: 'var(--accent-emerald-border)', color: 'var(--accent-emerald)' }
              : toastMessage.tone === 'error'
                ? { borderColor: 'var(--accent-crimson-border)', color: 'var(--accent-crimson)' }
                : toastMessage.tone === 'warning'
                  ? { borderColor: 'var(--accent-amber-border)', color: 'var(--accent-amber)' }
                  : undefined
          }
        >
          {toastMessage.text}
        </div>
      )}
    </div>
  );
}

export default App;
