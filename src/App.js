import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AppBar,
  Button,
  Chip,
  Divider,
  FormControlLabel,
  IconButton,
  LinearProgress,
  Switch,
  Toolbar,
  Typography,
} from '@mui/material';
import { FullscreenExitRounded, FullscreenRounded } from '@mui/icons-material';
import './App.css';

const STORAGE_KEYS = {
  theme: 'hrp.theme',
  fontScale: 'hrp.fontScale',
  wbsChecked: 'hrp.wbsChecked',
  wbsExpanded: 'hrp.wbsExpanded',
};

function clamp(n, min, max) {
  return Math.min(max, Math.max(min, n));
}

function safeJsonParse(str, fallback) {
  try {
    const v = JSON.parse(str);
    return v ?? fallback;
  } catch {
    return fallback;
  }
}

function usePrefersDark() {
  const [prefersDark, setPrefersDark] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-color-scheme: dark)');
    if (!mq) return;
    const onChange = () => setPrefersDark(Boolean(mq.matches));
    onChange();
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);
  return prefersDark;
}

function buildWbs() {
  return {
    id: 'root',
    title: '心灵重建WBS',
    children: [
      {
        id: 'p1',
        title: '阶段一：情感处理（第1-30天）',
        color: 'var(--stage-early)',
        children: [
          {
            id: 'p1.1',
            title: '1.1 情绪安全区建立',
            children: [
              { id: 'p1.1.a', title: '设立“每日悲伤配额”（允许但不放纵）' },
              { id: 'p1.1.b', title: '创建情绪急救包（音乐/电影/朋友列表）' },
              { id: 'p1.1.c', title: '物理环境整理（移除触发物品）' },
            ],
          },
          {
            id: 'p1.2',
            title: '1.2 认知重新校准',
            children: [
              { id: 'p1.2.a', title: '事实与故事分离练习' },
              { id: 'p1.2.b', title: '关系资产负债表分析' },
              { id: 'p1.2.c', title: '每日三件小确幸记录' },
            ],
          },
          {
            id: 'p1.3',
            title: '1.3 能量基础重建',
            children: [
              { id: 'p1.3.a', title: '睡眠周期稳定化' },
              { id: 'p1.3.b', title: '身体基础照顾（饮食/水分）' },
              { id: 'p1.3.c', title: '最小可行运动量设定' },
            ],
          },
        ],
      },
      {
        id: 'p2',
        title: '阶段二：生活重构（第31-60天）',
        color: 'var(--stage-mid)',
        children: [
          {
            id: 'p2.1',
            title: '2.1 日常结构再造',
            children: [
              { id: 'p2.1.a', title: '重新设计晨间与睡前例行' },
              { id: 'p2.1.b', title: '把“空白时间”变成可预测的安排' },
            ],
          },
          {
            id: 'p2.2',
            title: '2.2 社交网络重织',
            children: [
              { id: 'p2.2.a', title: '建立“高频支持者”沟通节奏' },
              { id: 'p2.2.b', title: '为共同朋友设置清晰边界' },
            ],
          },
          {
            id: 'p2.3',
            title: '2.3 个人身份探索',
            children: [
              { id: 'p2.3.a', title: '列出“我是谁”的 10 个维度（非关系身份）' },
              { id: 'p2.3.b', title: '发展至少 1 个新兴趣支点' },
            ],
          },
        ],
      },
      {
        id: 'p3',
        title: '阶段三：自我升华（第61-90天）',
        color: 'var(--stage-late)',
        children: [
          {
            id: 'p3.1',
            title: '3.1 新叙事构建',
            children: [
              { id: 'p3.1.a', title: '把经历写成“我学到的三件事”' },
              { id: 'p3.1.b', title: '识别我真正重视的关系价值' },
            ],
          },
          {
            id: 'p3.2',
            title: '3.2 未来蓝图绘制',
            children: [
              { id: 'p3.2.a', title: '90天后的一天：我希望如何度过？' },
              { id: 'p3.2.b', title: '写下 3 个可执行的小目标（两周内可启动）' },
            ],
          },
          {
            id: 'p3.3',
            title: '3.3 项目经验归档',
            children: [
              { id: 'p3.3.a', title: '复盘：哪些策略最有效？哪些最不适合？' },
              { id: 'p3.3.b', title: '建立“早期预警信号”清单与应对流程' },
            ],
          },
        ],
      },
    ],
  };
}

