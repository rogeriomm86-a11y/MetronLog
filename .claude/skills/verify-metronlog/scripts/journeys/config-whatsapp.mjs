// Feature: config-whatsapp. Read-only: never disconnects, pairs, or sends the test message.
import { journey, expect } from "../lib.mjs";

await journey(async ({ page, step, login, log }) => {
  await step("login", login);
  await step("status", async () => {
    const tab = page.getByRole("tab", { name: "Config" });
    if ((await tab.count()) === 0) throw new Error("precondition unmet: VERIFY_LOGIN is not an admin (no Config tab)");
    await tab.click();
    const badge = page.getByText(/^(Conectado|Desligado|Não configurado|Iniciando…|Aguardando leitura do QR|Confirmação no celular|Falhou)$/).first();
    await expect(badge).toBeVisible();
    log(`whatsapp status badge: ${await badge.innerText()}`);
    await expect(page.locator("#test-phone")).toBeVisible();
  });
});
