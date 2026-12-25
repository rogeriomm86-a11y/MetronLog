// Shared Playwright harness for verify-metronlog journeys. Runs inside the
// Playwright container started by scripts/verify; never import it from the app.
import { createRequire } from "node:module";
import { lookup } from "node:dns/promises";
import { appendFileSync, writeFileSync } from "node:fs";

const require = createRequire("/deps/package.json");
const { chromium, expect } = require("playwright/test");

export { expect };

const ARTIFACTS = process.env.ARTIFACTS ?? "/artifacts";
const JOURNEY = process.env.JOURNEY ?? "unknown";

// Vite answers 403 to the Host "web" (allowedHosts), but accepts an IP literal.
export const baseUrl = async () => `http://${(await lookup("web")).address}:8080`;

const log = (line) => {
  const stamped = `[${new Date().toISOString()}] ${line}`;
  console.log(stamped);
  appendFileSync(`${ARTIFACTS}/steps.log`, stamped + "\n");
};

/**
 * Runs one journey: opens Chromium, hands `{ page, step, login, logout }` to `body`,
 * always logs out if it logged in (frees the device slot), writes result.json.
 */
export const journey = async (body) => {
  const browser = await chromium.launch();
  const context = await browser.newContext({
    viewport: { width: 1366, height: 900 },
    locale: "pt-BR",
    timezoneId: "America/Sao_Paulo",
  });
  const page = await context.newPage();
  page.setDefaultTimeout(20_000);
  page.on("console", (msg) => {
    if (msg.type() === "error") appendFileSync(`${ARTIFACTS}/console-errors.log`, msg.text() + "\n");
  });

  let index = 0;
  const steps = [];
  let loggedIn = false;

  /** Runs `fn`, then captures a screenshot and an ARIA snapshot of the result. */
  const step = async (name, fn) => {
    index += 1;
    const tag = `${String(index).padStart(2, "0")}-${name}`;
    log(`step ${tag}: start`);
    try {
      await fn?.();
    } finally {
      await page.screenshot({ path: `${ARTIFACTS}/${tag}.png`, fullPage: true }).catch(() => {});
      const aria = await page.locator("body").ariaSnapshot().catch((e) => `aria failed: ${e}`);
      writeFileSync(`${ARTIFACTS}/${tag}.aria.yml`, aria);
    }
    steps.push(tag);
    log(`step ${tag}: ok`);
  };

  const login = async () => {
    const user = process.env.VERIFY_LOGIN;
    const password = process.env.VERIFY_PASSWORD;
    if (!user || !password) {
      throw new Error(
        "precondition unmet: VERIFY_LOGIN/VERIFY_PASSWORD not set (create .env.verify, see SKILL.md Launch)",
      );
    }
    await page.goto(await baseUrl());
    await page.locator("#login").fill(user);
    await page.locator("#password").fill(password);
    await page.getByRole("button", { name: "Entrar", exact: true }).click();
    const outcome = await Promise.race([
      page.getByRole("tab", { name: /Cotação/ }).waitFor().then(() => "app"),
      page.getByText("Acesso sem perfil").waitFor().then(() => "no-profile"),
      page.locator("#new-password").waitFor().then(() => "must-change-password"),
      page.locator("p.text-destructive, .bg-destructive-soft").first().waitFor().then(() => "error"),
    ]);
    if (outcome !== "app") {
      const detail =
        outcome === "error" ? await page.locator(".bg-destructive-soft").first().innerText() : outcome;
      throw new Error(`login did not reach the app: ${detail}`);
    }
    loggedIn = true;
    log(`logged in as ${user}`);
  };

  const logout = async () => {
    if (!loggedIn) return;
    await page.getByRole("button", { name: new RegExp(process.env.VERIFY_LOGIN, "i") }).first().click();
    await page.getByRole("menuitem", { name: "Sair" }).click();
    await page.locator("#login").waitFor();
    loggedIn = false;
    log("logged out (device slot released)");
  };

  let ok = false;
  let error = null;
  try {
    await body({ page, step, login, logout, baseUrl: await baseUrl(), log });
    ok = true;
  } catch (e) {
    error = String(e?.stack ?? e);
    log(`FAILED: ${e?.message ?? e}`);
    await page.screenshot({ path: `${ARTIFACTS}/zz-failure.png`, fullPage: true }).catch(() => {});
  } finally {
    await logout().catch((e) => log(`logout failed: ${e.message} (device slot may stay taken ~3 min)`));
    writeFileSync(
      `${ARTIFACTS}/result.json`,
      JSON.stringify({ journey: JOURNEY, runId: process.env.RUN_ID, ok, steps, error }, null, 2),
    );
    await browser.close();
  }
  process.exit(ok ? 0 : 1);
};
