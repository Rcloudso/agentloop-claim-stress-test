const state = {
  cases: [],
  selectedCase: null,
  running: false,
  report: "",
  language: localStorage.getItem("agentloop.language") || detectBrowserLanguage(),
  theme: localStorage.getItem("agentloop.theme") || detectTheme(),
};

const els = {
  apiKey: document.querySelector("#apiKeyInput"),
  model: document.querySelector("#modelInput"),
  baseURL: document.querySelector("#baseUrlInput"),
  claim: document.querySelector("#claimInput"),
  scenario: document.querySelector("#scenarioInput"),
  caseList: document.querySelector("#caseList"),
  timeline: document.querySelector("#timeline"),
  artifacts: document.querySelector("#artifacts"),
  report: document.querySelector("#reportBox"),
  status: document.querySelector("#connectionState"),
  caseTitle: document.querySelector("#caseTitle"),
  caseSubtitle: document.querySelector("#caseSubtitle"),
  clarifyPanel: document.querySelector("#clarifyPanel"),
  clarifyState: document.querySelector("#clarifyState"),
  questionBox: document.querySelector("#questionBox"),
  answer: document.querySelector("#answerInput"),
  advance: document.querySelector("#advanceButton"),
  copyReport: document.querySelector("#copyReportButton"),
  startForm: document.querySelector("#startForm"),
  answerForm: document.querySelector("#answerForm"),
  refresh: document.querySelector("#refreshButton"),
  newCase: document.querySelector("#newCaseButton"),
  language: document.querySelector("#languageSelect"),
  theme: document.querySelector("#themeToggle"),
};

