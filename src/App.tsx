import React, { Component, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CalendarClock,
  Cloud,
  Compass,
  GraduationCap,
  LayoutDashboard,
  Leaf,
  LineChart,
  Menu,
  Moon,
  NotebookPen,
  PenTool,
  RefreshCw,
  Search,
  ShieldAlert,
  Sigma,
  SlidersHorizontal,
  Sun,
  Target,
  X,
} from 'lucide-react';
import { CelebrationOverlay } from '@/components/ui/CelebrationOverlay';
import { CommandPalette } from '@/components/ui/CommandPalette';
import { OnboardingModal } from '@/components/ui/OnboardingModal';
import { PomodoroWidget } from '@/components/ui/PomodoroWidget';
import { ScratchpadCanvas } from '@/components/ui/ScratchpadCanvas';
import { loadSyncConfig, syncWithGitHubGist, syncWithLanServer } from '@/engine/cloudSync';
import { Dashboard } from '@/features/dashboard/Dashboard';
import { DrillArena } from '@/features/drill/DrillArena';
import { KnowledgeExplorer } from '@/features/explorer/KnowledgeExplorer';
import { FormulaSession } from '@/features/formulas/FormulaSession';
import { MethodPlaybooks } from '@/features/methods/MethodPlaybooks';
import { PitfallLab } from '@/features/pitfalls/PitfallLab';
import { SettingsCenter } from '@/features/settings/SettingsCenter';
import { SzuRoadmap } from '@/features/szu/SzuRoadmap';
import { VisualMathLab } from '@/features/visuals/VisualMathLab';
import { useMathStore } from '@/stores/useMathStore';
import { DECK_CATALOG, type AppRoute, type AppTheme, type MathStore } from '@/types';

interface NavItemConfig {
  route: AppRoute;
  label: string;
  shortLabel: string;
  subtitle: string;
  group: 'core' | 'special' | 'system';
  icon: React.ComponentType<{ className?: string }>;
}

