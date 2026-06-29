export type LanguageCode = "zh" | "ja" | "ko" | "es" | "en";

export type LanguageProfile = {
  code: LanguageCode;
  name: string;
  labels: Labels;
};

type Labels = {
  claimPrompt: string;
  caseId: string;
  scenario: string;
  state: string;
  originalClaim: string;
  expertLens: string;
  whyThisLens: string;
  nextQuestion: string;
  clarificationComplete: (caseId: string) => string;
  noCases: string;
  completedStages: string;
  noAutomaticStages: string;
  reportWritten: string;
  reportTitle: string;
  domain: string;
  expert: string;
  questioningPrinciple: string;
  blindspots: string;
  clarification: string;
  knownFacts: string;
  missingInfo: string;
  readySummary: string;
  notReadyYet: string;
  clarificationTurns: string;
  question: string;
  answer: string;
  argumentMap: string;
  claim: string;
  definitions: string;
  grounds: string;
  warrants: string;
  backing: string;
  qualifiers: string;
  likelyVulnerabilities: string;
  redTeamAttacks: string;
  strongestAttack: string;
  type: string;
  severity: string;
  argument: string;
  followUpQuestions: string;
  patchSet: string;
  patchedPosition: string;
  responseStrategy: string;
  revisedBoundary: string;
  talkingPoints: string;
  residualRisk: string;
  remainingRisks: string;
  judgeTest: string;
  score: string;
  likelyConcerns: string;
  bestOpeningFrame: string;
  crossExaminationDrills: string;
  finalAdvice: string;
  none: string;
};

