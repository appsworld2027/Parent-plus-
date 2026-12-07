import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";

const read = (path: string) => readFileSync(new URL(path, import.meta.url), "utf8");
const aiAgents = read("../.github/workflows/ai-agents.yml");
const connectivity = read("../.github/workflows/ai-org-connectivity.yml");
const contractLock = read("../.github/workflows/contract-lock.yml");
const protectedPaths = read("../.github/workflows/protected-paths.yml");
const handbookRef = JSON.parse(read("../.ai-org/manifest.json")).handbook.ref;

describe("Parent Plus AI Org integration", () => {
  it("starts the canonical worker for registered issue events in a public repository", () => {
    expect(aiAgents).toContain("startsWith(github.event.label.name, 'ai:')");
    expect(aiAgents).not.toContain("vars.UNATTENDED_AGENTS");
    expect(aiAgents).not.toContain("github.event.repository.private == true");
    expect(aiAgents).toContain("AI_ORG_HANDBOOK_SSH_KEY");
    expect(aiAgents).toContain("GROQ_API_KEY");
    expect(aiAgents).toContain("AI_ORG_PROVIDER_CREDENTIALS");
    expect(aiAgents).not.toContain("NVIDIA_NIM_API_KEY");
    expect(aiAgents).not.toContain("ANTHROPIC_API_KEY");
    expect(aiAgents).not.toContain("OPENAI_API_KEY");
  });

  it("pins every reusable AI Org workflow to the same verified immutable revision", () => {
    expect(handbookRef).toMatch(/^[a-f0-9]{40}$/);
    for (const workflow of [aiAgents, connectivity, contractLock, protectedPaths]) {
      const pins = [...workflow.matchAll(/parent-plus-ai-org\/.github\/workflows\/[\w-]+\.yml@([^\s]+)/g)].map(m => m[1]);
      expect(pins.length).toBeGreaterThan(0);
      expect(pins.every(pin => pin === handbookRef)).toBe(true);
      const checkoutPins = [...workflow.matchAll(/handbook_ref:\s*([^\s]+)/g)].map(m => m[1]);
      expect(checkoutPins.every(pin => pin === handbookRef)).toBe(true);
    }
  });

  it("passes the read-only handbook key only to workflows that load the private handbook", () => {
    expect(aiAgents).toContain("AI_ORG_HANDBOOK_SSH_KEY: ${{ secrets.AI_ORG_HANDBOOK_SSH_KEY }}");
    expect(connectivity).toContain("AI_ORG_HANDBOOK_SSH_KEY: ${{ secrets.AI_ORG_HANDBOOK_SSH_KEY }}");
    expect(contractLock).toContain("AI_ORG_HANDBOOK_SSH_KEY: ${{ secrets.AI_ORG_HANDBOOK_SSH_KEY }}");
  });

  it("grants the reusable contract check its required read-only pull request permission", () => {
    expect(contractLock).toMatch(/permissions:\s*\n\s+contents:\s*read\s*\n\s+pull-requests:\s*read/);
  });
});
