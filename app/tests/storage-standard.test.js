"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

exports.register = function (h) {
  h.describe("Standard Storage UI", function () {
    h.it("uses normal take selection without proprietary pairing", function () {
      const read = file => fs.readFileSync(path.join(__dirname, "../www", file), "utf8");
      const html = read("index.html");
      for (const id of ["tkStorages", "tkStorageAll", "tkStorageNone", "tkStorageWarning", "sessionTakesSection"]) {
        assert.ok(html.includes('id="' + id + '"'));
      }
      assert.doesNotMatch(html + read("js/main.js") + read("js/ui/session.js"),
        /storagePair|storage-pairing|storage-auth-client|Storage externe \(laboratoire\)/i);
    });
  });
};