const profiles: Record<LanguageCode, LanguageProfile> = {
  zh: {
    code: "zh",
    name: "Chinese",
    labels: {
      claimPrompt: "主张：",
      caseId: "案例 ID",
      scenario: "场景",
      state: "状态",
      originalClaim: "原始主张",
      expertLens: "专家方法论视角",
      whyThisLens: "选择理由",
      nextQuestion: "下一个问题",
      clarificationComplete: (caseId) => `澄清完成。运行：agentloop advance ${caseId}`,
      noCases: "暂无案例。",
      completedStages: "已完成阶段",
      noAutomaticStages: "没有需要执行的自动阶段。",
      reportWritten: "报告已写入",
      reportTitle: "AgentLoop 报告",
      domain: "领域",
      expert: "专家",
      questioningPrinciple: "提问原则",
      blindspots: "盲区",
      clarification: "澄清",
      knownFacts: "已知信息",
      missingInfo: "缺失信息",
      readySummary: "就绪摘要",
      notReadyYet: "尚未就绪",
      clarificationTurns: "澄清轮次",
      question: "问",
      answer: "答",
      argumentMap: "论证地图",
      claim: "主张",
      definitions: "定义",
      grounds: "理由",
      warrants: "论证桥梁",
      backing: "支撑",
      qualifiers: "限定条件",
      likelyVulnerabilities: "可能漏洞",
      redTeamAttacks: "红队攻击",
      strongestAttack: "最强攻击",
      type: "类型",
      severity: "严重度",
      argument: "论证",
      followUpQuestions: "追问",
      patchSet: "修补方案",
      patchedPosition: "修补后的立场",
      responseStrategy: "回应策略",
      revisedBoundary: "修订边界",
      talkingPoints: "表达要点",
      residualRisk: "残余风险",
      remainingRisks: "剩余风险",
      judgeTest: "评委测试",
      score: "分数",
      likelyConcerns: "可能顾虑",
      bestOpeningFrame: "最佳开场框架",
      crossExaminationDrills: "质询训练",
      finalAdvice: "最终建议",
      none: "无",
    },
  },
  ja: {
    code: "ja",
    name: "Japanese",
    labels: {
      claimPrompt: "主張：",
      caseId: "ケース ID",
      scenario: "シナリオ",
      state: "状態",
      originalClaim: "元の主張",
      expertLens: "専門家の方法論レンズ",
      whyThisLens: "選定理由",
      nextQuestion: "次の質問",
      clarificationComplete: (caseId) => `明確化が完了しました。実行：agentloop advance ${caseId}`,
      noCases: "ケースはまだありません。",
      completedStages: "完了した段階",
      noAutomaticStages: "実行する自動段階はありません。",
      reportWritten: "レポートを書き込みました",
      reportTitle: "AgentLoop レポート",
      domain: "領域",
      expert: "専門家",
      questioningPrinciple: "質問原則",
      blindspots: "盲点",
      clarification: "明確化",
      knownFacts: "既知の情報",
      missingInfo: "不足情報",
      readySummary: "準備完了の要約",
      notReadyYet: "まだ準備できていません",
      clarificationTurns: "明確化のやり取り",
      question: "質問",
      answer: "回答",
      argumentMap: "論証マップ",
      claim: "主張",
      definitions: "定義",
      grounds: "根拠",
      warrants: "論証の橋渡し",
      backing: "支え",
      qualifiers: "限定条件",
      likelyVulnerabilities: "想定される弱点",
      redTeamAttacks: "レッドチーム攻撃",
      strongestAttack: "最強の攻撃",
      type: "種類",
      severity: "深刻度",
      argument: "論点",
      followUpQuestions: "追加質問",
      patchSet: "修正案",
      patchedPosition: "修正後の立場",
      responseStrategy: "応答戦略",
      revisedBoundary: "修正された境界",
      talkingPoints: "話すべき要点",
      residualRisk: "残余リスク",
      remainingRisks: "残るリスク",
      judgeTest: "審査員テスト",
      score: "スコア",
      likelyConcerns: "想定される懸念",
      bestOpeningFrame: "最適な導入フレーム",
      crossExaminationDrills: "反対尋問ドリル",
      finalAdvice: "最終助言",
      none: "なし",
    },
  },
  ko: {
    code: "ko",
    name: "Korean",
    labels: {
      claimPrompt: "주장: ",
      caseId: "사례 ID",
      scenario: "상황",
      state: "상태",
      originalClaim: "원래 주장",
      expertLens: "전문가 방법론 렌즈",
      whyThisLens: "선택 이유",
      nextQuestion: "다음 질문",
      clarificationComplete: (caseId) => `명확화가 완료되었습니다. 실행: agentloop advance ${caseId}`,
      noCases: "아직 사례가 없습니다.",
      completedStages: "완료된 단계",
      noAutomaticStages: "실행할 자동 단계가 없습니다.",
      reportWritten: "보고서를 썼습니다",
      reportTitle: "AgentLoop 보고서",
      domain: "분야",
      expert: "전문가",
      questioningPrinciple: "질문 원칙",
      blindspots: "맹점",
      clarification: "명확화",
      knownFacts: "알려진 정보",
      missingInfo: "부족한 정보",
      readySummary: "준비 요약",
      notReadyYet: "아직 준비되지 않음",
      clarificationTurns: "명확화 문답",
      question: "질문",
      answer: "답변",
      argumentMap: "논증 지도",
      claim: "주장",
      definitions: "정의",
      grounds: "근거",
      warrants: "논증 연결고리",
      backing: "뒷받침",
      qualifiers: "한정 조건",
      likelyVulnerabilities: "예상 취약점",
      redTeamAttacks: "레드팀 공격",
      strongestAttack: "가장 강한 공격",
      type: "유형",
      severity: "심각도",
      argument: "논거",
      followUpQuestions: "후속 질문",
      patchSet: "수정안",
      patchedPosition: "수정된 입장",
      responseStrategy: "대응 전략",
      revisedBoundary: "수정된 경계",
      talkingPoints: "발언 포인트",
      residualRisk: "잔여 위험",
      remainingRisks: "남은 위험",
      judgeTest: "심사 테스트",
      score: "점수",
      likelyConcerns: "예상 우려",
      bestOpeningFrame: "최적의 도입 프레임",
      crossExaminationDrills: "반대신문 훈련",
      finalAdvice: "최종 조언",
      none: "없음",
    },
  },
  es: {
    code: "es",
    name: "Spanish",
    labels: {
      claimPrompt: "Tesis: ",
      caseId: "Caso ID",
      scenario: "Escenario",
      state: "Estado",
      originalClaim: "Tesis original",
      expertLens: "Lente metodologica experta",
      whyThisLens: "Motivo de seleccion",
      nextQuestion: "Siguiente pregunta",
      clarificationComplete: (caseId) => `Clarificacion completa. Ejecuta: agentloop advance ${caseId}`,
      noCases: "No hay casos todavia.",
      completedStages: "Etapas completadas",
      noAutomaticStages: "No hay etapas automaticas pendientes.",
      reportWritten: "Informe escrito",
      reportTitle: "Informe de AgentLoop",
      domain: "Dominio",
      expert: "Experto",
      questioningPrinciple: "Principio de preguntas",
      blindspots: "Puntos ciegos",
      clarification: "Clarificacion",
      knownFacts: "Datos conocidos",
      missingInfo: "Informacion faltante",
      readySummary: "Resumen de preparacion",
      notReadyYet: "Aun no esta listo",
      clarificationTurns: "Turnos de clarificacion",
      question: "Pregunta",
      answer: "Respuesta",
      argumentMap: "Mapa argumental",
      claim: "Tesis",
      definitions: "Definiciones",
      grounds: "Fundamentos",
      warrants: "Garantias argumentales",
      backing: "Respaldo",
      qualifiers: "Calificadores",
      likelyVulnerabilities: "Vulnerabilidades probables",
      redTeamAttacks: "Ataques de red team",
      strongestAttack: "Ataque mas fuerte",
      type: "Tipo",
      severity: "Severidad",
      argument: "Argumento",
      followUpQuestions: "Preguntas de seguimiento",
      patchSet: "Conjunto de correcciones",
      patchedPosition: "Postura corregida",
      responseStrategy: "Estrategia de respuesta",
      revisedBoundary: "Limite revisado",
      talkingPoints: "Puntos de exposicion",
      residualRisk: "Riesgo residual",
      remainingRisks: "Riesgos restantes",
      judgeTest: "Prueba de juez",
      score: "Puntuacion",
      likelyConcerns: "Preocupaciones probables",
      bestOpeningFrame: "Mejor marco inicial",
      crossExaminationDrills: "Ejercicios de contrainterrogatorio",
      finalAdvice: "Consejo final",
      none: "Ninguno",
    },
  },
  en: {
    code: "en",
    name: "English",
    labels: {
      claimPrompt: "Claim: ",
      caseId: "Case ID",
      scenario: "Scenario",
      state: "State",
      originalClaim: "Original Claim",
      expertLens: "Expert Method Lens",
      whyThisLens: "Why this lens",
      nextQuestion: "Next question",
      clarificationComplete: (caseId) => `Clarification complete. Run: agentloop advance ${caseId}`,
      noCases: "No cases yet.",
      completedStages: "Completed stages",
      noAutomaticStages: "No automatic stages needed.",
      reportWritten: "Report written",
      reportTitle: "AgentLoop Report",
      domain: "Domain",
      expert: "Expert",
      questioningPrinciple: "Questioning principle",
      blindspots: "Blindspots",
      clarification: "Clarification",
      knownFacts: "Known facts",
      missingInfo: "Missing info",
      readySummary: "Ready summary",
      notReadyYet: "Not ready yet",
      clarificationTurns: "Clarification Turns",
      question: "Q",
      answer: "A",
      argumentMap: "Argument Map",
      claim: "Claim",
      definitions: "Definitions",
      grounds: "Grounds",
      warrants: "Warrants",
      backing: "Backing",
      qualifiers: "Qualifiers",
      likelyVulnerabilities: "Likely vulnerabilities",
      redTeamAttacks: "Red Team Attacks",
      strongestAttack: "Strongest attack",
      type: "Type",
      severity: "Severity",
      argument: "Argument",
      followUpQuestions: "Follow-up questions",
      patchSet: "Patch Set",
      patchedPosition: "Patched position",
      responseStrategy: "Response strategy",
      revisedBoundary: "Revised boundary",
      talkingPoints: "Talking points",
      residualRisk: "Residual risk",
      remainingRisks: "Remaining risks",
      judgeTest: "Judge Test",
      score: "Score",
      likelyConcerns: "Likely concerns",
      bestOpeningFrame: "Best opening frame",
      crossExaminationDrills: "Cross-examination drills",
      finalAdvice: "Final advice",
      none: "None",
    },
  },
};