const translations = {
  zh: {
    brandSubtitle: "主张压力测试",
    workspaceControls: "工作区",
    languageLabel: "语言",
    themeDark: "深色模式",
    themeLight: "浅色模式",
    newCase: "新案例",
    recentCases: "最近案例",
    eyebrow: "本地 Agent 工作台",
    newStressTest: "新的压力测试",
    newSubtitle: "配置模型，输入主张，然后观察循环如何运行。",
    privacyNote: "密钥仅保留在当前浏览器会话。",
    modelPanel: "模型",
    sessionOnly: "仅当前会话",
    apiKey: "API key",
    model: "模型",
    baseUrl: "Base URL",
    claimPanel: "主张",
    firstLoop: "第一轮循环",
    startHint: "第一轮会返回一个最高信息量的澄清问题。",
    scenario: "场景",
    claimToTest: "要压力测试的主张",
    startStressTest: "开始压力测试",
    clarifyLoop: "澄清循环",
    waiting: "等待中",
    waitingAnswer: "等待你的回答",
    complete: "已完成",
    send: "发送",
    timeline: "时间线",
    timelineHint: "流式阶段进度会显示在这里。",
    runAttackLoop: "运行攻击循环",
    artifacts: "产物",
    artifactsHint: "每个循环阶段的结构化输出。",
    refresh: "刷新",
    report: "报告",
    reportHint: "可直接复制的 Markdown 压力测试包。",
    copy: "复制",
    idle: "空闲",
    running: "运行中",
    noCases: "暂无案例。",
    noArtifacts: "暂无产物。",
    noTimeline: "暂无时间线事件。",
    reportPlaceholder: "评委测试完成后，报告会显示在这里。",
    claimPlaceholder: "粘贴你想增强的立场",
    answerPlaceholder: "输入你的回答",
    apiKeyPlaceholder: "必填",
    modelPlaceholder: "gpt-4.1-mini 或兼容模型",
    copied: "报告已复制。",
    enterClaim: "请输入主张。",
    selectCase: "请先选择案例。",
    enterAnswer: "请输入回答。",
    apiKeyRequired: "API key 必填。",
    modelRequired: "模型必填。",
    failedLoadCase: "加载案例失败。",
    noReport: "暂无报告。",
    requestFailed: "请求失败。",
    somethingWrong: "出错了。",
    clarificationComplete: "澄清完成。",
    artifactExpertLens: "专家视角",
    artifactClarification: "澄清",
    artifactArgumentMap: "论证地图",
    artifactAttackSet: "红队攻击",
    artifactPatchSet: "修补方案",
    artifactJudgeTest: "评委测试",
  },
  en: {
    brandSubtitle: "Claim Stress-Test",
    workspaceControls: "Workspace",
    languageLabel: "Language",
    themeDark: "Dark mode",
    themeLight: "Light mode",
    newCase: "New case",
    recentCases: "Recent cases",
    eyebrow: "Local agent workspace",
    newStressTest: "New stress test",
    newSubtitle: "Configure a model, enter a claim, and watch the loop work.",
    privacyNote: "Keys stay in this browser session.",
    modelPanel: "Model",
    sessionOnly: "Session only",
    apiKey: "API key",
    model: "Model",
    baseUrl: "Base URL",
    claimPanel: "Claim",
    firstLoop: "First loop",
    startHint: "The first response will be a single high-value clarification question.",
    scenario: "Scenario",
    claimToTest: "Claim to stress-test",
    startStressTest: "Start stress test",
    clarifyLoop: "Clarify Loop",
    waiting: "Waiting",
    waitingAnswer: "Waiting for your answer",
    complete: "Complete",
    send: "Send",
    timeline: "Timeline",
    timelineHint: "Streaming stage progress appears here.",
    runAttackLoop: "Run attack loop",
    artifacts: "Artifacts",
    artifactsHint: "Structured outputs from each loop stage.",
    refresh: "Refresh",
    report: "Report",
    reportHint: "A Markdown-ready stress-test package.",
    copy: "Copy",
    idle: "Idle",
    running: "Running",
    noCases: "No cases yet.",
    noArtifacts: "No artifacts yet.",
    noTimeline: "No timeline events yet.",
    reportPlaceholder: "The report will appear after the judge test.",
    claimPlaceholder: "Paste the position you want to strengthen",
    answerPlaceholder: "Type your answer",
    apiKeyPlaceholder: "Required",
    modelPlaceholder: "gpt-4.1-mini or compatible model",
    copied: "Report copied.",
    enterClaim: "Please enter a claim.",
    selectCase: "Select a case first.",
    enterAnswer: "Please enter an answer.",
    apiKeyRequired: "API key is required.",
    modelRequired: "Model is required.",
    failedLoadCase: "Failed to load case.",
    noReport: "No report.",
    requestFailed: "Request failed.",
    somethingWrong: "Something went wrong.",
    clarificationComplete: "Clarification complete.",
    artifactExpertLens: "Expert lens",
    artifactClarification: "Clarification",
    artifactArgumentMap: "Argument map",
    artifactAttackSet: "Red team attacks",
    artifactPatchSet: "Patch set",
    artifactJudgeTest: "Judge test",
  },
  ja: {
    brandSubtitle: "主張ストレステスト",
    workspaceControls: "ワークスペース",
    languageLabel: "言語",
    themeDark: "ダークモード",
    themeLight: "ライトモード",
    newCase: "新規ケース",
    recentCases: "最近のケース",
    eyebrow: "ローカル Agent ワークスペース",
    newStressTest: "新しいストレステスト",
    newSubtitle: "モデルを設定し、主張を入力して、ループの進行を確認します。",
    privacyNote: "キーはこのブラウザセッション内だけに保持されます。",
    modelPanel: "モデル",
    sessionOnly: "このセッションのみ",
    apiKey: "API key",
    model: "モデル",
    baseUrl: "Base URL",
    claimPanel: "主張",
    firstLoop: "最初のループ",
    startHint: "最初の応答は、情報量の高い明確化質問を1つ返します。",
    scenario: "シナリオ",
    claimToTest: "検証する主張",
    startStressTest: "ストレステスト開始",
    clarifyLoop: "明確化ループ",
    waiting: "待機中",
    waitingAnswer: "回答待ち",
    complete: "完了",
    send: "送信",
    timeline: "タイムライン",
    timelineHint: "ストリーミングの段階進行がここに表示されます。",
    runAttackLoop: "攻撃ループを実行",
    artifacts: "成果物",
    artifactsHint: "各ループ段階の構造化出力。",
    refresh: "更新",
    report: "レポート",
    reportHint: "Markdown として使えるストレステスト資料。",
    copy: "コピー",
    idle: "待機中",
    running: "実行中",
    noCases: "ケースはまだありません。",
    noArtifacts: "成果物はまだありません。",
    noTimeline: "タイムラインイベントはまだありません。",
    reportPlaceholder: "審査員テスト後にレポートが表示されます。",
    claimPlaceholder: "強化したい立場を貼り付けてください",
    answerPlaceholder: "回答を入力",
    apiKeyPlaceholder: "必須",
    modelPlaceholder: "gpt-4.1-mini または互換モデル",
    copied: "レポートをコピーしました。",
    enterClaim: "主張を入力してください。",
    selectCase: "先にケースを選択してください。",
    enterAnswer: "回答を入力してください。",
    apiKeyRequired: "API key は必須です。",
    modelRequired: "モデルは必須です。",
    failedLoadCase: "ケースの読み込みに失敗しました。",
    noReport: "レポートはまだありません。",
    requestFailed: "リクエストに失敗しました。",
    somethingWrong: "問題が発生しました。",
    clarificationComplete: "明確化が完了しました。",
    artifactExpertLens: "専門家レンズ",
    artifactClarification: "明確化",
    artifactArgumentMap: "論証マップ",
    artifactAttackSet: "レッドチーム攻撃",
    artifactPatchSet: "修正案",
    artifactJudgeTest: "審査員テスト",
  },
  ko: {
    brandSubtitle: "주장 압박 테스트",
    workspaceControls: "작업 공간",
    languageLabel: "언어",
    themeDark: "다크 모드",
    themeLight: "라이트 모드",
    newCase: "새 사례",
    recentCases: "최근 사례",
    eyebrow: "로컬 Agent 작업 공간",
    newStressTest: "새 압박 테스트",
    newSubtitle: "모델을 설정하고 주장을 입력한 뒤 루프 진행을 확인하세요.",
    privacyNote: "키는 현재 브라우저 세션에만 유지됩니다.",
    modelPanel: "모델",
    sessionOnly: "현재 세션만",
    apiKey: "API key",
    model: "모델",
    baseUrl: "Base URL",
    claimPanel: "주장",
    firstLoop: "첫 번째 루프",
    startHint: "첫 응답은 정보량이 높은 명확화 질문 하나입니다.",
    scenario: "상황",
    claimToTest: "압박 테스트할 주장",
    startStressTest: "압박 테스트 시작",
    clarifyLoop: "명확화 루프",
    waiting: "대기 중",
    waitingAnswer: "답변 대기 중",
    complete: "완료",
    send: "보내기",
    timeline: "타임라인",
    timelineHint: "스트리밍 단계 진행이 여기에 표시됩니다.",
    runAttackLoop: "공격 루프 실행",
    artifacts: "결과물",
    artifactsHint: "각 루프 단계의 구조화 출력.",
    refresh: "새로고침",
    report: "보고서",
    reportHint: "Markdown으로 바로 쓸 수 있는 압박 테스트 패키지.",
    copy: "복사",
    idle: "대기",
    running: "실행 중",
    noCases: "아직 사례가 없습니다.",
    noArtifacts: "아직 결과물이 없습니다.",
    noTimeline: "아직 타임라인 이벤트가 없습니다.",
    reportPlaceholder: "심사 테스트 후 보고서가 여기에 표시됩니다.",
    claimPlaceholder: "강화하고 싶은 입장을 붙여넣으세요",
    answerPlaceholder: "답변 입력",
    apiKeyPlaceholder: "필수",
    modelPlaceholder: "gpt-4.1-mini 또는 호환 모델",
    copied: "보고서를 복사했습니다.",
    enterClaim: "주장을 입력하세요.",
    selectCase: "먼저 사례를 선택하세요.",
    enterAnswer: "답변을 입력하세요.",
    apiKeyRequired: "API key가 필요합니다.",
    modelRequired: "모델이 필요합니다.",
    failedLoadCase: "사례를 불러오지 못했습니다.",
    noReport: "아직 보고서가 없습니다.",
    requestFailed: "요청에 실패했습니다.",
    somethingWrong: "문제가 발생했습니다.",
    clarificationComplete: "명확화가 완료되었습니다.",
    artifactExpertLens: "전문가 렌즈",
    artifactClarification: "명확화",
    artifactArgumentMap: "논증 지도",
    artifactAttackSet: "레드팀 공격",
    artifactPatchSet: "수정안",
    artifactJudgeTest: "심사 테스트",
  },
  es: {
    brandSubtitle: "Prueba de tesis",
    workspaceControls: "Espacio de trabajo",
    languageLabel: "Idioma",
    themeDark: "Modo oscuro",
    themeLight: "Modo claro",
    newCase: "Nuevo caso",
    recentCases: "Casos recientes",
    eyebrow: "Espacio local de Agent",
    newStressTest: "Nueva prueba",
    newSubtitle: "Configura un modelo, escribe una tesis y observa el bucle.",
    privacyNote: "Las claves solo viven en esta sesion del navegador.",
    modelPanel: "Modelo",
    sessionOnly: "Solo sesion",
    apiKey: "API key",
    model: "Modelo",
    baseUrl: "Base URL",
    claimPanel: "Tesis",
    firstLoop: "Primer bucle",
    startHint: "La primera respuesta sera una pregunta de aclaracion de alto valor.",
    scenario: "Escenario",
    claimToTest: "Tesis a probar",
    startStressTest: "Iniciar prueba",
    clarifyLoop: "Bucle de aclaracion",
    waiting: "En espera",
    waitingAnswer: "Esperando tu respuesta",
    complete: "Completo",
    send: "Enviar",
    timeline: "Linea de tiempo",
    timelineHint: "El progreso por etapas aparece aqui en streaming.",
    runAttackLoop: "Ejecutar ataque",
    artifacts: "Artefactos",
    artifactsHint: "Salidas estructuradas de cada etapa.",
    refresh: "Actualizar",
    report: "Informe",
    reportHint: "Paquete de prueba listo para Markdown.",
    copy: "Copiar",
    idle: "Inactivo",
    running: "Ejecutando",
    noCases: "Aun no hay casos.",
    noArtifacts: "Aun no hay artefactos.",
    noTimeline: "Aun no hay eventos.",
    reportPlaceholder: "El informe aparecera despues de la prueba de juez.",
    claimPlaceholder: "Pega la postura que quieres fortalecer",
    answerPlaceholder: "Escribe tu respuesta",
    apiKeyPlaceholder: "Obligatorio",
    modelPlaceholder: "gpt-4.1-mini o modelo compatible",
    copied: "Informe copiado.",
    enterClaim: "Escribe una tesis.",
    selectCase: "Selecciona un caso primero.",
    enterAnswer: "Escribe una respuesta.",
    apiKeyRequired: "API key es obligatoria.",
    modelRequired: "El modelo es obligatorio.",
    failedLoadCase: "No se pudo cargar el caso.",
    noReport: "Aun no hay informe.",
    requestFailed: "La solicitud fallo.",
    somethingWrong: "Algo salio mal.",
    clarificationComplete: "Aclaracion completa.",
    artifactExpertLens: "Lente experta",
    artifactClarification: "Aclaracion",
    artifactArgumentMap: "Mapa argumental",
    artifactAttackSet: "Ataques red team",
    artifactPatchSet: "Correcciones",
    artifactJudgeTest: "Prueba de juez",
  },
};

