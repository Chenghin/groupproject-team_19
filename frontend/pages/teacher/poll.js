// frontend/pages/teacher/poll.js
import React from "react";
import {
  PlayCircle, StopCircle, Plus, Trash2, Copy, Send, Settings, Users,
  ChevronUp, ChevronDown, BarChart3, Timer, Type, AlignLeft, Sparkles,
  Shuffle, ListChecks, Gauge, MessageCircleMore, Save
} from "lucide-react";

/* -------------------- 通用小组件 -------------------- */
function Switch({ checked, onChange, ariaLabel = "toggle" }) {
  return (
    <label className="inline-flex items-center cursor-pointer">
      <input
        type="checkbox"
        className="sr-only peer"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        aria-label={ariaLabel}
      />
      <div
        className="
          relative w-11 h-6 rounded-full
          ring-1 ring-slate-300 bg-slate-300
          transition-colors duration-300 ease-in-out
          peer-checked:bg-emerald-500 peer-checked:ring-emerald-500/50
          peer-focus-visible:ring-2 peer-focus-visible:ring-emerald-300

          after:content-[''] after:absolute after:left-0.5 after:top-0.5
          after:h-5 after:w-5 after:rounded-full after:bg-white after:shadow
          after:transform-gpu after:translate-x-0
          after:transition-transform after:duration-300 after:ease-in-out
          peer-checked:after:translate-x-5 peer-active:after:scale-95
        "
      />
    </label>
  );
}

function SectionCard({ title, subtitle, children, right }) {
  return (
    <div className="rounded-2xl bg-white border">
      <div className="p-5 border-b flex items-center justify-between">
        <div>
          <div className="text-base font-semibold">{title}</div>
          {subtitle && <div className="text-slate-500 text-sm">{subtitle}</div>}
        </div>
        {right}
      </div>
      <div className="p-5">{children}</div>
    </div>
  );
}

function Pill({ icon: Icon, children, active, onClick }) {
  return (
    <button
      onClick={onClick}
      className={`h-9 px-3 rounded-xl border text-sm flex items-center gap-2
        ${active ? "bg-slate-900 text-white border-slate-900" : "hover:bg-slate-50"}`}
    >
      {Icon && <Icon className="h-4 w-4" />}{children}
    </button>
  );
}

