import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Circle,
  ExternalLink,
  Link2,
  Play,
  Search,
  Trash2,
  Video,
  X,
} from 'lucide-react';
import { Badge, Card } from '@/components/ui/primitives';
import { useMathStore } from '@/stores/useMathStore';
import type { LessonSpec, LessonVideoBinding, LessonVideoRef, TeacherPreset } from '@/types';

/** Safely parses a user-pasted Bilibili URL or bare BV ID + optional `?p=N`. */
function parseBilibiliInputLocal(raw: string): { bvid: string; page?: number } | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const bvMatch = /(BV[0-9A-Za-z]{10})/.exec(trimmed);
  if (!bvMatch) return null;
  const pMatch = /[?&]p=(\d+)/i.exec(trimmed);
  const page = pMatch ? Math.max(1, parseInt(pMatch[1], 10)) : undefined;
  return { bvid: bvMatch[1], page };
}

function buildEmbedUrl(bvid: string, page?: number): string {
  const p = page && page > 0 ? `&page=${page}` : '';
  return `https://player.bilibili.com/player.html?bvid=${encodeURIComponent(bvid)}${p}&high_quality=1&autoplay=0`;
}

function buildSearchUrl(template: string, chapterTitle: string, lessonTitle: string): string {
  const kw = template
    .replaceAll('{chapterTitle}', chapterTitle)
    .replaceAll('{lessonTitle}', lessonTitle);
  return `https://search.bilibili.com/all?keyword=${encodeURIComponent(kw)}`;
}

export interface BilibiliVideoPanelProps {
  lesson: LessonSpec;
  chapterTitle: string;
  videoWatched: boolean;
  binding?: LessonVideoBinding;
  onToggleWatched: () => void;
}

/**
 * Companion video panel inside LessonClassroom.
 * Supports teacher search pills, verified public open courses (on-demand iframe only),
 * and custom user-pinned BV + page bindings saved to Dexie/Sync.
 */