const stateLabels = {
  zh: {
    intake: "输入中",
    lens_selected: "已选择视角",
    clarifying: "澄清中",
    clarified: "已澄清",
    argument_mapped: "已建立论证地图",
    attacked: "已完成红队攻击",
    patched: "已修补",
    judged: "已评测",
  },
  en: {
    intake: "intake",
    lens_selected: "lens selected",
    clarifying: "clarifying",
    clarified: "clarified",
    argument_mapped: "argument mapped",
    attacked: "attacked",
    patched: "patched",
    judged: "judged",
  },
  ja: {
    intake: "入力中",
    lens_selected: "レンズ選択済み",
    clarifying: "明確化中",
    clarified: "明確化済み",
    argument_mapped: "論証マップ作成済み",
    attacked: "レッドチーム攻撃済み",
    patched: "修正済み",
    judged: "評価済み",
  },
  ko: {
    intake: "입력 중",
    lens_selected: "렌즈 선택됨",
    clarifying: "명확화 중",
    clarified: "명확화 완료",
    argument_mapped: "논증 지도 작성됨",
    attacked: "레드팀 공격 완료",
    patched: "수정 완료",
    judged: "평가 완료",
  },
  es: {
    intake: "entrada",
    lens_selected: "lente seleccionada",
    clarifying: "en aclaracion",
    clarified: "aclarado",
    argument_mapped: "mapa creado",
    attacked: "ataque completado",
    patched: "corregido",
    judged: "evaluado",
  },
};

