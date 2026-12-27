// Feature: custom period in "Fechamento e períodos" (Controle de frota → Viagens realizadas). Read-only.
// Expects the account to have trips loaded on 2026-12-01 and 2026-12-04 (rogerfrib does).
import { journey, expect } from "../lib.mjs";

await journey(async ({ page, step, login, log }) => {
  const label = () => page.getByText(/Período (escolhido|atual)/).locator("xpath=following-sibling::p[1]");
  // The badge in the "Viagens do período" card header (not "Total geral", which counts all trips).
  const tripsBadge = () =>
    page
      .getByText("Viagens do período", { exact: true })
      .locator("xpath=ancestor::div[contains(@class, 'rounded')][1]")
      .getByText(/^\d+ viage(m|ns)$/)
      .first();

  await step("login", login);

  await step("historico", async () => {
    await page.getByRole("tab", { name: /Controle de frota/ }).click();
    await expect(page.getByRole("radio", { name: "Por fechamento" })).toHaveAttribute("aria-checked", "true");
    log(`fechamento: ${await label().innerText()}`);
  });

  await step("so-data-inicio", async () => {
    await page.getByRole("radio", { name: "Escolher datas" }).click();
    await page.locator("#periodo-inicio").fill("2026-12-01");
    await expect(page.getByText("Período escolhido")).toBeVisible();
    await expect(label()).toContainText("01/12/2026 – hoje");
    await expect(page.getByText(/Período selecionado:\s*01\/12\/2026 – hoje/)).toBeVisible();
    await expect(page.getByText("Datas escolhidas")).toBeVisible();
    await expect(tripsBadge()).toHaveText("2 viagens");
    log(`início só: ${await label().innerText()} · ${await tripsBadge().innerText()}`);
  });

  await step("inicio-e-fim", async () => {
    await page.locator("#periodo-fim").fill("2026-12-02");
    await expect(label()).toHaveText("01/12/2026 – 02/12/2026");
    await expect(tripsBadge()).toHaveText("1 viagem");
    log(`início e fim: ${await label().innerText()} · ${await tripsBadge().innerText()}`);
  });

  await step("fim-antes-do-inicio", async () => {
    await page.locator("#periodo-fim").fill("2026-11-20");
    await expect(page.getByText("A data de fim é anterior à data de início.")).toBeVisible();
    await expect(label()).toHaveText("01/12/2026 – 02/12/2026");
  });

  await step("ate-hoje", async () => {
    await page.locator("#periodo-fim").fill("2026-12-02");
    await page.getByRole("button", { name: "Limpar data de fim (até hoje)" }).click();
    await expect(label()).toContainText("– hoje");
    await page.getByRole("tab", { name: "Comprovantes" }).click();
    await expect(page.getByText(/01\/12\/2026 – hoje.*PDF, PNG ou JPG/)).toBeVisible();
    await page.getByRole("tab", { name: "Resumo" }).click();
  });

  await step("seletor-comprovantes", async () => {
    await page.getByRole("tab", { name: "Comprovantes" }).click();
    const select = page.getByRole("combobox", { name: "Período" });
    await expect(select).toContainText("Datas escolhidas");
    await select.click();
    await page.getByRole("option", { name: /^jan\/27/ }).click();
    await expect(page.getByText(/26\/12\/2026 – 25\/01\/2027 · PDF, PNG ou JPG/)).toBeVisible();
    await expect(page.getByText("Nenhuma viagem neste período para anexar comprovantes.")).toBeVisible();
    await expect(page.getByRole("radio", { name: "Por fechamento" })).toHaveAttribute("aria-checked", "true");
    await select.click();
    await page.getByRole("option", { name: /^dez\/26/ }).click();
    await expect(page.getByText(/26\/11\/2026 – 25\/12\/2026 · PDF, PNG ou JPG/)).toBeVisible();
    await expect(page.getByRole("button", { name: /^Anexar comprovante de / }).first()).toBeVisible();
    log(`seletor: ${await select.innerText()}`);
  });

  await step("volta-fechamento", async () => {
    await page.getByRole("tab", { name: "Resumo" }).click();
    await page.getByRole("radio", { name: "Por fechamento" }).click();
    await expect(page.getByText("Período atual", { exact: true }).first()).toBeVisible();
    await expect(page.getByText("Datas escolhidas")).toHaveCount(0);
    log(`fechamento de novo: ${await label().innerText()}`);
  });
});