/* -------------------- 柱状/甜甜圈/直方图（无依赖） -------------------- */
function Bars({ labels, values, colors }) {
  const total = Math.max(1, values.reduce((a, b) => a + b, 0));
  return (
    <div className="grid gap-2">
      {labels.map((lab, i) => {
        const pct = Math.round((values[i] / total) * 100);
        return (
          <div key={i}>
            <div className="flex justify-between text-sm">
              <span className="text-slate-700">{lab}</span>
              <span className="text-slate-500">{values[i]}（{pct}%）</span>
            </div>
            <div className="h-2 rounded-full bg-slate-200 overflow-hidden">
              <div
                className="h-full transition-all duration-300"
                style={{ width: `${pct}%`, background: colors?.[i] || "#10b981" }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

function Donut({ values, colors, size = 140, stroke = 16, center }) {
  const total = Math.max(1, values.reduce((a, b) => a + b, 0));
  let acc = 0;
  const stops = values.map((v, i) => {
    const start = Math.round((acc / total) * 100);
    acc += v;
    const end = Math.round((acc / total) * 100);
    return `${colors?.[i] || "#10b981"} ${start}% ${end}%`;
  }).join(", ");
  return (
    <div className="relative" style={{ width: size, height: size }}>
      <div
        className="rounded-full"
        style={{
          width: size, height: size,
          background: `conic-gradient(${stops || "#e2e8f0 0% 100%"})`
        }}
      />
      <div
        className="absolute inset-0 bg-white rounded-full"
        style={{ margin: stroke }}
      />
      <div className="absolute inset-0 flex items-center justify-center">
        {center}
      </div>
    </div>
  );
}

function Histogram({ bins, min = 0, max = 100 }) {
  const maxCount = Math.max(1, Math.max(...bins));
  return (
    <div className="flex items-end gap-1 h-28">
      {bins.map((c, i) => (
        <div key={i} className="flex-1 bg-slate-200 rounded">
          <div
            className="bg-emerald-500 rounded-t transition-all duration-300"
            style={{ height: `${(c / maxCount) * 100}%` }}
            title={`${min + i * ((max - min) / bins.length)}~`}
          />
        </div>
      ))}
    </div>
  );
}

/* -------------------- 拖拽排序（原生 HTML5，无依赖） -------------------- */
function DraggableList({ items, onChange, disabled }) {
  const dragIndex = React.useRef(null);
  const [over, setOver] = React.useState(-1);

  const onDragStart = (i) => (e) => { dragIndex.current = i; e.dataTransfer.effectAllowed = "move"; };
  const onDragOver = (i) => (e) => { e.preventDefault(); setOver(i); };
  const onDrop = (i) => (e) => {
    e.preventDefault();
    const from = dragIndex.current;
    if (from == null || from === i) return;
    const arr = [...items];
    const [m] = arr.splice(from, 1);
    arr.splice(i, 0, m);
    dragIndex.current = null;
    setOver(-1);
    onChange(arr);
  };

  return (
    <div className="grid gap-2">
      {items.map((t, i) => (
        <div
          key={i}
          draggable={!disabled}
          onDragStart={onDragStart(i)}
          onDragOver={onDragOver(i)}
          onDrop={onDrop(i)}
          className={`flex items-center gap-2 h-11 px-3 rounded-xl border bg-white
            ${over === i ? "ring-2 ring-emerald-300" : ""} ${disabled ? "opacity-60" : "cursor-move"}`}
          title="拖拽调整顺序"
        >
          <span className="w-5 text-slate-400">≡</span>
          <input
            className="flex-1 outline-none"
            value={t}
            disabled={disabled}
            onChange={(e) => {
              const arr = [...items];
              arr[i] = e.target.value;
              onChange(arr);
            }}
          />
        </div>
      ))}
    </div>
  );
}

/* =================================================== */
/* ===================== 主页面 ====================== */
/* =================================================== */
export default function PollPage() {
  const [mode, setMode] = React.useState("single"); // single | rank | confidence | spectrum
  const [question, setQuestion] = React.useState("今天你更接近哪种立场？");
  const [options, setOptions] = React.useState(["支持", "中立", "反对"]);
  const [allowMultiple, setAllowMultiple] = React.useState(false);

  const [live, setLive] = React.useState(false);
  const [code] = React.useState("POLL-3U9X");
  const shareUrl = React.useMemo(() => `https://example.com/join/${code}`, [code]);

  /* 结果数据结构 */
  // 单选/多选：counts
  const [counts, setCounts] = React.useState(options.map(() => 0));
  // 排序：Borda 计分（位置得分累加）
  const [rankScores, setRankScores] = React.useState(options.map(() => 0));
  // 信心：票数 + 信心和（用来算均值）
  const [confCounts, setConfCounts] = React.useState(options.map(() => 0));
  const [confSums, setConfSums] = React.useState(options.map(() => 0));
  // 光谱：20 桶直方图 + 均值
  const BIN = 20;
  const [spectrumBins, setSpectrumBins] = React.useState(Array(BIN).fill(0));
  const [spectrumSum, setSpectrumSum] = React.useState(0);
  const [spectrumN, setSpectrumN] = React.useState(0);

  // 匿名弹幕理由
  const [reasonOn, setReasonOn] = React.useState(false);
  const [reasonInput, setReasonInput] = React.useState("");
  const [reasons, setReasons] = React.useState([]);

  // Pre/Post 快照（通用存 JSON）
  const [preSnap, setPreSnap] = React.useState(null);
  const [postSnap, setPostSnap] = React.useState(null);

  // 选项变更时同步各数组长度
  React.useEffect(() => {
    setCounts((prev) => resizeArray(prev, options.length, 0));
    setRankScores((prev) => resizeArray(prev, options.length, 0));
    setConfCounts((prev) => resizeArray(prev, options.length, 0));
    setConfSums((prev) => resizeArray(prev, options.length, 0));
  }, [options]);

  const disabled = live; // 开始后禁用编辑（示意）

  /* -------------------- 模板注入 -------------------- */
  const injectTemplate = (type) => {
    if (type === "stance") {
      setQuestion("你对本命题的立场更接近？");
      setOptions(["强烈反对", "反对", "中立", "支持", "强烈支持"]);
    } else if (type === "preference") {
      setQuestion("你更偏好的作业形式是？");
      setOptions(["选择题", "简答题", "开放性项目", "小组展示"]);
    } else if (type === "background") {
      setQuestion("你的背景/年级？");
      setOptions(["大一", "大二", "大三", "大四及以上"]);
    }
  };

  /* -------------------- 本地模拟（无后端） -------------------- */
  const simulateChoice = (i, multi = false) => {
    setCounts((c) => c.map((v, idx) => (idx === i ? v + 1 : v)));
    // 多选的“本地模拟”同样 +1，真实后端可携带多选数组
  };

  const simulateRankRandom = () => {
    if (options.length < 3) return;
    const arr = shuffle(options.map((_, i) => i));
    // Borda：第 j 位得 (n - j) 分
    const n = options.length;
    setRankScores((s) => {
      const next = [...s];
      arr.forEach((optIndex, pos) => { next[optIndex] += (n - pos); });
      return next;
    });
  };

  const simulateRankCurrent = () => {
    const n = options.length;
    setRankScores((s) => {
      const next = [...s];
      options.forEach((_, pos) => { next[pos] += (n - pos); });
      return next;
    });
  };

  const [confValue, setConfValue] = React.useState(3);
  const simulateConfidence = (i) => {
    setConfCounts((c) => c.map((v, idx) => (idx === i ? v + 1 : v)));
    setConfSums((s) => s.map((v, idx) => (idx === i ? v + confValue : v)));
  };

  const [spectrumValue, setSpectrumValue] = React.useState(50);
  const simulateSpectrum = () => {
    const bin = Math.min(BIN - 1, Math.floor((spectrumValue / 100) * BIN));
    setSpectrumBins((b) => b.map((v, i) => (i === bin ? v + 1 : v)));
    setSpectrumSum((x) => x + spectrumValue);
    setSpectrumN((n) => n + 1);
  };

  /* -------------------- Pre/Post 快照 -------------------- */
  const snapshot = React.useMemo(() => {
    return JSON.stringify({
      mode, question, options,
      counts, rankScores, confCounts, confSums,
      spectrumBins, spectrumSum, spectrumN
    });
  }, [mode, question, options, counts, rankScores, confCounts, confSums, spectrumBins, spectrumSum, spectrumN]);

  const savePre = () => setPreSnap(snapshot);
  const savePost = () => setPostSnap(snapshot);

  const parsedPre = safeParse(preSnap);
  const parsedPost = safeParse(postSnap);

  /* -------------------- 颜色 -------------------- */
  const palette = ["#10b981","#6366f1","#f59e0b","#ef4444","#06b6d4","#a855f7","#84cc16"];

  /* -------------------- UI -------------------- */
  return (
    <div className="min-h-screen bg-slate-50">
      <div className="mx-auto max-w-7xl px-4 py-6 grid grid-cols-12 gap-4">
        {/* 左：编辑区 */}
        <section className="col-span-12 lg:col-span-7 grid gap-4">
          <SectionCard
            title="创建投票"
            subtitle="选择玩法并编辑题目与选项"
            right={
              <div className="flex gap-2">
                <Pill icon={ListChecks} active={mode==="single"} onClick={() => setMode("single")}>单选/多选</Pill>
                <Pill icon={Shuffle} active={mode==="rank"} onClick={() => setMode("rank")}>排序投票</Pill>
                <Pill icon={Sparkles} active={mode==="confidence"} onClick={() => setMode("confidence")}>信心投票</Pill>
                <Pill icon={Gauge} active={mode==="spectrum"} onClick={() => setMode("spectrum")}>光谱投票</Pill>
              </div>
            }
          >
            <div className="grid gap-4">
              <div>
                <div className="text-sm text-slate-600 mb-1">题目</div>
                <input
                  className="w-full h-12 px-3 rounded-xl border"
                  placeholder="请输入题目"
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  disabled={disabled}
                />
              </div>

              {mode !== "spectrum" && (
                <>
                  <div className="flex items-center justify-between">
                    <div className="text-sm text-slate-600">选项</div>
                    <div className="flex gap-2">
                      <Pill icon={Type} onClick={() => injectTemplate("stance")}>立场模板</Pill>
                      <Pill icon={AlignLeft} onClick={() => injectTemplate("preference")}>偏好模板</Pill>
                      <Pill icon={Sparkles} onClick={() => injectTemplate("background")}>背景模板</Pill>
                      {mode!=="rank" && (
                        <Pill icon={Plus} onClick={() => setOptions((o)=>[...o, `选项 ${o.length+1}`])}>新增</Pill>
                      )}
                    </div>
                  </div>

                  {mode === "single" && (
                    <div className="grid gap-2">
                      {options.map((t, i) => (
                        <div key={i} className="flex items-center gap-2">
                          <div className="w-6 text-slate-500 text-sm">{i+1}.</div>
                          <input
                            className="flex-1 h-10 px-3 rounded-xl border"
                            value={t}
                            disabled={disabled}
                            onChange={(e) => {
                              const arr = [...options]; arr[i]=e.target.value; setOptions(arr);
                            }}
                          />
                          <div className="flex gap-1">
                            <button
                              className="h-9 w-9 rounded-lg border hover:bg-slate-50 disabled:opacity-40"
                              disabled={disabled || i===0}
                              onClick={()=>setOptions(swap(options,i,i-1))}
                              title="上移"
                            >
                              <ChevronUp className="h-4 w-4 m-auto" />
                            </button>
                            <button
                              className="h-9 w-9 rounded-lg border hover:bg-slate-50 disabled:opacity-40"
                              disabled={disabled || i===options.length-1}
                              onClick={()=>setOptions(swap(options,i,i+1))}
                              title="下移"
                            >
                              <ChevronDown className="h-4 w-4 m-auto" />
                            </button>
                            <button
                              className="h-9 w-9 rounded-lg border hover:bg-rose-50 text-rose-600 disabled:opacity-40"
                              disabled={disabled || options.length<=2}
                              onClick={()=> setOptions(options.filter((_,idx)=>idx!==i))}
                              title="删除"
                            >
                              <Trash2 className="h-4 w-4 m-auto" />
                            </button>
                          </div>
                        </div>
                      ))}
                      <div className="flex items-center justify-between pt-1">
                        <div className="text-sm text-slate-600">允许多选</div>
                        <Switch checked={allowMultiple} onChange={setAllowMultiple} ariaLabel="允许多选" />
                      </div>
                    </div>
                  )}

                  {mode === "rank" && (
                    <DraggableList items={options} onChange={setOptions} disabled={disabled} />
                  )}

                  {mode === "confidence" && (
                    <div className="grid gap-2">
                      {options.map((t, i) => (
                        <div key={i} className="flex items-center gap-2">
                          <div className="w-6 text-slate-500 text-sm">{i+1}.</div>
                          <input
                            className="flex-1 h-10 px-3 rounded-xl border"
                            value={t}
                            disabled={disabled}
                            onChange={(e) => {
                              const arr = [...options]; arr[i]=e.target.value; setOptions(arr);
                            }}
                          />
                          <button
                            className="h-9 px-3 rounded-xl border text-sm hover:bg-slate-50"
                            disabled={disabled}
                            onClick={()=> setOptions((o)=>[...o.slice(0,i+1), `选项 ${o.length+1}`, ...o.slice(i+1)])}
                          >
                            在后插入
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}

              {mode === "spectrum" && (
                <div className="grid gap-2">
                  <div className="text-sm text-slate-600">光谱：0（完全反对）— 100（完全支持）</div>
                </div>
              )}
            </div>
          </SectionCard>

          <SectionCard title="设置">
            <div className="grid gap-4">
              <div className="flex items-center justify-between">
                <div className="text-sm">
                  <div className="font-medium">开启匿名弹幕理由</div>
                  <div className="text-slate-500">学生可附加一句理由，提升讨论质量</div>
                </div>
                <Switch checked={reasonOn} onChange={setReasonOn} ariaLabel="匿名理由" />
              </div>

              {reasonOn && (
                <div className="grid gap-2">
                  <div className="text-sm text-slate-600">添加一条理由（仅演示，不上链）</div>
                  <div className="flex gap-2">
                    <input
                      className="flex-1 h-10 px-3 rounded-xl border"
                      placeholder="例如：我选 B，因为……"
                      value={reasonInput}
                      onChange={(e)=>setReasonInput(e.target.value)}
                    />
                    <button
                      className="h-10 px-3 rounded-xl border text-sm hover:bg-slate-50"
                      onClick={()=>{
                        if(!reasonInput.trim()) return;
                        setReasons((r)=>[ {id:Date.now(), text:reasonInput.trim()}, ...r ]);
                        setReasonInput("");
                      }}
                    >
                      <MessageCircleMore className="h-4 w-4" />
                    </button>
                  </div>
                  {!!reasons.length && (
                    <div className="grid gap-2 max-h-40 overflow-auto">
                      {reasons.map(r=>(
                        <div key={r.id} className="text-sm px-3 py-2 rounded-xl bg-slate-100">{r.text}</div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </SectionCard>
        </section>

        {/* 右：直播控制 & 预览 */}
        <section className="col-span-12 lg:col-span-5 grid gap-4">
          <SectionCard
            title="Live 控制"
            subtitle="开始/结束 · 分享口令"
            right={
              <div className="flex gap-2">
                <button className="h-9 px-3 rounded-xl border text-sm flex items-center gap-2" onClick={()=>navigator.clipboard?.writeText(shareUrl)}>
                  <Copy className="h-4 w-4" /> 复制链接
                </button>
                <button className="h-9 px-3 rounded-xl border text-sm flex items-center gap-2">
                  <Send className="h-4 w-4" /> 发送到课堂
                </button>
              </div>
            }
          >
            <div className="grid gap-4">
              <div className="rounded-xl border p-4">
                <div className="text-xs text-slate-500 mb-1">投票口令</div>
                <div className="text-2xl font-mono tracking-widest">{code}</div>
                <div className="mt-3 flex items-center gap-2">
                  {!live ? (
                    <button className="h-10 px-4 rounded-xl bg-emerald-600 text-white text-sm flex items-center gap-2" onClick={()=>setLive(true)}>
                      <PlayCircle className="h-5 w-5" /> 开始
                    </button>
                  ) : (
                    <button className="h-10 px-4 rounded-xl bg-slate-100 text-sm flex items-center gap-2" onClick={()=>setLive(false)}>
                      <StopCircle className="h-5 w-5" /> 结束
                    </button>
                  )}
                  <button className="h-10 px-4 rounded-xl border text-sm flex items-center gap-2">
                    <Settings className="h-5 w-5" /> 更多设置
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-6 text-sm text-slate-600">
                <div className="flex items-center gap-2">
                  <Users className="h-4 w-4" /> 参与：— 人
                </div>
                <div className="flex items-center gap-2">
                  <Timer className="h-4 w-4" /> 模式：{mode}
                </div>
              </div>
            </div>
          </SectionCard>

          {/* 结果预览（含本地模拟按钮） */}
          <SectionCard
            title="结果预览"
            subtitle="教师端实时汇总（演示）"
            right={
              <div className="flex gap-2">
                <button className="h-9 px-3 rounded-xl border text-sm flex items-center gap-2" onClick={savePre}>
                  <Save className="h-4 w-4" /> 保存为 Pre
                </button>
                <button className="h-9 px-3 rounded-xl border text-sm flex items-center gap-2" onClick={savePost}>
                  <Save className="h-4 w-4" /> 保存为 Post
                </button>
              </div>
            }
          >
            <div className="grid gap-4">
              <div className="text-sm font-medium">{question}</div>

              {/* —— 单选/多选 —— */}
              {mode === "single" && (
                <>
                  <Bars labels={options} values={counts} colors={palette} />
                  <div className="pt-2 border-t grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {options.map((t, i) => (
                      <button key={i} onClick={() => simulateChoice(i, allowMultiple)}
                        className="h-9 px-3 rounded-xl border text-sm hover:bg-slate-50">
                        模拟 +1「{t}」
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center gap-4 pt-2">
                    <Donut values={counts} colors={palette} center={<span className="text-xs text-slate-600">甜甜圈</span>} />
                    <div className="text-xs text-slate-500">* 甜甜圈与柱状是同一份数据两种呈现。</div>
                  </div>
                </>
              )}

              {/* —— 排序投票（Borda 分） —— */}
              {mode === "rank" && (
                <>
                  <Bars labels={options} values={rankScores} colors={palette} />
                  <div className="pt-2 border-t grid grid-cols-2 gap-2">
                    <button className="h-9 px-3 rounded-xl border text-sm hover:bg-slate-50" onClick={simulateRankRandom}>
                      随机排序 +1
                    </button>
                    <button className="h-9 px-3 rounded-xl border text-sm hover:bg-slate-50" onClick={simulateRankCurrent}>
                      采用当前顺序 +1
                    </button>
                  </div>
                </>
              )}

              {/* —— 信心投票 —— */}
              {mode === "confidence" && (
                <>
                  <div className="flex items-center gap-3">
                    <div className="text-sm text-slate-600 w-24">模拟信心：</div>
                    <input type="range" min={1} max={5} value={confValue} onChange={(e)=>setConfValue(parseInt(e.target.value,10))}
                      className="flex-1" />
                    <div className="w-10 text-sm text-slate-700">{confValue}</div>
                  </div>
                  <div className="grid gap-2">
                    {options.map((t, i) => {
                      const avg = confCounts[i] ? (confSums[i] / confCounts[i]).toFixed(2) : "-";
                      return (
                        <div key={i}>
                          <div className="flex justify-between text-sm">
                            <span className="text-slate-700">{t}</span>
                            <span className="text-slate-500">{confCounts[i]} 票 · 平均信心 {avg}</span>
                          </div>
                          <div className="h-2 rounded-full bg-slate-200 overflow-hidden">
                            <div className="h-full transition-all duration-300" style={{ width: `${(confCounts[i] / Math.max(1, Math.max(...confCounts))) * 100}%`, background: palette[i%palette.length] }} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  <div className="pt-2 border-t grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {options.map((t, i) => (
                      <button key={i} onClick={() => simulateConfidence(i)}
                        className="h-9 px-3 rounded-xl border text-sm hover:bg-slate-50">
                        模拟 +1「{t}」@信心{confValue}
                      </button>
                    ))}
                  </div>
                </>
              )}

              {/* —— 光谱投票 —— */}
              {mode === "spectrum" && (
                <>
                  <div className="flex items-center gap-3">
                    <div className="text-sm text-slate-600 w-24">模拟位置：</div>
                    <input type="range" min={0} max={100} value={spectrumValue} onChange={(e)=>setSpectrumValue(parseInt(e.target.value,10))} className="flex-1" />
                    <div className="w-12 text-sm text-slate-700">{spectrumValue}</div>
                    <button className="h-9 px-3 rounded-xl border text-sm hover:bg-slate-50" onClick={simulateSpectrum}>+1</button>
                  </div>
                  <Histogram bins={spectrumBins} />
                  <div className="text-sm text-slate-600">
                    均值：{spectrumN ? (spectrumSum / spectrumN).toFixed(1) : "-"}（n={spectrumN}）
                  </div>
                </>
              )}

              {/* —— Pre/Post 对比 —— */}
              {(parsedPre && parsedPost && parsedPre.mode===parsedPost.mode) && (
                <div className="pt-4 border-t">
                  <div className="text-sm font-medium mb-2">Pre / Post 对比</div>
                  {parsedPre.mode !== "spectrum" ? (
                    <div className="grid gap-2">
                      {(parsedPre.options || options).map((lab, i) => {
                        const preVal = pickSeries(parsedPre, i);
                        const postVal = pickSeries(parsedPost, i);
                        const maxVal = Math.max(preVal, postVal, 1);
                        return (
                          <div key={i}>
                            <div className="flex justify-between text-sm">
                              <span className="text-slate-700">{lab}</span>
                              <span className="text-slate-500">Pre {preVal} / Post {postVal}</span>
                            </div>
                            <div className="h-3 bg-slate-200 rounded overflow-hidden flex">
                              <div className="h-full bg-slate-400 transition-all" style={{ width: `${(preVal/maxVal)*50}%` }} />
                              <div className="h-full bg-emerald-500 transition-all" style={{ width: `${(postVal/maxVal)*50}%` }} />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="text-sm text-slate-600">
                      光谱均值：Pre {preAvg(parsedPre)} / Post {preAvg(parsedPost)}
                      <div className="mt-2 h-2 bg-slate-200 rounded relative">
                        {/* 用竖线标均值位置 */}
                        <div className="absolute top-0 bottom-0 w-0.5 bg-slate-500" style={{ left: `${preAvg(parsedPre)}%` }} />
                        <div className="absolute top-0 bottom-0 w-0.5 bg-emerald-500" style={{ left: `${preAvg(parsedPost)}%` }} />
                      </div>
                    </div>
                  )}
                </div>
              )}

              <p className="text-xs text-slate-500">
                * “模拟 +1” 仅用于无后端时演示；接入 API/WebSocket 后，用真实提交更新对应统计即可。
              </p>
            </div>
          </SectionCard>
        </section>
      </div>
    </div>
  );
}

/* -------------------- 小工具函数 -------------------- */
function resizeArray(arr, len, fill = 0) {
  const next = arr.slice(0, len);
  while (next.length < len) next.push(fill);
  return next;
}
function swap(arr, i, j) {
  const a = [...arr]; [a[i], a[j]] = [a[j], a[i]]; return a;
}
function shuffle(a) {
  const arr = [...a];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}
function safeParse(s) { try { return s ? JSON.parse(s) : null; } catch { return null; } }
function pickSeries(snap, i) {
  // 单选/多选
  if (Array.isArray(snap.counts)) return snap.counts[i] || 0;
  // 排序（Borda 分）
  if (Array.isArray(snap.rankScores)) return snap.rankScores[i] || 0;
  // 信心投票：用票数对比（也可叠加平均信心）
  if (Array.isArray(snap.confCounts)) return snap.confCounts[i] || 0;
  return 0;
}
function preAvg(snap) {
  if (!snap || !snap.spectrumN) return 0;
  return Math.min(100, Math.max(0, (snap.spectrumSum / snap.spectrumN) || 0));
}