const eventLabels = {
  zh: {
    case_created: "案例已创建",
    stage_started: "阶段开始",
    model_call_started: "模型调用开始",
    model_call_completed: "模型调用完成",
    stage_completed: "阶段完成",
    awaiting_user: "等待用户",
    report_ready: "报告就绪",
    error: "错误",
  },
  en: {
    case_created: "case created",
    stage_started: "stage started",
    model_call_started: "model call started",
    model_call_completed: "model call completed",
    stage_completed: "stage completed",
    awaiting_user: "awaiting user",
    report_ready: "report ready",
    error: "error",
  },
  ja: {
    case_created: "ケース作成済み",
    stage_started: "段階開始",
    model_call_started: "モデル呼び出し開始",
    model_call_completed: "モデル呼び出し完了",
    stage_completed: "段階完了",
    awaiting_user: "ユーザー待ち",
    report_ready: "レポート準備完了",
    error: "エラー",
  },
  ko: {
    case_created: "사례 생성됨",
    stage_started: "단계 시작",
    model_call_started: "모델 호출 시작",
    model_call_completed: "모델 호출 완료",
    stage_completed: "단계 완료",
    awaiting_user: "사용자 대기",
    report_ready: "보고서 준비됨",
    error: "오류",
  },
  es: {
    case_created: "caso creado",
    stage_started: "etapa iniciada",
    model_call_started: "llamada al modelo iniciada",
    model_call_completed: "llamada al modelo completada",
    stage_completed: "etapa completada",
    awaiting_user: "esperando al usuario",
    report_ready: "informe listo",
    error: "error",
  },
};

