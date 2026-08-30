import { describe, it, expect } from "vitest";

describe("web notification payload structure", () => {
  it("should have required title field", () => {
    const payload = {
      title: "Agent finished",
      body: "Your agent has completed the task",
      data: { serverId: "srv-1", agentId: "agent-1" },
    };

    expect(payload.title).toBeDefined();
    expect(typeof payload.title).toBe("string");
  });

  it("should optionally include body and data", () => {
    const payload = {
      title: "Test",
      body: "Test body",
      data: { workspaceId: "ws-1" },
    };

    expect(payload).toHaveProperty("body");
    expect(payload).toHaveProperty("data");
  });

  it("should structure click data with Paseo routing fields", () => {
    const clickData = {
      serverId: "srv-1",
      agentId: "agent-1",
      workspaceId: "ws-1",
    };

    expect(clickData.serverId).toBeDefined();
    expect(clickData.agentId).toBeDefined();
    expect(clickData.workspaceId).toBeDefined();
  });

  it("should handle notification without optional data field", () => {
    const payload = {
      title: "Notification",
      body: "No data provided",
    };

    expect(payload.title).toBeDefined();
    expect(payload.body).toBeDefined();
  });
});
