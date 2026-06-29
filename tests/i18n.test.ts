import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { detectLanguage } from "../src/i18n/language.js";
import { lensMessages } from "../src/loop/prompts.js";
import { renderReport } from "../src/report.js";
import { SqliteArtifactStore } from "../src/storage/sqliteStore.js";

describe("multilingual behavior", () => {
  it("detects common input languages", () => {
    expect(detectLanguage("这个观点需要被反驳")).toBe("zh");
    expect(detectLanguage("この主張を検証したい")).toBe("ja");
    expect(detectLanguage("이 주장을 반박해줘")).toBe("ko");
    expect(detectLanguage("¿Por qué esta tesis debería ganar?")).toBe("es");
    expect(detectLanguage("This claim needs stress testing")).toBe("en");
  });

  it("injects the target language into model prompts", () => {
    const messages = lensMessages({
      id: "case-1",
      scenario: "debate",
      originalClaim: "この主張を強くしたい",
      currentState: "intake",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });

    expect(messages.map((message) => message.content).join("\n")).toContain(
      "Target output language: Japanese.",
    );
  });

  it("renders report shell labels in the case language", () => {
    const store = createStore();
    const record = store.createCase({
      scenario: "辩论",
      originalClaim: "人工智能作业应该取代大部分传统作业。",
    });
    store.saveArtifact(record.id, "expert_lens", {
      domain: "论证分析",
      expertName: "Stephen Toulmin",
      expertField: "论证理论",
      whyThisLens: "适合拆解主张。",
      bestFor: ["论证结构"],
      blindspots: ["现场表达"],
      questioningPrinciple: "先问胜负标准。",
      firstQuestion: "评判标准是什么？",
    });

    const report = renderReport(record.id, store);
    expect(report).toContain("# AgentLoop 报告");
    expect(report).toContain("- 状态: 输入中");
    expect(report).toContain("- 原始主张: 人工智能作业应该取代大部分传统作业。");
    expect(report).toContain("## 专家方法论视角");
  });
});

function createStore(): SqliteArtifactStore {
  const dir = mkdtempSync(join(tmpdir(), "agentloop-i18n-"));
  const store = new SqliteArtifactStore(join(dir, "test.sqlite"));
  store.initialize();
  return store;
}