els.language.value = state.language;
applyTheme();
applyLanguage();

els.startForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  try {
    const claim = els.claim.value.trim();
    if (!claim) return notify(t("enterClaim"));
    await consumeStream("/api/cases/start-stream", {
      claim,
      scenario: els.scenario.value.trim() || "debate",
      config: modelConfig(),
    });
    await loadCases();
  } catch (error) {
    showError(error);
  }
});

els.answerForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  try {
    if (!state.selectedCase) return notify(t("selectCase"));
    const answer = els.answer.value.trim();
    if (!answer) return notify(t("enterAnswer"));
    els.answer.value = "";
    await consumeStream(`/api/cases/${encodeURIComponent(state.selectedCase.id)}/answer-stream`, {
      answer,
      config: modelConfig(),
    });
    await loadCase(state.selectedCase.id);
  } catch (error) {
    showError(error);
  }
});

els.advance.addEventListener("click", async () => {
  try {
    if (!state.selectedCase) return notify(t("selectCase"));
    await consumeStream(`/api/cases/${encodeURIComponent(state.selectedCase.id)}/advance-stream`, {
      config: modelConfig(),
    });
    await loadCase(state.selectedCase.id);
  } catch (error) {
    showError(error);
  }
});

els.refresh.addEventListener("click", async () => {
  if (state.selectedCase) await loadCase(state.selectedCase.id);
  await loadCases();
});

els.language.addEventListener("change", () => {
  state.language = els.language.value;
  localStorage.setItem("agentloop.language", state.language);
  applyLanguage();
  renderCases();
  if (state.selectedCase) renderSelectedCase();
});

els.theme.addEventListener("click", () => {
  state.theme = state.theme === "dark" ? "light" : "dark";
  localStorage.setItem("agentloop.theme", state.theme);
  applyTheme();
});

els.newCase.addEventListener("click", () => {
  state.selectedCase = null;
  els.caseTitle.textContent = t("newStressTest");
  els.caseSubtitle.textContent = t("newSubtitle");
  els.clarifyPanel.classList.add("hidden");
  els.timeline.innerHTML = "";
  els.artifacts.textContent = t("noArtifacts");
  els.artifacts.classList.add("empty");
  els.report.textContent = t("reportPlaceholder");
  els.copyReport.disabled = true;
  renderCases();
});

els.copyReport.addEventListener("click", async () => {
  if (!state.report) return;
  await navigator.clipboard.writeText(state.report);
  notify(t("copied"));
});