const NAV_ITEMS: readonly NavItemConfig[] = [
  {
    route: 'dashboard',
    label: '学习总览',
    shortLabel: '总览',
    subtitle: '深圳大学数一备考倒计时、三科掌握雷达、复习预测与今日行动清单',
    group: 'core',
    icon: LayoutDashboard,
  },
  {
    route: 'formulas',
    label: '公式 FSRS',
    shortLabel: '公式',
    subtitle: 'FSRS-6 记忆曲线调度核心公式、适用条件与二级结论主动默写',
    group: 'core',
    icon: Sigma,
  },
  {
    route: 'methods',
    label: '母题套路',
    shortLabel: '母题',
    subtitle: '数一高频核心题型识别信号、分步解题蓝图与经典母题演练',
    group: 'core',
    icon: Compass,
  },
  {
    route: 'drill',
    label: '实战刷题',
    shortLabel: '刷题',
    subtitle: '选择 / 填空 / 引导解答全真演练，自动归因沉淀结构化错题本',
    group: 'core',
    icon: PenTool,
  },
  {
    route: 'pitfalls',
    label: '概念排雷',
    shortLabel: '排雷',
    subtitle: '数一经典真假命题辨析、致命反例构造与考场避坑清单',
    group: 'core',
    icon: ShieldAlert,
  },
  {
    route: 'visuals',
    label: '可视化实验室',
    shortLabel: '可视化',
    subtitle: '泰勒逼近、特征值矩阵变换与中心极限定理交互式直觉推演',
    group: 'special',
    icon: LineChart,
  },
  {
    route: 'szu',
    label: '深大数一攻略',
    shortLabel: '深大',
    subtitle: '深圳大学热门数一学院参考、分档目标拆解、四阶段规划与 180 分钟考场配速',
    group: 'special',
    icon: GraduationCap,
  },
  {
    route: 'explorer',
    label: '全量知识库',
    shortLabel: '知识库',
    subtitle: '公式、母题、题库与概念反例一站式即时检索与跨模块联动',
    group: 'special',
    icon: BookOpen,
  },
  {
    route: 'settings',
    label: '设置与同步',
    shortLabel: '设置',
    subtitle: '三套演算主题、深大目标分与 FSRS 参数调优、Anki 导出与三端云同步',
    group: 'system',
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
  paper: {
    label: '暖纸演算',
    shortLabel: '暖纸',
    metaColor: '#FAF8F3',
    icon: Sun,
  },
  midnight: {
    label: '深夜草稿',
    shortLabel: '深夜',
    metaColor: '#0C1118',
    icon: Moon,
  },
  forest: {
    label: '护眼墨韵',
    shortLabel: '墨韵',
    metaColor: '#EDF3EE',
    icon: Leaf,
  },
};

const THEME_ORDER: readonly AppTheme[] = ['paper', 'midnight', 'forest'] as const;

const MOBILE_PRIMARY_ROUTES: readonly AppRoute[] = ['dashboard', 'formulas', 'drill', 'pitfalls'] as const;

function computeDaysUntilExam(examDateStr: string): number {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(examDateStr);
  if (!match) return 0;
  const target = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diffMs = target.getTime() - todayStart.getTime();
  return Math.max(0, Math.ceil(diffMs / 86_400_000));
}

interface ErrorBoundaryProps {
  routeKey: AppRoute;
  onResetToDashboard: () => void;
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

class AppErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = {
    hasError: false,
    errorMessage: '',
  };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || '视图渲染出现意外错误',
    };
  }

  componentDidUpdate(prevProps: ErrorBoundaryProps): void {
    if (prevProps.routeKey !== this.props.routeKey && this.state.hasError) {
      this.setState({ hasError: false, errorMessage: '' });
    }
  }

  handleRecover = (): void => {
    this.setState({ hasError: false, errorMessage: '' });
    this.props.onResetToDashboard();
  };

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
          <h2 className="font-editorial text-xl font-semibold text-ink">当前模块渲染异常</h2>
          <p className="mt-2 text-sm text-ink-muted">
            你的公式记忆进度、错题本与个人笔记均安全保存在本地 IndexedDB 中，不会丢失。错误信息：
          </p>
          <p className="mt-3 rounded-lg bg-subtle px-3 py-2 font-mono-tech text-xs text-ink-secondary">
            {this.state.errorMessage}
          </p>
          <div className="mt-6 flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={this.handleRecover}
              className="inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium text-ink-inverse transition-opacity hover:opacity-90"
              style={{ backgroundColor: 'var(--accent-primary)' }}
            >
              <RefreshCw className="h-4 w-4" />
              返回学习总览
            </button>
          </div>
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
              正在载入深圳大学考研数学一全量公式、母题、题库与 FSRS-6 本地记忆库…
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
          <span className="font-mono-tech">LOADING MATH I CORPUS · KATEX · FSRS-6</span>
          <span>深圳大学 · 离线优先 · 零广告</span>
        </div>
      </div>
    </div>
  );
}

function ActiveRouteView({ route }: { route: AppRoute }): React.ReactElement {
  switch (route) {
    case 'dashboard':
      return <Dashboard />;
    case 'formulas':
      return <FormulaSession />;
    case 'methods':
      return <MethodPlaybooks />;
    case 'drill':
      return <DrillArena />;
    case 'pitfalls':
      return <PitfallLab />;
    case 'visuals':
      return <VisualMathLab />;
    case 'szu':
      return <SzuRoadmap />;
    case 'explorer':
      return <KnowledgeExplorer />;
    case 'settings':
      return <SettingsCenter />;
  }
}