function flattenLeaves(node) {
  if (!node?.children?.length) return [node];
  return node.children.flatMap(flattenLeaves);
}

function computeCompletion(node, checkedMap) {
  const leaves = flattenLeaves(node).filter((n) => n.id !== 'root');
  const total = leaves.length;
  const done = leaves.reduce((acc, n) => acc + (checkedMap[n.id] ? 1 : 0), 0);
  return { done, total, pct: total === 0 ? 0 : done / total };
}

function EmotionCurve({ progress01 }) {
  const width = 640;
  const height = 180;
  const padding = 14;
  const points = useMemo(() => {
    const n = 46;
    const pts = [];
    for (let i = 0; i < n; i += 1) {
      const t = i / (n - 1); // 0..1 (days)
      const x = padding + t * (width - padding * 2);
      // amplitude decays; baseline rises slightly
      const amp = (1 - t) * 0.55 + 0.1;
      const wave = Math.sin(t * Math.PI * 5) * amp;
      const baseline = 0.55 - t * 0.15;
      const y01 = clamp(baseline + wave * 0.35, 0.08, 0.92);
      const y = padding + y01 * (height - padding * 2);
      pts.push([x, y]);
    }
    return pts;
  }, []);

  const d = points
    .map(([x, y], idx) => `${idx === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`)
    .join(' ');

  const cursorX = padding + clamp(progress01, 0, 1) * (width - padding * 2);
  const cursorIdx = Math.round(clamp(progress01, 0, 1) * (points.length - 1));
  const cursorY = points[cursorIdx]?.[1] ?? height / 2;

  return (
    <svg
      className="hrp-curve"
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label="情绪曲线：前期波动较大，后期趋于平稳。"
    >
      <defs>
        <linearGradient id="hrpCurveStroke" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="var(--stage-early)" />
          <stop offset="50%" stopColor="var(--stage-mid)" />
          <stop offset="100%" stopColor="var(--stage-late)" />
        </linearGradient>
      </defs>

      <path d={`M ${padding} ${height - padding} L ${width - padding} ${height - padding}`} className="hrp-curve-axis" />
      <path d={d} className="hrp-curve-path" />

      <circle cx={cursorX} cy={cursorY} r="6" className="hrp-curve-dot" />
      <line x1={cursorX} x2={cursorX} y1={padding} y2={height - padding} className="hrp-curve-cursor" />
    </svg>
  );
}

