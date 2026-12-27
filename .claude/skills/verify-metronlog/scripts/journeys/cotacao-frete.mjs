// Feature: cotacao-frete. Read-only: never presses "Enviar para ..." (would send a real WhatsApp).
import { journey, expect } from "../lib.mjs";

const pickCity = async (page, label, query, optionName) => {
  const box = page.getByRole("combobox", { name: label }).first();
  await box.fill(query);
  await page.getByRole("option", { name: new RegExp(optionName, "i") }).first().click();
  await expect(box).toHaveValue(new RegExp(optionName, "i"));
};

await journey(async ({ page, step, login, log }) => {
  await step("login", login);

  await step("rota", async () => {
    await page.getByRole("tab", { name: /Cotação/ }).click();
    await page.locator("#cliente").fill("Cliente Verificação");
    await pickCity(page, "Cidade de origem", "Sorriso", "Sorriso");
    await pickCity(page, "Cidade de destino", "Santos SP", "Santos");
    await expect(page.getByText(/Automática|Estimada/).first()).toBeVisible({ timeout: 30_000 });
  });

  await step("resultado", async () => {
    const result = page.locator("#resultado");
    await expect(result.getByText("Frete final ao cliente").first()).toBeVisible();
    await expect(result.getByText(/Sorriso.*→.*Santos/).first()).toBeVisible();
    await expect(result.getByText("Cliente Verificação").first()).toBeVisible();
    const money = await result.locator("text=/R\\$\\s?[\\d.]+,\\d{2}/").first().innerText();
    log(`frete final: ${money}`);
    expect(money).not.toMatch(/R\$\s?0,00/);
  });
});