await loadCases();

function modelConfig() {
  const apiKey = els.apiKey.value.trim();
  const model = els.model.value.trim();
  const baseURL = els.baseURL.value.trim();
  if (!apiKey) throw new Error(t("apiKeyRequired"));
  if (!model) throw new Error(t("modelRequired"));
  return { apiKey, model, ...(baseURL ? { baseURL } : {}) };
}

async function loadCases() {
  const response = await fetch("/api/cases");
  state.cases = await response.json();
  renderCases();
}

async function loadCase(caseId) {
  const response = await fetch(`/api/cases/${encodeURIComponent(caseId)}`);
  if (!response.ok) throw new Error(t("failedLoadCase"));
  const details = await response.json();
  state.selectedCase = details;
  renderSelectedCase();
  renderCases();
}

function renderCases() {
  els.caseList.innerHTML = "";
  if (state.cases.length === 0) {
    const empty = document.createElement("div");
    empty.className = "case-meta";
    empty.textContent = t("noCases");
    els.caseList.append(empty);
    return;
  }

  for (const item of state.cases) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "case-item" + (state.selectedCase?.id === item.id ? " active" : "");
    button.innerHTML = `
      <strong>${escapeHtml(item.claimPreview)}</strong>
      <div class="case-meta">${escapeHtml(item.scenario)} · ${escapeHtml(localizeCaseState(item.state))} · ${formatDate(item.updatedAt)}</div>
    `;
    button.addEventListener("click", () => loadCase(item.id).catch(showError));
    els.caseList.append(button);
  }
}

function renderSelectedCase() {
  const item = state.selectedCase;
  if (!item) return;
  els.caseTitle.textContent = item.claimPreview;
  els.caseSubtitle.textContent = `${item.scenario} · ${localizeCaseState(item.state)}`;
  renderClarify(item);
  renderTimeline(item.events ?? []);
  renderArtifacts(item.artifacts ?? {});
  loadReport(item.id).catch(() => {
    state.report = "";
    els.report.textContent = t("reportPlaceholder");
    els.copyReport.disabled = true;
  });
}

function renderClarify(item) {
  const clarification = item.artifacts?.clarification;
  if (!clarification) {
    els.clarifyPanel.classList.add("hidden");
    return;
  }
  els.clarifyPanel.classList.remove("hidden");
  els.clarifyState.textContent = clarification.needsMoreInfo ? t("waitingAnswer") : t("complete");
  els.questionBox.textContent = clarification.nextQuestion || clarification.readySummary || t("clarificationComplete");
  els.answerForm.querySelector("button").disabled = !clarification.needsMoreInfo || state.running;
  els.answer.disabled = !clarification.needsMoreInfo || state.running;
  els.advance.disabled = clarification.needsMoreInfo || state.running || item.state === "judged";
}

function renderTimeline(events) {
  els.timeline.innerHTML = "";
  if (events.length === 0) {
    els.timeline.innerHTML = `<div class="empty">${escapeHtml(t("noTimeline"))}</div>`;
    return;
  }
  for (const event of events) {
    appendTimelineEvent(event);
  }
}

function appendTimelineEvent(event) {
  const row = document.createElement("div");
  row.className = "timeline-event";
  if (event.eventType === "error") row.classList.add("error");
  if (event.eventType.endsWith("completed") || event.eventType === "report_ready") row.classList.add("done");
  row.innerHTML = `
    <div class="event-title">${escapeHtml(localizeEvent(event.eventType))}</div>
    <div>${escapeHtml(event.message ?? "")}</div>
    <div class="event-meta">${escapeHtml(event.stage ?? "")}${event.durationMs ? ` · ${event.durationMs}ms` : ""}</div>
  `;
  els.timeline.append(row);
}

function renderArtifacts(artifacts) {
  const blocks = [
    [t("artifactExpertLens"), artifacts.expertLens],
    [t("artifactClarification"), artifacts.clarification],
    [t("artifactArgumentMap"), artifacts.argumentMap],
    [t("artifactAttackSet"), artifacts.attackSet],
    [t("artifactPatchSet"), artifacts.patchSet],
    [t("artifactJudgeTest"), artifacts.judgeTest],
  ].filter(([, value]) => value);

  els.artifacts.classList.toggle("empty", blocks.length === 0);
  if (blocks.length === 0) {
    els.artifacts.textContent = t("noArtifacts");
    return;
  }

  els.artifacts.innerHTML = "";
  for (const [title, value] of blocks) {
    const block = document.createElement("div");
    block.className = "artifact-block";
    block.innerHTML = `<h4>${escapeHtml(title)}</h4><pre>${escapeHtml(JSON.stringify(value, null, 2))}</pre>`;
    els.artifacts.append(block);
  }
}