export function languageFor(text: string): LanguageProfile {
  return profiles[detectLanguage(text)];
}

export function detectLanguage(text: string): LanguageCode {
  if (/[\uac00-\ud7af]/.test(text)) return "ko";
  if (/[\u3040-\u30ff]/.test(text)) return "ja";
  if (/[\u4e00-\u9fff]/.test(text)) return "zh";
  if (/[¿¡ñáéíóúü]/i.test(text)) return "es";
  if (/\b(el|la|los|las|una|uno|unos|unas|que|para|porque|deberia|deberían|tesis)\b/i.test(text)) {
    return "es";
  }
  return "en";
}

export function caseLanguageText(originalClaim: string, scenario: string): string {
  return `${originalClaim}\n${scenario}`;
}

export function localizeCaseState(state: string, profile: LanguageProfile): string {
  return stateNames[profile.code]?.[state] ?? state;
}

export function localizeStageName(stage: string, profile: LanguageProfile): string {
  return stageNames[profile.code]?.[stage] ?? stage;
}

const stateNames: Record<LanguageCode, Record<string, string>> = {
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
    clarifying: "en clarificacion",
    clarified: "clarificado",
    argument_mapped: "mapa argumental creado",
    attacked: "ataque red team completado",
    patched: "corregido",
    judged: "evaluado",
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
};

const stageNames: Record<LanguageCode, Record<string, string>> = {
  zh: {
    argument_map: "论证地图",
    red_team: "红队攻击",
    patch: "修补",
    judge_test: "评委测试",
  },
  ja: {
    argument_map: "論証マップ",
    red_team: "レッドチーム攻撃",
    patch: "修正",
    judge_test: "審査員テスト",
  },
  ko: {
    argument_map: "논증 지도",
    red_team: "레드팀 공격",
    patch: "수정",
    judge_test: "심사 테스트",
  },
  es: {
    argument_map: "mapa argumental",
    red_team: "ataque red team",
    patch: "correccion",
    judge_test: "prueba de juez",
  },
  en: {
    argument_map: "argument map",
    red_team: "red team",
    patch: "patch",
    judge_test: "judge test",
  },
};