export function App(): React.ReactElement {
  const initialized: boolean = useMathStore((s: MathStore) => s.initialized);
  const isLoading: boolean = useMathStore((s: MathStore) => s.isLoading);
  const loadError: string | null = useMathStore((s: MathStore) => s.loadError);
  const route: AppRoute = useMathStore((s: MathStore) => s.route);
  const settings: MathStore['settings'] = useMathStore((s: MathStore) => s.settings);
  const formulasCount: number = useMathStore((s: MathStore) => s.formulas.length);
  const drillsCount: number = useMathStore((s: MathStore) => s.drills.length);
  const toastMessage: MathStore['toastMessage'] = useMathStore((s: MathStore) => s.toastMessage);
  const initializeApp: MathStore['initializeApp'] = useMathStore((s: MathStore) => s.initializeApp);
  const retryInitialize: MathStore['retryInitialize'] = useMathStore(
    (s: MathStore) => s.retryInitialize,
  );
  const navigate: MathStore['navigate'] = useMathStore((s: MathStore) => s.navigate);
  const updateSettings: MathStore['updateSettings'] = useMathStore(
    (s: MathStore) => s.updateSettings,
  );
  const dismissToast: MathStore['dismissToast'] = useMathStore((s: MathStore) => s.dismissToast);
  const getQueueSummary: MathStore['getQueueSummary'] = useMathStore(
    (s: MathStore) => s.getQueueSummary,
  );
  // Subscribe to progress, mistakes & dailyStats so live badges update immediately
  const progressMap: MathStore['progressMap'] = useMathStore((s: MathStore) => s.progressMap);
  const mistakesMap: MathStore['mistakesMap'] = useMathStore((s: MathStore) => s.mistakesMap);
  const dailyStatsMap: MathStore['dailyStatsMap'] = useMathStore((s: MathStore) => s.dailyStatsMap);

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [headerSyncing, setHeaderSyncing] = useState(false);
  const autoSyncAttemptedRef = React.useRef(false);

  // Hydrate static Math I corpus + Dexie IndexedDB once on mount
  useEffect(() => {
    void initializeApp();
  }, [initializeApp]);

  // Silent bidirectional auto-sync after hydration (when configured by user)
  useEffect(() => {
    if (!initialized || autoSyncAttemptedRef.current) return;
    autoSyncAttemptedRef.current = true;
    const cfg = loadSyncConfig();
    if (!cfg.autoSync || cfg.provider === 'none') return;
    if (cfg.provider === 'github-gist' && (!cfg.githubToken || !cfg.gistId)) return;

    const runAutoSync = async (): Promise<void> => {
      setHeaderSyncing(true);
      try {
        const st = useMathStore.getState();
        if (cfg.provider === 'github-gist') {
          await syncWithGitHubGist(
            cfg,
            () => st.exportUserData(),
            (p) => st.importUserData(p, 'replace'),
          );
        } else if (cfg.provider === 'lan') {
          await syncWithLanServer(
            () => st.exportUserData(),
            (p) => st.importUserData(p, 'replace'),
          );
        }
      } catch {
        // Best-effort silent startup sync so offline launches never nag
      } finally {
        setHeaderSyncing(false);
      }
    };
    void runAutoSync();
  }, [initialized]);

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
        const res = await syncWithGitHubGist(
          cfg,
          () => st.exportUserData(),
          (p) => st.importUserData(p, 'replace'),
        );
        st.showToast(`三端同步完成（${res.progressCount} 条公式进度已合并）`, 'success');
      } else {
        const res = await syncWithLanServer(
          () => st.exportUserData(),
          (p) => st.importUserData(p, 'replace'),
        );
        st.showToast(`局域网同步完成（${res.progressCount} 条公式进度已合并）`, 'success');
      }
    } catch (err) {
      useMathStore.getState().showToast(err instanceof Error ? err.message : '同步失败', 'error');
    } finally {
      setHeaderSyncing(false);
    }
  };

  // Sync HTML data-theme attribute & mobile browser theme-color meta
  useEffect(() => {
    const theme = settings.theme;
    document.documentElement.dataset.theme = theme;
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', THEME_META[theme].metaColor);
    }
  }, [settings.theme]);

  // Auto-dismiss transient toast notifications
  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => {
      dismissToast();
    }, 3400);
    return () => window.clearTimeout(timer);
  }, [toastMessage, dismissToast]);

  const queueSummary = useMemo(
    () => (initialized ? getQueueSummary() : null),
    [
      initialized,
      getQueueSummary,
      progressMap,
      mistakesMap,
      dailyStatsMap,
      settings.activeDeck,
      settings.dailyNewLimit,
      settings.dailyReviewLimit,
    ],
  );

  const currentNav = useMemo(
    () => NAV_ITEMS.find((item) => item.route === route) ?? NAV_ITEMS[0],
    [route],
  );

  const activeDeckMeta = useMemo(
    () => DECK_CATALOG.find((d) => d.id === settings.activeDeck) ?? DECK_CATALOG[0],
    [settings.activeDeck],
  );

  const daysUntilExam = useMemo(
    () => computeDaysUntilExam(settings.examDate),
    [settings.examDate],
  );

  const handleNavigate = (target: AppRoute): void => {
    navigate(target);
    setMobileMenuOpen(false);
  };

  const handleCycleTheme = (): void => {
    const idx = THEME_ORDER.indexOf(settings.theme);
    const nextTheme = THEME_ORDER[(idx + 1) % THEME_ORDER.length];
    void updateSettings({ theme: nextTheme });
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
          <h1 className="font-editorial text-xl font-bold text-ink">数一知识库加载受阻</h1>
          <p className="mt-2 text-sm text-ink-muted">{loadError}</p>
          <button
            type="button"
            onClick={() => void retryInitialize()}
            className="mt-6 inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-medium text-ink-inverse transition-opacity hover:opacity-90"
            style={{ backgroundColor: 'var(--accent-primary)' }}
          >
            <RefreshCw className="h-4 w-4" />
            重新载入语料
          </button>
        </div>
      </div>
    );
  }

  const pendingFormulaCount =
    (queueSummary?.dueCount ?? 0) + (queueSummary?.newRemainingCount ?? 0);
  const unresolvedMistakesCount = queueSummary?.unresolvedMistakesCount ?? 0;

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
                  : {
                      color: 'var(--text-secondary)',
                    }
              }
            >
              <span className="flex items-center gap-2.5">
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </span>
              {item.route === 'formulas' && pendingFormulaCount > 0 && (
                <span
                  className="rounded-full px-2 py-0.5 font-mono-tech text-[11px] font-semibold"
                  style={{
                    backgroundColor: isActive ? 'var(--accent-primary)' : 'var(--bg-muted)',
                    color: isActive ? 'var(--text-inverse)' : 'var(--text-secondary)',
                  }}
                >
                  {pendingFormulaCount > 99 ? '99+' : pendingFormulaCount}
                </span>
              )}
              {item.route === 'drill' && unresolvedMistakesCount > 0 && (
                <span
                  className="rounded-full px-2 py-0.5 font-mono-tech text-[11px] font-semibold"
                  style={{
                    backgroundColor: isActive
                      ? 'var(--accent-vermilion)'
                      : 'var(--accent-vermilion-soft)',
                    color: isActive ? 'var(--text-inverse)' : 'var(--accent-vermilion)',
                  }}
                  title="未攻克错题数"
                >
                  {unresolvedMistakesCount > 99 ? '99+' : unresolvedMistakesCount}
                </span>
              )}
            </button>
          );
        })}
      </div>
    );
  };

  const ActiveThemeIcon = THEME_META[settings.theme].icon;

  return (
    <div className="min-h-dvh bg-canvas text-ink">
      {/* Desktop Editorial Left Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-edge-subtle bg-surface lg:flex">
        {/* Brand Masthead */}
        <div className="flex items-center gap-3 border-b border-edge-subtle px-5 py-4">
          <img
            src={`${import.meta.env.BASE_URL}icon.svg`}
            alt="研数破晓"
            className="h-9 w-9 shrink-0 rounded-lg shadow-xs"
          />
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="font-editorial text-lg font-bold tracking-tight text-ink">
                研数破晓
              </span>
              <span
                className="rounded px-1.5 py-0.5 font-mono-tech text-[10px] font-semibold"
                style={{
                  backgroundColor: 'var(--accent-vermilion-soft)',
                  color: 'var(--accent-vermilion)',
                }}
              >
                数学一
              </span>
            </div>
            <p className="truncate font-mono-tech text-[11px] text-ink-muted">
              {settings.targetSchool || '深圳大学'} · 数学一
            </p>
          </div>
        </div>

        {/* Countdown & SZU Target Score Ribbon */}
        <div className="mx-3 mt-3 rounded-xl border border-edge-subtle bg-subtle px-3.5 py-2.5">
          <div className="flex items-center justify-between text-xs text-ink-muted">
            <span className="flex items-center gap-1.5">
              <CalendarClock className="h-3.5 w-3.5" style={{ color: 'var(--accent-primary)' }} />
              距考研初试
            </span>
            <span className="font-mono-tech text-[11px]">{settings.examDate}</span>
          </div>
          <div className="mt-1.5 flex items-baseline justify-between gap-2">
            <span className="font-mono-tech text-xl font-bold text-ink">
              {daysUntilExam}
              <span className="ml-1 font-ui text-xs font-normal text-ink-muted">天</span>
            </span>
            <button
              type="button"
              onClick={() => handleNavigate('szu')}
              title="查看深圳大学考研数学一目标分拆解"
              className="inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-mono-tech text-[11px] font-semibold transition-opacity hover:opacity-85"
              style={{
                backgroundColor: 'var(--accent-primary-soft)',
                borderColor: 'var(--accent-primary-border)',
                color: 'var(--accent-primary)',
              }}
            >
              <Target className="h-3 w-3" />
              目标 {settings.targetScore}分
            </button>
          </div>
          <div className="mt-1.5 flex items-center justify-between border-t border-edge-subtle pt-1.5 font-mono-tech text-[10px] text-ink-muted">
            <span>公式 {formulasCount} 条</span>
            <span>题库 {drillsCount} 题</span>
          </div>
        </div>

        {/* Navigation Links */}
        <nav aria-label="主导航" className="flex-1 space-y-3 overflow-y-auto px-3 py-3">
          {renderNavSection('core', '核心精进')}
          {renderNavSection('special', '数一专栏')}
          {renderNavSection('system', '工作台')}
        </nav>

        {/* Editorial 3-Theme Switcher */}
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
                      : {
                          color: 'var(--text-muted)',
                        }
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

      {/* Main Content Area */}
      <div className="flex min-h-dvh flex-col lg:pl-64">
        {/* Sticky Editorial Top Header */}
        <header
          className="sticky top-0 z-20 border-b border-edge-subtle backdrop-blur-md"
          style={{ backgroundColor: 'var(--bg-glass)' }}
        >
          <div className="mx-auto flex h-15 max-w-6xl items-center justify-between gap-2 px-4 sm:gap-3 sm:px-6">
            <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
              {/* Mobile Brand Mark */}
              <img
                src={`${import.meta.env.BASE_URL}icon.svg`}
                alt="研数破晓"
                className="h-7 w-7 shrink-0 rounded-md lg:hidden"
              />
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h1 className="truncate font-editorial text-base font-bold text-ink sm:text-lg">
                    {currentNav.label}
                  </h1>
                  <button
                    type="button"
                    onClick={() => handleNavigate('formulas')}
                    title="点击切换当前公式分组"
                    className="hidden items-center gap-1 rounded-full border border-edge bg-surface px-2.5 py-0.5 text-xs text-ink-secondary transition-colors hover:border-edge-strong sm:inline-flex"
                  >
                    <span
                      className="h-1.5 w-1.5 rounded-full"
                      style={{ backgroundColor: 'var(--accent-emerald)' }}
                    />
                    <span>{activeDeckMeta.shortName}</span>
                  </button>
                </div>
                <p className="hidden truncate text-xs text-ink-muted md:block">
                  {currentNav.subtitle}
                </p>
              </div>
            </div>

            {/* Right Utility Slot: Command Palette + Scratchpad + Pomodoro + Cloud Sync + Mobile Theme */}
            <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                onClick={() => window.dispatchEvent(new CustomEvent('kaoyanmath:open-palette'))}
                aria-label="快捷检索公式或打开指令面板 (Ctrl+K)"
                title="速查公式 / 快捷指令 (Ctrl+K)"
                className="inline-flex h-9 items-center gap-2 rounded-xl border border-edge-subtle bg-surface px-2.5 text-xs font-medium text-ink-secondary transition-colors hover:border-edge-strong hover:text-ink sm:px-3"
              >
                <Search className="h-4 w-4 shrink-0 text-ink-muted" />
                <span className="hidden whitespace-nowrap sm:inline">速查公式 / 指令</span>
                <span className="hidden md:inline-flex">
                  <span className="ky-kbd">Ctrl+K</span>
                </span>
              </button>

              <button
                type="button"
                onClick={() => window.dispatchEvent(new CustomEvent('kaoyanmath:open-scratchpad'))}
                aria-label="打开演算草稿纸"
                title="打开演算草稿纸（支持手写/鼠绘演算）"
                className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-edge-subtle bg-surface px-2.5 text-xs font-medium text-ink-secondary transition-colors hover:border-edge-strong hover:text-ink"
              >
                <NotebookPen className="h-4 w-4 shrink-0" style={{ color: 'var(--accent-primary)' }} />
                <span className="hidden whitespace-nowrap xl:inline">草稿纸</span>
              </button>

              <PomodoroWidget compact />

              <button
                type="button"
                onClick={() => void handleHeaderSyncClick()}
                disabled={headerSyncing}
                aria-label="三端云同步"
                title="三端云同步（已配置时一键合并，未配置打开设置）"
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-edge-subtle bg-surface text-ink-secondary transition-colors hover:border-edge-strong hover:text-ink disabled:opacity-60"
              >
                {headerSyncing ? (
                  <RefreshCw className="h-4 w-4 animate-spin" style={{ color: 'var(--accent-sky)' }} />
                ) : (
                  <Cloud className="h-4 w-4" />
                )}
              </button>

              <button
                type="button"
                onClick={handleCycleTheme}
                aria-label={`切换主题，当前：${THEME_META[settings.theme].label}`}
                title={`当前主题：${THEME_META[settings.theme].label}（点击切换）`}
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-edge-subtle bg-surface text-ink-secondary transition-colors hover:border-edge-strong hover:text-ink lg:hidden"
              >
                <ActiveThemeIcon className="h-4 w-4" />
              </button>
            </div>
          </div>
        </header>

        {/* Active Feature View */}
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-24 pt-5 sm:px-6 sm:pt-6 lg:pb-10">
          <AppErrorBoundary
            routeKey={route}
            onResetToDashboard={() => handleNavigate('dashboard')}
          >
            <div key={route} className="animate-fade-up">
              <ActiveRouteView route={route} />
            </div>
          </AppErrorBoundary>
        </main>
      </div>

      {/* Mobile Safe-Area Bottom Navigation Bar */}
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
                style={{
                  color: isActive ? 'var(--accent-primary)' : 'var(--text-muted)',
                }}
              >
                <Icon className="h-5 w-5" />
                <span>{item.shortLabel}</span>
                {item.route === 'formulas' && pendingFormulaCount > 0 && (
                  <span
                    className="absolute right-3 top-0.5 h-2 w-2 rounded-full"
                    style={{ backgroundColor: 'var(--accent-primary)' }}
                  />
                )}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="flex flex-col items-center justify-center gap-0.5 rounded-xl py-1 text-[11px] font-medium transition-colors"
            style={{
              color: mobileMenuOpen ? 'var(--accent-primary)' : 'var(--text-muted)',
            }}
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            <span>更多</span>
          </button>
        </div>
      </nav>

      {/* Mobile "More" Drawer Sheet */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 flex items-end bg-black/40 backdrop-blur-[2px] lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        >
          <div
            className="w-full rounded-t-3xl border-t border-edge bg-surface p-5 pb-[calc(1.75rem+env(safe-area-inset-bottom))] shadow-xl animate-fade-up"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <div>
                <div className="font-editorial text-base font-bold text-ink">更多数一模块</div>
                <div className="text-xs text-ink-muted">
                  {settings.targetSchool || '深圳大学'} · 目标 {settings.targetScore}分 · 距初试{' '}
                  {daysUntilExam} 天
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="关闭菜单"
                className="rounded-lg p-1.5 text-ink-muted hover:bg-subtle"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              {NAV_ITEMS.filter((item) => !MOBILE_PRIMARY_ROUTES.includes(item.route)).map(
                (item) => {
                  const Icon = item.icon;
                  const isActive = route === item.route;
                  return (
                    <button
                      key={item.route}
                      type="button"
                      onClick={() => handleNavigate(item.route)}
                      className="flex items-center gap-2.5 rounded-2xl border px-3.5 py-3 text-left text-sm font-medium"
                      style={
                        isActive
                          ? {
                              backgroundColor: 'var(--accent-primary-soft)',
                              borderColor: 'var(--accent-primary-border)',
                              color: 'var(--accent-primary)',
                            }
                          : {
                              backgroundColor: 'var(--bg-subtle)',
                              borderColor: 'var(--border-subtle)',
                              color: 'var(--text-primary)',
                            }
                      }
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      <span>{item.label}</span>
                    </button>
                  );
                },
              )}
            </div>
          </div>
        </div>
      )}

      {/* Global Portaled Overlays: Onboarding, Command Palette, Scratchpad & Celebration */}
      {initialized && <OnboardingModal />}
      {initialized && <CommandPalette />}
      {initialized && <ScratchpadCanvas />}
      {initialized && <CelebrationOverlay />}

      {/* Global Editorial Toast Notification */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 right-4 z-50 flex max-w-sm items-center gap-2.5 rounded-2xl border px-4 py-3 text-sm font-medium shadow-lg animate-pop-in lg:bottom-6 lg:right-6"
          style={{
            backgroundColor: 'var(--bg-elevated)',
            borderColor:
              toastMessage.tone === 'error'
                ? 'var(--accent-crimson-border)'
                : toastMessage.tone === 'success'
                  ? 'var(--accent-emerald-border)'
                  : toastMessage.tone === 'warning'
                    ? 'var(--accent-amber-border)'
                    : 'var(--border-default)',
            color: 'var(--text-primary)',
          }}
        >
          <span
            className="h-2 w-2 shrink-0 rounded-full"
            style={{
              backgroundColor:
                toastMessage.tone === 'error'
                  ? 'var(--accent-crimson)'
                  : toastMessage.tone === 'success'
                    ? 'var(--accent-emerald)'
                    : toastMessage.tone === 'warning'
                      ? 'var(--accent-amber)'
                      : 'var(--accent-primary)',
            }}
          />
          <span className="leading-snug">{toastMessage.text}</span>
          <button
            type="button"
            onClick={dismissToast}
            aria-label="关闭提示"
            className="ml-1 rounded p-0.5 text-ink-muted hover:text-ink"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}

export default App;