async function loadReport(caseId) {
  const response = await fetch(`/api/cases/${encodeURIComponent(caseId)}/report`);
  if (!response.ok) throw new Error(t("noReport"));
  state.report = await response.text();
  els.report.textContent = state.report;
  els.copyReport.disabled = false;
}

async function consumeStream(url, body) {
  try {
    setRunning(true);
    const response = await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: t("requestFailed") }));
      throw new Error(error.error || t("requestFailed"));
    }
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() || "";
      for (const line of lines) {
        if (!line.trim()) continue;
        handleStreamEvent(JSON.parse(line));
      }
    }
    if (buffer.trim()) handleStreamEvent(JSON.parse(buffer));
  } catch (error) {
    showError(error);
  } finally {
    setRunning(false);
  }
}

function handleStreamEvent(event) {
  appendTimelineEvent(event);
  if (event.eventType === "error") {
    notify(event.message || t("somethingWrong"));
  }
  if (event.payload?.details) {
    state.selectedCase = event.payload.details;
    renderSelectedCase();
  }
  if (event.payload?.report) {
    state.report = event.payload.report;
    els.report.textContent = state.report;
    els.copyReport.disabled = false;
  }
}

function setRunning(value) {
  state.running = value;
  els.status.textContent = value ? t("running") : t("idle");
  els.status.classList.toggle("running", value);
  els.advance.disabled = value || !state.selectedCase;
}

function notify(message) {
  els.status.textContent = message;
  window.setTimeout(() => {
    if (!state.running) els.status.textContent = t("idle");
  }, 2500);
}

function showError(error) {
  notify(error instanceof Error ? error.message : String(error));
}

function applyLanguage() {
  document.documentElement.lang = languageTag(state.language);
  for (const node of document.querySelectorAll("[data-i18n]")) {
    node.textContent = t(node.dataset.i18n);
  }
  els.theme.textContent = state.theme === "dark" ? t("themeLight") : t("themeDark");
  els.status.textContent = state.running ? t("running") : t("idle");
  els.claim.placeholder = t("claimPlaceholder");
  els.answer.placeholder = t("answerPlaceholder");
  els.apiKey.placeholder = t("apiKeyPlaceholder");
  els.model.placeholder = t("modelPlaceholder");
  if (!state.selectedCase) {
    els.caseTitle.textContent = t("newStressTest");
    els.caseSubtitle.textContent = t("newSubtitle");
    if (!state.report) els.report.textContent = t("reportPlaceholder");
  }
  if (els.artifacts.classList.contains("empty")) {
    els.artifacts.textContent = t("noArtifacts");
  }
}

function applyTheme() {
  document.documentElement.dataset.theme = state.theme;
  els.theme.textContent = state.theme === "dark" ? t("themeLight") : t("themeDark");
}

function t(key) {
  return translations[state.language]?.[key] ?? translations.en[key] ?? key;
}

function localizeCaseState(value) {
  return stateLabels[state.language]?.[value] ?? value;
}

function localizeEvent(value) {
  return eventLabels[state.language]?.[value] ?? String(value).replaceAll("_", " ");
}

function detectBrowserLanguage() {
  const language = navigator.language.toLowerCase();
  if (language.startsWith("zh")) return "zh";
  if (language.startsWith("ja")) return "ja";
  if (language.startsWith("ko")) return "ko";
  if (language.startsWith("es")) return "es";
  return "en";
}

function languageTag(language) {
  const tags = { zh: "zh-CN", en: "en", ja: "ja", ko: "ko", es: "es" };
  return tags[language] ?? "en";
}

function detectTheme() {
  return window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function formatDate(value) {
  const timestamp = new Date(value).getTime();
  if (Number.isNaN(timestamp)) return "";
  return new Date(timestamp).toLocaleString(languageTag(state.language), {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}
