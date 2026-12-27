// Feature: controle de frota + histórico de consultas. Writes to the real Supabase and always cleans up:
// creates one test driver (with photo), one manual trip, one saved query and one trip from that query,
// then deletes all of them. Existing trips and drivers are never touched.
import { journey, expect } from "../lib.mjs";

const DRIVER = "Verify Motorista Teste";
const PLATE = "VER1F23";
const ORIGIN = "Verify Origem";
const DESTINATION = "Verify Destino";
const VALID_CPF = "52998224725"; // CPF de teste público, dígitos válidos
const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
  "base64",
);

const pickCity = async (scope, page, label, query, optionName) => {
  const box = scope.getByRole("combobox", { name: label }).first();
  await box.fill(query);
  await page.getByRole("option", { name: new RegExp(optionName, "i") }).first().click();
};

await journey(async ({ page, step, login, log }) => {
  const created = { driver: false, manualTrip: false, queryTrip: false, query: false };

  const goFleet = async (sub) => {
    await page.getByRole("tab", { name: /Controle de frota/ }).click();
    await page.getByRole("tab", { name: new RegExp(sub) }).click();
  };

  // Removes every trip with the test plate (only this journey uses it), in any period.
  const removeTestTrips = async () => {
    await goFleet("Viagens realizadas");
    await page.getByRole("tab", { name: "Resumo" }).click();
    await page.getByRole("radio", { name: "Escolher datas" }).click();
    await page.locator("#periodo-inicio").fill("2000-01-01");
    await page.locator("#periodo-fim").fill("2099-12-31");
    const plate = page.getByRole("button", { name: PLATE, exact: true });
    if ((await plate.count()) === 0) {
      await page.getByRole("radio", { name: "Por fechamento" }).click();
      return 0;
    }
    await plate.click();
    const buttons = page.getByRole("button", { name: /^Remover viagem / });
    let removed = 0;
    while ((await buttons.count()) > 0) {
      const before = await buttons.count();
      await buttons.first().click();
      await page.getByRole("alertdialog").getByRole("button", { name: "Remover" }).click();
      await expect(buttons).toHaveCount(before - 1, { timeout: 15_000 });
      removed += 1;
    }
    await page.getByRole("radio", { name: "Por fechamento" }).click();
    log(`removidas ${removed} viagem(ns) de teste (${PLATE})`);
    return removed;
  };

  await step("login", login);

  try {
    await step("aba-frota", async () => {
      await goFleet("Motoristas");
      await expect(page.getByText("Não foi possível carregar os motoristas")).toHaveCount(0);
      await expect(page.getByRole("button", { name: "Cadastrar motorista" }).first()).toBeVisible();
    });

    await step("cpf-invalido", async () => {
      await page.getByRole("button", { name: "Cadastrar motorista" }).first().click();
      await page.locator("#driver-name").fill(DRIVER);
      await page.locator("#driver-cpf").fill("11111111112");
      await page.getByRole("button", { name: "Salvar motorista" }).click();
      await expect(page.getByText("CPF inválido. Confira os números.")).toBeVisible();
    });

    await step("cadastrar-motorista", async () => {
      await page.locator("#driver-cpf").fill(VALID_CPF);
      await page.locator("#driver-rg").fill("12.345.678-9");
      await page.locator("#driver-cnh").fill("12345678901");
      await page.locator("#driver-cnh-expires").fill("2027-01-10");
      await page.locator("#driver-phone").fill("19999990000");
      await page.locator("#driver-email").fill("verify@example.com");
      await page.locator("#driver-city").fill("Campinas");
      await page.locator("#driver-zip").fill("13000000");
      const chooser = page.waitForEvent("filechooser");
      await page.getByRole("button", { name: "Adicionar foto" }).click();
      await (await chooser).setFiles({ name: "foto.png", mimeType: "image/png", buffer: PNG });
      await page.getByRole("button", { name: "Salvar motorista" }).click();
      await expect(page.getByText("Motorista cadastrado")).toBeVisible({ timeout: 20_000 });
      created.driver = true;
      const card = page.locator("li").filter({ hasText: DRIVER });
      await expect(card).toContainText("CPF ***.982.247-**");
      await expect(card).toContainText("(19) 99999-0000");
      await expect(card).toContainText(/CNH vence em \d+ dias/);
      await expect(card.getByRole("img", { name: `Foto de ${DRIVER}` })).toBeVisible({ timeout: 15_000 });
      log(`motorista: ${(await card.innerText()).replace(/\n/g, " | ")}`);
    });

    await step("incluir-viagem-manual", async () => {
      await goFleet("Viagens realizadas");
      await page.getByRole("button", { name: "Incluir viagem" }).first().click();
      const dialog = page.getByRole("dialog");
      await expect(dialog.getByText("Incluir viagem realizada")).toBeVisible();
      await dialog.locator("#edit-load-date").fill("2026-12-20");
      await dialog.locator("#edit-plate").fill(PLATE);
      await dialog.locator("#edit-driver").click();
      await page.getByRole("option", { name: DRIVER }).click();
      await dialog.locator("#edit-origin").fill(ORIGIN);
      await dialog.locator("#edit-destination").fill(DESTINATION);
      await dialog.getByLabel("Frete recebido").fill("5000");
      await dialog.getByLabel("Diesel").fill("1200");
      await dialog.getByRole("button", { name: "Incluir viagem" }).click();
      await expect(page.getByText("Viagem incluída no controle")).toBeVisible({ timeout: 20_000 });
      created.manualTrip = true;
    });

    await step("filtrar-motorista", async () => {
      await page.getByRole("button", { name: DRIVER, exact: true }).click();
      const list = page.getByText("Viagens do período", { exact: true }).locator("xpath=ancestor::div[contains(@class, 'rounded')][1]");
      await expect(list.getByText(`${ORIGIN} → ${DESTINATION}`)).toBeVisible();
      await expect(list.getByText(`Motorista: ${DRIVER}`)).toBeVisible();
      await expect(list.getByText(/^1 viagem$/)).toBeVisible();
      await expect(page.getByText(new RegExp(`Período selecionado:.*${DRIVER}`))).toBeVisible();
      log("filtro por motorista: 1 viagem");
    });

    // Only reads the preview: never presses "Enviar" or "Abrir no WhatsApp".
    await step("whatsapp-motorista", async () => {
      await page.getByRole("button", { name: "WhatsApp" }).first().click();
      const dialog = page.getByRole("dialog");
      const preview = dialog.locator("pre");
      await expect(dialog.getByRole("combobox", { name: "Motorista" })).toContainText(DRIVER);
      await expect(preview).toContainText(`Motorista: ${DRIVER}`);
      await expect(preview).toContainText("Viagens: 1");
      await dialog.getByRole("combobox", { name: "Motorista" }).click();
      await page.getByRole("option", { name: "Todos os motoristas" }).click();
      await expect(preview).toContainText("Motorista: Todos");
      await expect(preview).not.toContainText("Viagens: 1\n");
      await dialog.getByRole("button", { name: "Com as viagens" }).click();
      await expect(preview).toContainText(`· ${DRIVER}`);
      log(`prévia (todos): ${(await preview.innerText()).split("\n").slice(0, 6).join(" | ")}`);
      await page.keyboard.press("Escape");
    });

    // The app writes the report into a hidden iframe and calls print(); read that iframe's HTML.
    const printReport = async () => {
      await page.getByRole("dialog").getByRole("button", { name: "Gerar PDF" }).click();
      let text = "";
      await expect(async () => {
        const frame = page.frames().find((item) => item !== page.mainFrame());
        text = frame ? await frame.locator("body").innerText() : "";
        expect(text).toContain("Controle de frota");
      }).toPass({ timeout: 5_000 });
      return text;
    };
    // Header = everything before the first section title; trip rows also show "Motorista: …".
    const header = (text) => text.split(/resumo do relat/i)[0];

    await step("pdf-motorista", async () => {
      await page.getByRole("button", { name: "Gerar PDF" }).first().click();
      const dialog = page.getByRole("dialog");
      await expect(dialog.getByText("Gerar PDF do controle")).toBeVisible();
      await expect(dialog.getByText(/Salvar como PDF/)).toBeVisible();
      await expect(dialog.getByRole("combobox", { name: "Motorista" })).toContainText(DRIVER);
      const onlyDriver = await printReport();
      expect(header(onlyDriver)).toContain(`Motorista: ${DRIVER}`);
      expect(onlyDriver).toContain(`${ORIGIN} → ${DESTINATION}`);
      expect(onlyDriver).not.toContain("Paulínia");
      expect(onlyDriver).toContain("Total geral (todas as viagens): 1 viagem(ns)");
      await page.waitForTimeout(2_500); // the iframe is removed 2 s after printing

      await page.getByRole("button", { name: "Gerar PDF" }).first().click();
      await page.getByRole("dialog").getByRole("combobox", { name: "Motorista" }).click();
      await page.getByRole("option", { name: "Todos os motoristas" }).click();
      const everyone = await printReport();
      expect(header(everyone)).not.toContain("Motorista:");
      expect(everyone).toContain(`Motorista: ${DRIVER}`); // still on the test trip's row
      expect(everyone).not.toContain("Total geral (todas as viagens): 1 viagem(ns)");
      log(`pdf: motorista filtrado ok; todos tem ${everyone.includes("Paulínia") ? "as outras viagens" : "só a de teste"}`);
      await page.waitForTimeout(2_500);
      await page.getByRole("button", { name: "Todos" }).last().click();
    });

    await step("remover-viagem-manual", async () => {
      expect(await removeTestTrips()).toBeGreaterThanOrEqual(1);
      created.manualTrip = false;
    });

    await step("salvar-consulta", async () => {
      await page.getByRole("tab", { name: "Vale a pena?" }).click();
      await page.getByRole("tab", { name: "Analisar viagem" }).click();
      const panel = page.getByRole("tabpanel").filter({ has: page.getByRole("tab", { name: "Analisar viagem" }) }).first();
      await pickCity(panel, page, "Cidade de origem", "Sorriso", "Sorriso");
      await pickCity(panel, page, "Cidade de destino", "Santos SP", "Santos");
      await page.getByLabel("Valor do frete que está recebendo").fill("18000");
      const result = page.locator("#resultado-motorista");
      await expect(result.getByText("Sobra para o caminhão").first()).toBeVisible({ timeout: 30_000 });
      await result.getByRole("button", { name: "Salvar consulta" }).click();
      await expect(page.getByText("Consulta salva no histórico")).toBeVisible({ timeout: 20_000 });
      created.query = true;
      await page.getByRole("tab", { name: /Histórico/ }).click();
      await expect(page.getByText(/Sorriso.*→.*Santos/).first()).toBeVisible();
    });

    await step("consulta-para-frota", async () => {
      await page.getByRole("button", { name: /^Incluir Sorriso.* no controle de frota$/ }).first().click();
      const dialog = page.getByRole("dialog");
      await expect(dialog.getByText("Incluir no controle de frota")).toBeVisible();
      await dialog.locator("#trip-plate").fill(PLATE);
      await dialog.locator("#trip-driver").click();
      await page.getByRole("option", { name: DRIVER }).click();
      await dialog.locator("#load-date").fill("2026-12-21");
      await dialog.getByRole("button", { name: "Incluir viagem" }).click();
      await expect(page.getByText("Viagem incluída no Controle de frota")).toBeVisible({ timeout: 20_000 });
      created.queryTrip = true;
      await goFleet("Viagens realizadas");
      await page.getByRole("button", { name: DRIVER, exact: true }).click();
      await expect(page.getByText(/Sorriso.*→.*Santos/).first()).toBeVisible();
      await page.getByRole("button", { name: "Todos" }).last().click();
    });

    await step("limpeza", async () => {
      expect(await removeTestTrips()).toBe(1);
      created.queryTrip = false;
    });
  } finally {
    const attempt = async (what, fn) => fn().catch((e) => log(`cleanup FAILED (${what}), remova à mão: ${e.message}`));
    if (created.manualTrip || created.queryTrip) {
      await attempt("viagens de teste", async () => {
        await removeTestTrips();
        created.manualTrip = false;
        created.queryTrip = false;
      });
    }
    if (created.query) {
      await attempt("consulta", async () => {
        await page.getByRole("tab", { name: "Vale a pena?" }).click();
        await page.getByRole("tab", { name: /Histórico/ }).click();
        await page.getByRole("button", { name: /^Remover consulta Sorriso/ }).first().click();
        await page.getByRole("alertdialog").getByRole("button", { name: "Remover" }).click();
        await expect(page.getByText("Consulta removida do histórico")).toBeVisible();
        created.query = false;
      });
    }
    if (created.driver) {
      await attempt("motorista", async () => {
        await goFleet("Motoristas");
        await page.getByRole("button", { name: `Remover ${DRIVER}` }).click();
        await page.getByRole("alertdialog").getByRole("button", { name: "Remover" }).click();
        await expect(page.getByText("Motorista removido")).toBeVisible();
        await expect(page.locator("li").filter({ hasText: DRIVER })).toHaveCount(0);
        created.driver = false;
      });
    }
    log(`cleanup: ${JSON.stringify(created)} (all false = nothing left behind)`);
  }
});
