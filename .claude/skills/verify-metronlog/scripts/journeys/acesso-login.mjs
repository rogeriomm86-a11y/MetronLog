// Feature: acesso-login. Works without credentials; with .env.verify it also logs in and out.
import { journey, expect } from "../lib.mjs";

await journey(async ({ page, step, login, logout, baseUrl, log }) => {
  await step("tela-login", async () => {
    await page.goto(baseUrl);
    await expect(page.getByText("Entrar", { exact: true }).first()).toBeVisible();
    await expect(page.locator("#login")).toBeVisible();
    await expect(page.locator("#password")).toBeVisible();
  });

  await step("login-invalido", async () => {
    await page.locator("#login").fill("verify-inexistente");
    await page.locator("#password").fill("senha-errada-123");
    await page.getByRole("button", { name: "Entrar", exact: true }).click();
    const error = page.locator(".bg-destructive-soft").first();
    await expect(error).toBeVisible();
    log(`error shown: ${await error.innerText()}`);
    await expect(page.getByRole("tab", { name: /Cotação/ })).toHaveCount(0);
  });

  await step("esqueceu-senha", async () => {
    await page.getByRole("button", { name: "Esqueceu a senha?" }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await expect(page.locator("#forgot-login")).toHaveValue("verify-inexistente");
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
  });

  if (!process.env.VERIFY_LOGIN) {
    log("SKIPPED login-valido/logout: no .env.verify (not verified, report as skipped)");
    return;
  }

  await step("login-valido", login);
  await step("logout", async () => {
    await logout();
    await expect(page.locator("#login")).toBeVisible();
  });
});
