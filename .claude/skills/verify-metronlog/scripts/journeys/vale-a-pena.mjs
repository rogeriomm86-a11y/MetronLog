// Feature: vale-a-pena. Read-only: does not press "Salvar consulta" or "Incluir no controle de frota" (both write to the real Supabase).
import { journey, expect } from "../lib.mjs";

const pickCity = async (scope, page, label, query, optionName) => {
  const box = scope.getByRole("combobox", { name: label }).first();
  await box.fill(query);
  await page.getByRole("option", { name: new RegExp(optionName, "i") }).first().click();
};

await journey(async ({ page, step, login, log }) => {
  await step("login", login);

  await step("analisar-viagem", async () => {
    await page.getByRole("tab", { name: "Vale a pena?" }).click();
    const panel = page.getByRole("tabpanel").filter({ has: page.getByRole("tab", { name: "Analisar viagem" }) }).first();
    await pickCity(panel, page, "Cidade de origem", "Sorriso", "Sorriso");
    await pickCity(panel, page, "Cidade de destino", "Santos SP", "Santos");
    await page.getByLabel("Valor do frete que está recebendo").fill("18000");
    const result = page.locator("#resultado-motorista");
    await expect(result.getByText("Sobra para o caminhão").first()).toBeVisible({ timeout: 30_000 });
    log(`resultado: ${(await result.innerText()).split("\n").slice(0, 6).join(" | ")}`);
  });

  await step("historico", async () => {
    const result = page.locator("#resultado-motorista");
    await expect(result.getByRole("button", { name: "Salvar consulta" })).toBeVisible();
    await expect(result.getByRole("button", { name: "Incluir no controle de frota" })).toBeVisible();
    await page.getByRole("tab", { name: /Histórico/ }).click();
    await expect(page.getByText("Histórico de consultas")).toBeVisible();
    await expect(page.getByText("Não foi possível carregar o histórico de consultas")).toHaveCount(0);
  });
});