export function BilibiliVideoPanel({
  lesson,
  chapterTitle,
  videoWatched,
  binding,
  onToggleWatched,
}: BilibiliVideoPanelProps): React.ReactElement {
  const manifest = useMathStore((s) => s.manifest);
  const preferredTeachers = useMathStore((s) => s.settings.preferredTeachers);
  const saveVideoBinding = useMathStore((s) => s.saveVideoBinding);
  const removeVideoBinding = useMathStore((s) => s.removeVideoBinding);
  const showToast = useMathStore((s) => s.showToast);

  const subjectTeachers = useMemo<TeacherPreset[]>(() => {
    const all = manifest?.teachers ?? [];
    return all.filter((t) => t.subject === lesson.subject);
  }, [manifest, lesson.subject]);

  const defaultTeacherId = preferredTeachers?.[lesson.subject];
  const [selectedTeacherId, setSelectedTeacherId] = useState<string>(
    defaultTeacherId || subjectTeachers[0]?.id || '',
  );
  const [activeEmbed, setActiveEmbed] = useState<{
    bvid: string;
    page?: number;
    title: string;
  } | null>(null);
  const [bindOpen, setBindOpen] = useState(false);
  const [bvInput, setBvInput] = useState('');
  const [pageInput, setPageInput] = useState('');
  const [titleInput, setTitleInput] = useState('');

  const selectedTeacher = useMemo(
    () =>
      subjectTeachers.find((t) => t.id === selectedTeacherId) ??
      subjectTeachers.find((t) => t.id === defaultTeacherId) ??
      subjectTeachers[0],
    [subjectTeachers, selectedTeacherId, defaultTeacherId],
  );

  const verifiedCourses = useMemo<LessonVideoRef[]>(() => {
    const refs = lesson.videoRefs ?? [];
    return refs.filter((r) => r.kind === 'bvid' && r.bvid);
  }, [lesson.videoRefs]);

  const handleSaveBinding = async (): Promise<void> => {
    const parsed = parseBilibiliInputLocal(bvInput);
    if (!parsed) {
      showToast('请输入有效的 B 站视频链接或 BV 号（例如 BV1Eb411u7Fw）', 'warning');
      return;
    }
    const explicitPage = pageInput.trim() ? Math.max(1, parseInt(pageInput.trim(), 10) || 1) : parsed.page;
    await saveVideoBinding(
      lesson.id,
      parsed.bvid,
      explicitPage,
      titleInput.trim() || `${lesson.title}（个人绑定）`,
      selectedTeacher?.name,
    );
    setBvInput('');
    setPageInput('');
    setTitleInput('');
    setBindOpen(false);
    setActiveEmbed({
      bvid: parsed.bvid,
      page: explicitPage,
      title: titleInput.trim() || `已绑定 ${parsed.bvid}`,
    });
    showToast('已绑定本节 B 站网课', 'success');
  };

  const teacherSearchUrl = selectedTeacher
    ? buildSearchUrl(selectedTeacher.searchTemplate, chapterTitle, lesson.title)
    : `https://search.bilibili.com/all?keyword=${encodeURIComponent(`${chapterTitle} 考研数学一`)}`;

  return (
    <Card className="space-y-4">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2">
          <span
            className="flex h-8 w-8 items-center justify-center rounded-xl"
            style={{ backgroundColor: 'var(--accent-sky-soft)', color: 'var(--accent-sky)' }}
          >
            <Video className="h-4 w-4" />
          </span>
          <div>
            <h3 className="text-sm font-bold text-ink">① 配套网课（可选 · 边看边学）</h3>
            <p className="text-[11px] text-ink-muted">先看老师精讲再读推导，或直接跳过看下方文字精讲</p>
          </div>
        </div>

        <button
          type="button"
          onClick={onToggleWatched}
          className="inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors"
          style={
            videoWatched
              ? {
                  backgroundColor: 'var(--accent-emerald-soft)',
                  borderColor: 'var(--accent-emerald-border)',
                  color: 'var(--accent-emerald)',
                }
              : {
                  backgroundColor: 'var(--bg-subtle)',
                  borderColor: 'var(--border-default)',
                  color: 'var(--text-secondary)',
                }
          }
        >
          {videoWatched ? (
            <CheckCircle2 className="h-3.5 w-3.5" />
          ) : (
            <Circle className="h-3.5 w-3.5" />
          )}
          <span>{videoWatched ? '已看完本节网课' : '标记已看完网课'}</span>
        </button>
      </div>

      {/* User Pinned Custom Binding */}
      {binding && (
        <div
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-3.5"
          style={{
            backgroundColor: 'var(--accent-primary-soft)',
            borderColor: 'var(--accent-primary-border)',
          }}
        >
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="primary">我的绑定</Badge>
              <span className="truncate text-xs font-bold text-ink">
                {binding.customTitle || lesson.title}
              </span>
              <span className="font-mono-tech text-[11px] text-ink-secondary">
                {binding.bvid}
                {binding.page ? ` · P${binding.page}` : ''}
              </span>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() =>
                setActiveEmbed({
                  bvid: binding.bvid,
                  page: binding.page,
                  title: binding.customTitle || binding.bvid,
                })
              }
              className="inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-semibold text-ink-inverse hover:opacity-90"
              style={{ backgroundColor: 'var(--accent-primary)' }}
            >
              <Play className="h-3 w-3" />
              页内播放
            </button>
            <a
              href={`https://www.bilibili.com/video/${binding.bvid}${binding.page ? `?p=${binding.page}` : ''}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 rounded-xl border border-edge bg-surface px-2.5 py-1.5 text-xs font-medium text-ink-secondary hover:border-edge-strong"
            >
              <ExternalLink className="h-3 w-3" />
              B 站打开
            </a>
            <button
              type="button"
              onClick={() => {
                void removeVideoBinding(lesson.id);
                if (activeEmbed?.bvid === binding.bvid) setActiveEmbed(null);
              }}
              aria-label="解除绑定"
              className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-ink-muted hover:bg-surface hover:text-crimson"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Teacher Search Pills */}
      {subjectTeachers.length > 0 && (
        <div className="space-y-2 rounded-2xl border border-edge-subtle bg-subtle p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-semibold text-ink-muted">选择考研老师：</span>
              {subjectTeachers.map((teacher) => {
                const active = selectedTeacher?.id === teacher.id;
                return (
                  <button
                    key={teacher.id}
                    type="button"
                    onClick={() => setSelectedTeacherId(teacher.id)}
                    className="rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors"
                    style={
                      active
                        ? {
                            backgroundColor: 'var(--bg-surface)',
                            borderColor: 'var(--accent-primary-border)',
                            color: 'var(--accent-primary)',
                            boxShadow: 'var(--shadow-xs)',
                          }
                        : {
                            backgroundColor: 'transparent',
                            borderColor: 'var(--border-subtle)',
                            color: 'var(--text-secondary)',
                          }
                    }
                  >
                    {teacher.name}
                    <span className="ml-1 text-[10px] opacity-75">· {teacher.styleTag}</span>
                  </button>
                );
              })}
            </div>

            <a
              href={teacherSearchUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl border border-edge bg-surface px-3 py-1.5 text-xs font-semibold text-ink transition-colors hover:border-accent hover:text-accent"
            >
              <Search className="h-3.5 w-3.5" />
              去 B 站搜「{selectedTeacher?.name} · {chapterTitle}」
              <ExternalLink className="h-3 w-3 opacity-70" />
            </a>
          </div>
          {selectedTeacher && (
            <p className="text-[11px] text-ink-muted">{selectedTeacher.description}</p>
          )}
        </div>
      )}

      {/* Verified Open-Course Cards (On-demand iframe only) */}
      {verifiedCourses.length > 0 && (
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {verifiedCourses.map((ref) => {
            const isPlaying = activeEmbed?.bvid === ref.bvid;
            return (
              <div
                key={`${ref.bvid}-${ref.page ?? 0}`}
                className="flex flex-col justify-between gap-2.5 rounded-2xl border border-edge-subtle bg-elevated p-3.5"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge tone="emerald">公开课</Badge>
                    <span className="text-xs font-bold text-ink">{ref.teacher}</span>
                    {ref.bvid && (
                      <span className="font-mono-tech text-[10px] text-ink-muted">{ref.bvid}</span>
                    )}
                  </div>
                  <div className="text-xs font-semibold text-ink">{ref.title}</div>
                  {ref.note && <p className="text-[11px] leading-relaxed text-ink-muted">{ref.note}</p>}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      if (!ref.bvid) return;
                      setActiveEmbed(
                        isPlaying
                          ? null
                          : { bvid: ref.bvid, page: ref.page, title: ref.title },
                      );
                    }}
                    className="inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-semibold transition-colors"
                    style={
                      isPlaying
                        ? {
                            backgroundColor: 'var(--accent-primary)',
                            borderColor: 'var(--accent-primary)',
                            color: 'var(--text-inverse)',
                          }
                        : {
                            backgroundColor: 'var(--accent-primary-soft)',
                            borderColor: 'var(--accent-primary-border)',
                            color: 'var(--accent-primary)',
                          }
                    }
                  >
                    {isPlaying ? <X className="h-3 w-3" /> : <Play className="h-3 w-3" />}
                    {isPlaying ? '收起播放器' : '页内展开播放'}
                  </button>
                  <a
                    href={ref.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 rounded-xl border border-edge-subtle bg-subtle px-2.5 py-1.5 text-xs font-medium text-ink-secondary hover:border-edge-strong"
                  >
                    <ExternalLink className="h-3 w-3" />
                    新窗口打开
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Custom BV Binding Form Toggle */}
      <div>
        {!bindOpen ? (
          <button
            type="button"
            onClick={() => setBindOpen(true)}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted transition-colors hover:text-accent"
          >
            <Link2 className="h-3.5 w-3.5" />
            {binding ? '修改本节绑定的 B 站网课链接' : '绑定我的 B 站网课（粘贴 BV 号或分 P 链接）'}
          </button>
        ) : (
          <div className="space-y-2.5 rounded-2xl border border-edge-subtle bg-subtle p-3.5 animate-fade-up">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-ink">绑定个人 B 站课程（仅保存在本地并随云同步）</span>
              <button
                type="button"
                onClick={() => setBindOpen(false)}
                className="rounded-lg p-1 text-ink-muted hover:bg-surface hover:text-ink"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              <input
                type="text"
                value={bvInput}
                onChange={(e) => setBvInput(e.target.value)}
                placeholder="粘贴 B 站链接或 BV 号（如 BV1...）"
                className="rounded-xl border border-edge bg-surface px-3 py-2 text-xs text-ink outline-none focus:border-accent sm:col-span-2"
              />
              <input
                type="number"
                min={1}
                value={pageInput}
                onChange={(e) => setPageInput(e.target.value)}
                placeholder="分 P 页码（选填）"
                className="rounded-xl border border-edge bg-surface px-3 py-2 font-mono-tech text-xs text-ink outline-none focus:border-accent"
              />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                value={titleInput}
                onChange={(e) => setTitleInput(e.target.value)}
                placeholder="备注标题（选填，例如：武忠祥强化 P12）"
                className="flex-1 rounded-xl border border-edge bg-surface px-3 py-1.5 text-xs text-ink outline-none focus:border-accent"
              />
              <button
                type="button"
                onClick={() => void handleSaveBinding()}
                className="rounded-xl px-4 py-1.5 text-xs font-semibold text-ink-inverse hover:opacity-90"
                style={{ backgroundColor: 'var(--accent-primary)' }}
              >
                保存并绑定
              </button>
            </div>
          </div>
        )}
      </div>

      {/* On-demand Bilibili Player Iframe */}
      {activeEmbed && (
        <div className="space-y-2 rounded-2xl border border-edge bg-formula p-3 animate-pop-in">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="truncate font-semibold text-ink">
              正在播放：{activeEmbed.title}
              {activeEmbed.page ? `（P${activeEmbed.page}）` : ''}
            </span>
            <button
              type="button"
              onClick={() => setActiveEmbed(null)}
              className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-edge-subtle bg-surface px-2 py-1 text-[11px] text-ink-secondary hover:border-edge-strong"
            >
              <X className="h-3 w-3" />
              关闭播放
            </button>
          </div>
          <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-black">
            <iframe
              src={buildEmbedUrl(activeEmbed.bvid, activeEmbed.page)}
              title={activeEmbed.title}
              className="h-full w-full border-0"
              allowFullScreen
              loading="lazy"
              sandbox="allow-scripts allow-same-origin allow-popups allow-forms"
            />
          </div>
          <p className="text-[11px] text-ink-muted">
            提示：若离线或网络受限无法加载嵌入播放器，请点击上方「B 站打开」直接跳转观看。
          </p>
        </div>
      )}
    </Card>
  );
}
