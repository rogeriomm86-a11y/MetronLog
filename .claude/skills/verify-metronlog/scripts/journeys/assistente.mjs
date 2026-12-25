// Feature: assistente. Spends a few AI tokens per run (real provider).
import { journey, expect } from "../lib.mjs";

await journey(async ({ page, step, login, log }) => {
  await step("login", login);

  await step("abrir", async () => {
    await page.getByRole("button", { name: "Abrir assistente de ajuda" }).click();
    await expect(page.getByLabel("Assistente do MetronLog")).toBeVisible();
  });

  await step("perguntar", async () => {
    await page.getByPlaceholder("Escreva sua dúvida…").fill("Como faço uma cotação de frete?");
    await page.getByRole("button", { name: "Enviar pergunta" }).click();
    await expect(page.getByLabel("Digitando")).toHaveCount(0, { timeout: 90_000 });
    const panel = page.getByLabel("Assistente do MetronLog");
    const answer = panel.locator("div.mr-auto").last();
    await expect(answer).not.toBeEmpty();
    const text = await answer.innerText();
    log(`resposta (${text.length} chars): ${text.slice(0, 160).replace(/\s+/g, " ")}`);
    expect(text.length).toBeGreaterThan(40);
  });

  await step("fechar", async () => {
    await page.getByRole("button", { name: "Fechar assistente" }).first().click();
  });
});