function WbsNode({ node, level, expanded, setExpanded, checked, setChecked }) {
  const isLeaf = !node.children?.length;
  const isExpanded = Boolean(expanded[node.id]);
  const checkboxId = `wbs-check-${node.id}`;

  const onToggleExpand = () => {
    if (isLeaf) return;
    setExpanded((prev) => ({ ...prev, [node.id]: !prev[node.id] }));
  };

  const onToggleCheck = () => {
    if (!isLeaf) return;
    setChecked((prev) => ({ ...prev, [node.id]: !prev[node.id] }));
  };

  return (
    <div className="hrp-wbs-node" data-level={level}>
      <div className="hrp-wbs-row">
        {!isLeaf ? (
          <button
            type="button"
            className="hrp-wbs-expander"
            onClick={onToggleExpand}
            aria-expanded={isExpanded}
            aria-controls={`wbs-children-${node.id}`}
          >
            <span aria-hidden="true">{isExpanded ? '▾' : '▸'}</span>
            <span className="sr-only">{isExpanded ? '收起' : '展开'}</span>
          </button>
        ) : (
          <span className="hrp-wbs-expander-placeholder" aria-hidden="true" />
        )}

        {isLeaf ? (
          <div className="hrp-wbs-leaf">
            <input
              id={checkboxId}
              type="checkbox"
              checked={Boolean(checked[node.id])}
              onChange={onToggleCheck}
            />
            <label htmlFor={checkboxId}>{node.title}</label>
          </div>
        ) : (
          <button type="button" className="hrp-wbs-title" onClick={onToggleExpand}>
            {node.title}
          </button>
        )}
      </div>

      {!isLeaf && isExpanded && (
        <div id={`wbs-children-${node.id}`} className="hrp-wbs-children" role="group">
          {node.children.map((child) => (
            <WbsNode
              key={child.id}
              node={child}
              level={level + 1}
              expanded={expanded}
              setExpanded={setExpanded}
              checked={checked}
              setChecked={setChecked}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function App() {
  const [isFullscreen, setIsFullscreen] = useState(false);
  const prefersDark = usePrefersDark();
  const [themeMode, setThemeMode] = useState('system'); // system | light | dark
  const [fontScale, setFontScale] = useState(1);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [activeAct, setActiveAct] = useState(1);

  const wbs = useMemo(() => buildWbs(), []);
  const [wbsChecked, setWbsChecked] = useState({});
  const [wbsExpanded, setWbsExpanded] = useState({ root: true, p1: true, p2: true, p3: true });

  const containerRef = useRef(null);

  const toggleFullScreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen();
      setIsFullscreen(true);
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen();
        setIsFullscreen(false);
      }
    }
  };

  useEffect(() => {
    const savedTheme = localStorage.getItem(STORAGE_KEYS.theme);
    const savedFont = localStorage.getItem(STORAGE_KEYS.fontScale);
    const savedChecked = localStorage.getItem(STORAGE_KEYS.wbsChecked);
    const savedExpanded = localStorage.getItem(STORAGE_KEYS.wbsExpanded);

    if (savedTheme) setThemeMode(savedTheme);
    if (savedFont) setFontScale(clamp(Number(savedFont) || 1, 0.9, 1.2));
    if (savedChecked) setWbsChecked(safeJsonParse(savedChecked, {}));
    if (savedExpanded) setWbsExpanded(safeJsonParse(savedExpanded, { root: true, p1: true, p2: true, p3: true }));
  }, []);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.theme, themeMode);
  }, [themeMode]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.fontScale, String(fontScale));
    document.documentElement.style.setProperty('--hrp-font-scale', String(fontScale));
  }, [fontScale]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.wbsChecked, JSON.stringify(wbsChecked));
  }, [wbsChecked]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.wbsExpanded, JSON.stringify(wbsExpanded));
  }, [wbsExpanded]);

  const isDark =
    themeMode === 'dark' ? true : themeMode === 'light' ? false : Boolean(prefersDark);

  useEffect(() => {
    document.documentElement.dataset.theme = isDark ? 'dark' : 'light';
  }, [isDark]);

  useEffect(() => {
    const onScroll = () => {
      const el = document.documentElement;
      const scrollTop = el.scrollTop || document.body.scrollTop || 0;
      const scrollHeight = (el.scrollHeight || document.body.scrollHeight || 1) - el.clientHeight;
      const p = scrollHeight <= 0 ? 0 : scrollTop / scrollHeight;
      setScrollProgress(clamp(p, 0, 1));
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const sections = Array.from(document.querySelectorAll('[data-act]'));
    if (!sections.length) return;
    const io = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => (b.intersectionRatio || 0) - (a.intersectionRatio || 0))[0];
        if (visible?.target) {
          const next = Number(visible.target.getAttribute('data-act')) || 1;
          setActiveAct(next);
          visible.target.classList.add('is-revealed');
        }
      },
      { threshold: [0.15, 0.25, 0.35, 0.5, 0.65] }
    );
    sections.forEach((s) => io.observe(s));
    return () => io.disconnect();
  }, []);

  const overall = useMemo(() => computeCompletion(wbs, wbsChecked), [wbs, wbsChecked]);
  const milestones = useMemo(() => {
    const pct = overall.pct;
    return [
      { id: 'm30', day: 30, title: '完成情感处理', emoji: '🏅', unlocked: pct >= 0.33 || activeAct >= 2 },
      { id: 'm60', day: 60, title: '生活重构完成', emoji: '🎖️', unlocked: pct >= 0.66 || activeAct >= 3 },
      { id: 'm90', day: 90, title: '项目正式结项', emoji: '🏆', unlocked: pct >= 0.98 || activeAct >= 4 },
    ];
  }, [overall.pct, activeAct]);

  const heartEmoji = useMemo(() => {
    const p = scrollProgress;
    if (p < 0.25) return '💔';
    if (p < 0.55) return '❤️‍🩹';
    if (p < 0.85) return '💗';
    return '💖';
  }, [scrollProgress]);

  const emotionLabel = useMemo(() => {
    if (scrollProgress < 0.33) return '复杂 · 混沌';
    if (scrollProgress < 0.66) return '渐稳 · 呼吸';
    return '新生 · 向前';
  }, [scrollProgress]);

  const scrollToAct = (act) => {
    const el = document.querySelector(`[data-act="${act}"]`);
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const exportPdf = () => {
    // Browser “Print to PDF”
    window.print();
  };

  const downloadTemplate = (kind) => {
    const now = new Date();
    const date = now.toISOString().slice(0, 10);
    let filename = '';
    let content = '';
    let mime = 'text/plain;charset=utf-8';

    if (kind === 'emotion-tracker') {
      filename = `情绪追踪模板_${date}.csv`;
      mime = 'text/csv;charset=utf-8';
      content = [
        '日期,情绪分数(1-10),触发事件,身体感受,我做了什么,一句温柔的话给自己',
        `${date},,,,"",""`,
      ].join('\n');
    } else if (kind === 'grounding-cards') {
      filename = `紧急安抚技巧卡片_${date}.txt`;
      content = [
        '紧急安抚技巧卡片（可打印）',
        '',
        '1) 4-6 呼吸：吸气4秒，呼气6秒，重复5轮。',
        '2) 5-4-3-2-1 接地：看5样、摸4样、听3样、闻2样、尝1样。',
        '3) 身体扫描：从脚到头，找到最紧的地方，轻轻放松一点点。',
        '4) 求助一句话：我现在有点难受，能不能陪我10分钟？',
      ].join('\n');
    } else if (kind === 'support-map') {
      filename = `支持系统地图_${date}.txt`;
      content = [
        '支持系统地图（示例）',
        '',
        '[高频支持者]',
        '- ____（每天/隔天）',
        '',
        '[专业支持]',
        '- ____（每周/每两周）',
        '',
        '[善意旁观者]',
        '- ____（每周/每月）',
        '',
        '[需要边界者]',
        '- ____（明确规则：___）',
      ].join('\n');
    } else if (kind === 'self-talk') {
      filename = `自我对话脚本_${date}.txt`;
      content = [
        '自我对话脚本（可直接照读）',
        '',
        '我注意到我现在很（难过/愤怒/空）。这很正常。',
        '我不需要立刻变好，我只需要把这一小时照顾好。',
        '我可以做一件小事：喝水/洗脸/出门走5分钟/给朋友发一句话。',
        '我值得被温柔对待，尤其是在最脆弱的时候。',
      ].join('\n');
    } else {
      filename = `90天恢复日历模板_${date}.txt`;
      content = [
        '90天恢复日历模板（每周复盘）',
        '',
        '本周情绪均值（1-10）：__',
        '本周最难的一刻：__',
        '我做对了的三件事：',
        '- __',
        '- __',
        '- __',
        '下周一个最小目标（可执行）：__',
      ].join('\n');
    }

    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.rel = 'noopener';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="hrp-root" ref={containerRef}>
      <a className="sr-only sr-only-focusable" href="#act-1">
        跳到正文
      </a>

      <AppBar position="sticky" color="transparent" elevation={0} className="hrp-appbar">
        <Toolbar className="hrp-toolbar">
          <div className="hrp-brand" aria-label="心灵重建项目">
            <span className="hrp-heart" aria-hidden="true">
              {heartEmoji}
            </span>
            <div className="hrp-brand-text">
              <Typography variant="subtitle1" component="div" className="hrp-title">
                心灵重建项目管理手册
              </Typography>
              <Typography variant="caption" component="div" className="hrp-subtitle">
                用项目管理思维，温柔地走过这段路
              </Typography>
            </div>
          </div>

          <div className="hrp-actions">
            <div className="hrp-font">
              <Button size="small" variant="text" onClick={() => setFontScale((s) => clamp(s - 0.05, 0.9, 1.2))}>
                A-
              </Button>
              <Button size="small" variant="text" onClick={() => setFontScale(1)}>
                A
              </Button>
              <Button size="small" variant="text" onClick={() => setFontScale((s) => clamp(s + 0.05, 0.9, 1.2))}>
                A+
              </Button>
            </div>

            <FormControlLabel
              className="hrp-theme-toggle"
              control={
                <Switch
                  checked={themeMode === 'dark' || (themeMode === 'system' && prefersDark)}
                  onChange={(e) => setThemeMode(e.target.checked ? 'dark' : 'light')}
                  inputProps={{ 'aria-label': '切换深色模式' }}
                />
              }
              label="深色"
            />

            <Button size="small" variant="outlined" onClick={exportPdf}>
              导出/打印（PDF）
            </Button>

            <IconButton color="inherit" onClick={toggleFullScreen} aria-label="切换全屏">
              {isFullscreen ? <FullscreenExitRounded /> : <FullscreenRounded />}
            </IconButton>
          </div>
        </Toolbar>

        <div className="hrp-progress-wrap" aria-hidden="true">
          <LinearProgress variant="determinate" value={Math.round(scrollProgress * 100)} className="hrp-progress" />
        </div>
      </AppBar>

      {/* Right “emotion thermometer” */}
      <aside className="hrp-thermo" aria-label="情绪温度计与进度">
        <div className="hrp-thermo-bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(scrollProgress * 100)}>
          <div className="hrp-thermo-fill" style={{ height: `${Math.round(scrollProgress * 100)}%` }} />
        </div>
        <div className="hrp-thermo-meta">
          <div className="hrp-thermo-pct">{Math.round(scrollProgress * 100)}%</div>
          <div className="hrp-thermo-label">{emotionLabel}</div>
        </div>
      </aside>

      {/* Floating act nav */}
      <nav className="hrp-actnav" aria-label="章节导航">
        {[1, 2, 3, 4, 5, 6].map((act) => (
          <button
            key={act}
            type="button"
            className={`hrp-actnav-dot ${activeAct === act ? 'is-active' : ''}`}
            onClick={() => scrollToAct(act)}
            aria-label={`跳到第${act}幕`}
            aria-current={activeAct === act ? 'true' : undefined}
          />
        ))}
      </nav>

      <main className="hrp-main">
        {/* Act 1 */}
        <section id="act-1" data-act="1" className="hrp-act hrp-act-early">
          <div className="hrp-hero">
            <div className="hrp-hero-bg" aria-hidden="true" />
            <div className="hrp-hero-inner">
              <Typography variant="h3" component="h1" className="hrp-h1">
                心灵重建项目 | Project Heart: Rebuild
              </Typography>
              <Typography variant="h6" component="p" className="hrp-lead">
                用理性的框架，承载感性的旅程。
              </Typography>

              <div className="hrp-charter" role="region" aria-label="项目章程">
                <div className="hrp-charter-head">
                  <Typography variant="subtitle1" component="h2">
                    项目章程（Project Charter）
                  </Typography>
                  <Chip size="small" label="90天 / 3期" />
                </div>

                <div className="hrp-grid">
                  <div className="hrp-kv">
                    <div className="hrp-k">项目编号</div>
                    <div className="hrp-v">HRP-2024-XX</div>
                  </div>
                  <div className="hrp-kv">
                    <div className="hrp-k">项目经理</div>
                    <div className="hrp-v">你自己（你是自己最好的照顾者）</div>
                  </div>
                  <div className="hrp-kv">
                    <div className="hrp-k">项目目标</div>
                    <div className="hrp-v">在90天内，重建内心秩序与生活节奏</div>
                  </div>
                  <div className="hrp-kv">
                    <div className="hrp-k">关键交付物</div>
                    <div className="hrp-v">情绪稳定性 / 新的日常惯例 / 自我认知更新</div>
                  </div>
                </div>

                <Divider className="hrp-divider" />

                <div className="hrp-success">
                  <Typography variant="subtitle2" component="h3">
                    成功标准（示例）
                  </Typography>
                  <ul className="hrp-list">
                    <li>连续7天不主动查看对方动态</li>
                    <li>能平静谈论过去经历</li>
                    <li>发展至少1个新的兴趣支点</li>
                  </ul>
                </div>
              </div>

              <div className="hrp-hero-cta">
                <Button size="large" variant="contained" onClick={() => scrollToAct(2)}>
                  开始我的重建项目
                </Button>
                <Button size="large" variant="text" onClick={() => scrollToAct(5)}>
                  先看看工具包
                </Button>
              </div>
            </div>
          </div>
        </section>

        {/* Act 2 */}
        <section id="act-2" data-act="2" className="hrp-act hrp-act-mid">
          <header className="hrp-act-header">
            <Typography variant="h4" component="h2">
              第二幕：规划阶段——绘制情绪地图
            </Typography>
            <Typography variant="body1" component="p" className="hrp-muted">
              点击节点展开/收起；勾选行动点，进度会自动保存到本地浏览器。
            </Typography>
          </header>

          <div className="hrp-panel">
            <div className="hrp-panel-head">
              <Typography variant="subtitle1" component="h3">
                进度总览
              </Typography>
              <div className="hrp-progress-meta">
                <span>
                  已完成 <strong>{overall.done}</strong> / {overall.total}
                </span>
                <span className="hrp-badge">{Math.round(overall.pct * 100)}%</span>
              </div>
            </div>
            <LinearProgress variant="determinate" value={Math.round(overall.pct * 100)} className="hrp-progress-inline" />
          </div>

          <div className="hrp-two-col">
            <div className="hrp-card">
              <div className="hrp-card-head">
                <Typography variant="subtitle1" component="h3">
                  心灵重建 WBS（可交互）
                </Typography>
                <div className="hrp-card-actions">
                  <Button size="small" variant="text" onClick={() => setWbsExpanded((p) => ({ ...p, p1: true, p2: true, p3: true, root: true }))}>
                    全部展开
                  </Button>
                  <Button size="small" variant="text" onClick={() => setWbsExpanded((p) => ({ ...p, p1: false, p2: false, p3: false, root: true }))}>
                    全部收起
                  </Button>
                  <Button
                    size="small"
                    variant="text"
                    onClick={() => {
                      if (!window.confirm('确定要清空所有勾选吗？（仅影响本地浏览器）')) return;
                      setWbsChecked({});
                    }}
                  >
                    清空勾选
                  </Button>
                </div>
              </div>

              <div className="hrp-wbs" role="tree" aria-label="心灵重建WBS树">
                <WbsNode
                  node={wbs}
                  level={0}
                  expanded={wbsExpanded}
                  setExpanded={setWbsExpanded}
                  checked={wbsChecked}
                  setChecked={setWbsChecked}
                />
              </div>
            </div>

            <div className="hrp-card">
              <div className="hrp-card-head">
                <Typography variant="subtitle1" component="h3">
                  情绪曲线（趋于平稳）
                </Typography>
                <Typography variant="body2" component="p" className="hrp-muted">
                  不是“线性变好”，而是“波动幅度变小”。你在学习如何回到自己。
                </Typography>
              </div>
              <EmotionCurve progress01={scrollProgress} />
              <Divider className="hrp-divider" />
              <div className="hrp-mini-notes" role="region" aria-label="自我记录">
                <Typography variant="subtitle2" component="h4">
                  个性化空间：一行记录
                </Typography>
                <textarea
                  className="hrp-textarea"
                  rows={5}
                  placeholder="今天我最想对自己说的一句话是……"
                  aria-label="自我记录输入框"
                />
                <Typography variant="caption" component="p" className="hrp-muted">
                  提示：内容不会自动保存（方便打印时保持干净）。
                </Typography>
              </div>
            </div>
          </div>
        </section>

        {/* Act 3 */}
        <section id="act-3" data-act="3" className="hrp-act hrp-act-mid2">
          <header className="hrp-act-header">
            <Typography variant="h4" component="h2">
              第三幕：执行与监控——每日行动看板
            </Typography>
            <Typography variant="body1" component="p" className="hrp-muted">
              把“情绪”当作项目风险，把“自我照顾”当作关键路径。
            </Typography>
          </header>

          <div className="hrp-kanban">
            <div className="hrp-kanban-col">
              <div className="hrp-kanban-title">今天（最小可行）</div>
              <div className="hrp-kanban-card">
                <div className="hrp-kanban-card-title">能量底座</div>
                <ul className="hrp-list">
                  <li>喝水 + 吃一顿像样的饭</li>
                  <li>走路 10 分钟（或拉伸 5 分钟）</li>
                  <li>睡前把手机放远一点</li>
                </ul>
              </div>
              <div className="hrp-kanban-card">
                <div className="hrp-kanban-card-title">情绪急救</div>
                <ul className="hrp-list">
                  <li>3 轮 4-6 呼吸</li>
                  <li>给“高频支持者”发一句话</li>
                </ul>
              </div>
            </div>

            <div className="hrp-kanban-col">
              <div className="hrp-kanban-title">本周（监控与复盘）</div>
              <div className="hrp-kanban-card">
                <div className="hrp-kanban-card-title">质量检查点</div>
                <ul className="hrp-list">
                  <li>每周日晚上：情绪状态自评（1-10分）</li>
                  <li>每两周：进步回顾会（自己与自己开会）</li>
                  <li>里程碑日：庆祝小成就</li>
                </ul>
              </div>
              <div className="hrp-kanban-card">
                <div className="hrp-kanban-card-title">干系人沟通矩阵</div>
                <div className="hrp-matrix">
                  <div className="hrp-matrix-row">
                    <strong>核心支持者</strong>：最佳好友（每日简短 check-in） / 治疗师（每周）
                  </div>
                  <div className="hrp-matrix-row">
                    <strong>善意旁观者</strong>：家人（每周一次） / 同事（专业边界）
                  </div>
                  <div className="hrp-matrix-row">
                    <strong>需要边界者</strong>：共同朋友（明确信息边界） / 前任（零接触）
                  </div>
                </div>
              </div>
            </div>

            <div className="hrp-kanban-col">
              <div className="hrp-kanban-title">本月（风险管理）</div>
              <div className="hrp-kanban-card">
                <div className="hrp-kanban-card-title">情绪风险登记册</div>
                <div className="hrp-risk">
                  <div className="hrp-risk-item">
                    <span className="hrp-tag hrp-tag-red">高风险</span>
                    <div>
                      <div><strong>触发事件</strong>：看到共同回忆地点</div>
                      <div><strong>应对策略</strong>：预设绕行路线 + 紧急联系人呼叫</div>
                    </div>
                  </div>
                  <div className="hrp-risk-item">
                    <span className="hrp-tag hrp-tag-amber">中风险</span>
                    <div>
                      <div><strong>触发事件</strong>：节日/纪念日临近</div>
                      <div><strong>应对策略</strong>：提前安排充实日程 + 自我关爱仪式</div>
                    </div>
                  </div>
                </div>
              </div>
              <div className="hrp-kanban-card">
                <div className="hrp-kanban-card-title">我的边界声明（可打印）</div>
                <p className="hrp-muted">
                  “我现在在恢复期，暂时不讨论 TA 的动态。如果你愿意，聊聊我本周做对了什么。”
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Act 4 */}
        <section id="act-4" data-act="4" className="hrp-act hrp-act-late">
          <header className="hrp-act-header">
            <Typography variant="h4" component="h2">
              第四幕：收尾与交付——项目成果展示
            </Typography>
            <Typography variant="body1" component="p" className="hrp-muted">
              你不是“忘记了”，而是把经历放到了一个不会再刺痛你的地方。
            </Typography>
          </header>

          <div className="hrp-badges" role="region" aria-label="里程碑徽章墙">
            {milestones.map((m) => (
              <div key={m.id} className={`hrp-badge-card ${m.unlocked ? 'is-unlocked' : 'is-locked'}`}>
                <div className="hrp-badge-emoji" aria-hidden="true">
                  {m.emoji}
                </div>
                <div className="hrp-badge-main">
                  <div className="hrp-badge-title">{m.title}</div>
                  <div className="hrp-badge-sub">里程碑：第 {m.day} 天</div>
                </div>
                <div className="hrp-badge-state">{m.unlocked ? '已解锁' : '未解锁'}</div>
              </div>
            ))}
          </div>

          <div className="hrp-three-col">
            <div className="hrp-card">
              <Typography variant="subtitle1" component="h3">
                项目交付物
              </Typography>
              <ul className="hrp-list">
                <li>📦 交付物1：个人情绪操作手册</li>
                <li>📦 交付物2：更新后的日常生活系统</li>
                <li>📦 交付物3：自我认知白皮书（我知道自己需要什么）</li>
              </ul>
            </div>
            <div className="hrp-card">
              <Typography variant="subtitle1" component="h3">
                经验教训总结会
              </Typography>
              <ul className="hrp-list">
                <li>哪些应对策略最有效？</li>
                <li>什么时间最容易情绪波动？</li>
                <li>我发现了自己哪些新的力量？</li>
              </ul>
            </div>
            <div className="hrp-card">
              <Typography variant="subtitle1" component="h3">
                庆祝仪式（建议）
              </Typography>
              <ul className="hrp-list">
                <li>第30天：独自享受一顿美食</li>
                <li>第60天：尝试一件全新事物</li>
                <li>第90天：给自己写一封感谢信</li>
              </ul>
            </div>
          </div>

          <div className="hrp-card hrp-improve">
            <Typography variant="subtitle1" component="h3">
              持续改进计划（Continuous Improvement）
            </Typography>
            <ul className="hrp-list">
              <li>把学到的情绪管理技能应用到未来关系与工作压力中</li>
              <li>建立早期预警信号：睡眠/食欲/社交回避/反复翻旧账</li>
              <li>定期自我关怀：每周一次“我与我”的小型例会</li>
            </ul>
          </div>
        </section>

        {/* Act 5 */}
        <section id="act-5" data-act="5" className="hrp-act hrp-act-toolkit">
          <header className="hrp-act-header">
            <Typography variant="h4" component="h2">
              第五幕：扩展工具包
            </Typography>
            <Typography variant="body1" component="p" className="hrp-muted">
              这些工具是“可执行的小杠杆”：能帮你把情绪从失控拉回可管理。
            </Typography>
          </header>

          <div className="hrp-toolgrid" role="list" aria-label="工具列表">
            <div className="hrp-tool" role="listitem">
              <div className="hrp-tool-ico" aria-hidden="true">🗒️</div>
              <div className="hrp-tool-body">
                <div className="hrp-tool-title">情绪追踪模板（CSV）</div>
                <div className="hrp-tool-desc">可下载、可打印、可导入表格。</div>
              </div>
              <Button size="small" variant="outlined" onClick={() => downloadTemplate('emotion-tracker')}>
                下载
              </Button>
            </div>
            <div className="hrp-tool" role="listitem">
              <div className="hrp-tool-ico" aria-hidden="true">🫁</div>
              <div className="hrp-tool-body">
                <div className="hrp-tool-title">紧急安抚技巧卡片</div>
                <div className="hrp-tool-desc">呼吸法、接地技巧、求助一句话。</div>
              </div>
              <Button size="small" variant="outlined" onClick={() => downloadTemplate('grounding-cards')}>
                下载
              </Button>
            </div>
            <div className="hrp-tool" role="listitem">
              <div className="hrp-tool-ico" aria-hidden="true">🗺️</div>
              <div className="hrp-tool-body">
                <div className="hrp-tool-title">支持系统地图绘制指南</div>
                <div className="hrp-tool-desc">把“我可以找谁”变成一张图。</div>
              </div>
              <Button size="small" variant="outlined" onClick={() => downloadTemplate('support-map')}>
                下载
              </Button>
            </div>
            <div className="hrp-tool" role="listitem">
              <div className="hrp-tool-ico" aria-hidden="true">💬</div>
              <div className="hrp-tool-body">
                <div className="hrp-tool-title">自我对话脚本库</div>
                <div className="hrp-tool-desc">在最难的时候，给自己一段“可照读”的话。</div>
              </div>
              <Button size="small" variant="outlined" onClick={() => downloadTemplate('self-talk')}>
                下载
              </Button>
            </div>
            <div className="hrp-tool" role="listitem">
              <div className="hrp-tool-ico" aria-hidden="true">🗓️</div>
              <div className="hrp-tool-body">
                <div className="hrp-tool-title">90天恢复日历模板</div>
                <div className="hrp-tool-desc">每周复盘：看见进步，修正策略。</div>
              </div>
              <Button size="small" variant="outlined" onClick={() => downloadTemplate('calendar-90')}>
                下载
              </Button>
            </div>
          </div>

          <div className="hrp-print-hint">
            <Typography variant="body2" component="p" className="hrp-muted">
              想要“真正的PDF”？点击右上角 <strong>导出/打印（PDF）</strong>，在系统对话框选择“另存为PDF”即可。
            </Typography>
          </div>
        </section>

        {/* Final philosophy */}
        <section id="act-6" data-act="6" className="hrp-act hrp-act-final">
          <div className="hrp-final">
            <Typography variant="h4" component="h2">
              项目哲学
            </Typography>
            <Typography variant="body1" component="p" className="hrp-quote">
              “心灵重建不是抹去过去，而是用新的理解重新编织经历。项目管理思维给了我们一个框架，
              但真正的力量永远来自你内心的韧性。你不仅是这个项目的经理，更是自己生命的建筑师。”
            </Typography>
            <div className="hrp-final-cta">
              <Button variant="contained" onClick={() => scrollToAct(1)}>
                回到开头
              </Button>
              <Button variant="outlined" onClick={exportPdf}>
                打印/保存PDF
              </Button>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}

export default App; 