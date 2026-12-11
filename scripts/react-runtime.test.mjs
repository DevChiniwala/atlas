import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";

test("the installed React renderer executes with the web React runtime", () => {
  const webRequire = createRequire(new URL("../web/package.json", import.meta.url));
  const React = webRequire("react");
  const { renderToStaticMarkup } = webRequire("react-dom/server");
  assert.equal(
    renderToStaticMarkup(React.createElement("span", null, "atlas-render-probe")),
    "<span>atlas-render-probe</span>",
  );
});
