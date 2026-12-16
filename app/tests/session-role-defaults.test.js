"use strict";
const assert = require("node:assert/strict");

exports.register = function (h) {
  async function modal(enabledSkills, sessionRoles) {
    const env = h.createEnv({fakeClock: true});
    const nodes = {};
    const device = {deviceId: "peer", enabledSkills, sessionRoles};
    const session = {sessionId: "test", state: "open", members: sessionRoles ? [device] : []};
    const el = id => nodes[id] || (nodes[id] = {
      classList: {add() {}, remove() {}, toggle() {}},
      addEventListener(type, cb) { this[type] = cb; }
    });
    const checked = () => Array.from(el("mmRoles").innerHTML.matchAll(/data-role="([^"]+)" checked/g), m => m[1]);
    Object.assign(env.document, {
      body: el("body"), getElementById: el, querySelector: () => null,
      querySelectorAll: selector => selector.endsWith(":checked")
        ? checked().map(role => ({getAttribute: () => role})) : []
    });
    env.MultiCamDiscovery = {peers: () => [device]};
    env.MultiCamSessionStore = {get: async () => session};
    env.MultiCamSessionWs = {onChanged() {}, ensureServer: async () => {},
      advertiseOpenSessions: async () => {}, reSyncSession() {}};
    h.loadAll(env, ["state/session-model.js", "ui/session.js"]);
    env.MultiCamSessionScreen.show({}, {sid: session.sessionId});
    await h.flush();
    const button = sessionRoles ? ".member-edit" : ".member-add";
    el("body").click({target: {closest: s => s === button ? {getAttribute: () => "peer"} : null}});
    assert.equal(el("mmSave").disabled, checked().length === 0);
    assert.doesNotMatch(el("mmRoles").innerHTML, /data-role="controller"/);
    return checked();
  }
  h.describe("Session member role defaults", function () {
    h.it("selects only Capture when multiple roles are offered", async () => {
      assert.deepEqual(await modal(["storage", "controller", "capture"]), ["capture"]);
    });
    h.it("selects the only assignable role, including Storage-only devices", async () => {
      for (const role of ["capture", "storage"]) assert.deepEqual(await modal([role]), [role]);
      assert.deepEqual(await modal(["controller", "storage"]), ["storage"]);
      assert.deepEqual(await modal(["controller"]), []);
    });
    h.it("keeps existing roles when editing", async () => {
      for (const roles of [["storage"], ["capture", "storage"]]) {
        assert.deepEqual(await modal(["capture", "storage"], roles), roles);
      }
    });
  });
};
