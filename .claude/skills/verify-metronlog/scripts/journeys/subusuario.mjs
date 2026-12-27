// Feature: subusuário (motorista convidado). Writes to the real Supabase and always cleans up:
// the master (VERIFY_LOGIN) registers a test driver, generates the invite, the driver creates a test
// account through the link, sends a trip, the master rejects it, the driver resends, the master approves,
// then blocks the access. At the end: deletes the sub account, the test trips (by plate) and the driver.
import { journey, expect } from "../lib.mjs";

const DRIVER = "Verify Subusuario Teste";
const PLATE = "VER2S34";
const ORIGIN = "Verify Sub Origem";
const DESTINATION = "Verify Sub Destino";
const REASON = "Diesel acima da nota";

const random = (alphabet, size) =>
  Array.from(crypto.getRandomValues(new Uint8Array(size)), (byte) => alphabet[byte % alphabet.length]).join("");
const SUB_LOGIN = `vsub${random("0123456789", 4)}`;
const SUB_PASSWORD = `${random("abcdefghjkmnpqrstuvwxyz", 5)}${random("23456789", 3)}`;

await journey(async ({ page, step, login, logout, baseUrl, log }) => {

  const goFleet = async (sub) => {
    await page.getByRole("tab", { name: /Controle de frota|Frota/ }).first().click();
    if (sub) await page.getByRole("tab", { name: new RegExp(sub) }).first().click();
  };

  const subLogin = async () => {
    await page.goto(baseUrl);
    await page.locator("#login").fill(SUB_LOGIN);
    await page.locator("#password").fill(SUB_PASSWORD);
    await page.getByRole("button", { name: "Entrar", exact: true }).click();
  };

  const subLogout = async () => {
    await page.getByRole("button", { name: new RegExp(SUB_LOGIN, "i") }).first().click();
    await page.getByRole("menuitem", { name: "Sair" }).click();
    await page.locator("#login").waitFor();
    log("subusuário saiu");
  };

  const accessDialog = async () => {
    await goFleet("Motoristas");
    await page.getByRole("button", { name: `Acesso de ${DRIVER}` }).click();
    return page.getByRole("dialog");
  };

  // Removes everything this journey creates, including leftovers from earlier runs:
  // the access of any driver named DRIVER, trips with PLATE and the drivers themselves.
  // Deletes, as the master, any leftover test subuser (login vsub*) even without a driver card.
  const removeOrphanSubusers = async () => {
    const removed = await page.evaluate(async () => {
      const source = await fetch("/src/integrations/supabase/client.ts").then((r) => r.text());
      const url = source.match(/https:\/\/[^"']+\.supabase[^"']*/)?.[0]?.replace(/\/$/, "");
      const key = source.match(/["'](eyJ[^"']+)["']/)?.[1];
      const stored = Object.keys(localStorage).find((name) => name.endsWith("-auth-token"));
      const token = stored ? JSON.parse(localStorage.getItem(stored)).access_token : null;
      if (!url || !key || !token) return "sem sessão";
      const me = JSON.parse(atob(token.split(".")[1])).sub;
      const headers = { apikey: key, Authorization: `Bearer ${token}`, "Content-Type": "application/json" };
      const rows = await fetch(`${url}/rest/v1/metronlog_profiles?select=user_id,login&master_id=eq.${me}&login=like.vsub*`, {
        headers,
      }).then((r) => r.json());
      for (const row of rows) {
        await fetch(`${url}/functions/v1/metronlog-users`, {
          method: "POST",
          headers,
          body: JSON.stringify({ action: "delete-subuser", userId: row.user_id }),
        });
      }
      return rows.length;
    });
    log(`subusuários de teste órfãos excluídos: ${removed}`);
  };

  const cleanup = async () => {
    await removeOrphanSubusers();
    await goFleet("Motoristas");
    await expect(page.locator(".skeleton-bar")).toHaveCount(0, { timeout: 20_000 });
    const access = page.getByRole("button", { name: `Acesso de ${DRIVER}` });
    for (let index = 0; index < (await access.count()); index += 1) {
      await access.nth(index).click();
      const dialog = page.getByRole("dialog");
      await dialog.locator("#invite-link, #perm-ativo, button").first().waitFor();
      const remove = dialog.getByRole("button", { name: "Excluir acesso" });
      if ((await remove.count()) > 0) {
        await remove.click();
        await page.getByRole("alertdialog").getByRole("button", { name: "Excluir acesso" }).click();
        await expect(page.getByText("Acesso excluído").first()).toBeVisible({ timeout: 20_000 });
        log("acesso de teste excluído");
      } else {
        await page.keyboard.press("Escape");
      }
    }

    await goFleet("Viagens realizadas");
    await expect(page.locator(".skeleton-bar")).toHaveCount(0, { timeout: 20_000 });
    const summary = page.getByRole("tab", { name: "Resumo" });
    if ((await summary.count()) > 0) {
      await summary.click();
      await page.getByRole("radio", { name: "Escolher datas" }).click();
      await page.locator("#periodo-inicio").fill("2000-01-01");
      await page.locator("#periodo-fim").fill("2099-12-31");
      const plate = page.getByRole("button", { name: PLATE, exact: true });
      if ((await plate.count()) > 0) {
        await plate.click();
        const buttons = page.getByRole("button", { name: /^Remover viagem / });
        while ((await buttons.count()) > 0) {
          const before = await buttons.count();
          await buttons.first().click();
          await page.getByRole("alertdialog").getByRole("button", { name: "Remover" }).click();
          await expect(buttons).toHaveCount(before - 1, { timeout: 15_000 });
        }
        log("viagens de teste removidas");
      }
      await page.getByRole("radio", { name: "Por fechamento" }).click();
    }

    // Trips from a failed run still waiting in Aprovações: reject, then remove from Recusadas.
    await goFleet("Aprovações");
    await page.waitForTimeout(1500);
    const pending = page.getByRole("button", { name: `Recusar viagem ${ORIGIN} - ${DESTINATION}` });
    while ((await pending.count()) > 0) {
      const before = await pending.count();
      await pending.first().click();
      await page.locator("#reject-note").fill("limpeza do teste");
      await page.getByRole("dialog").getByRole("button", { name: "Recusar" }).click();
      await expect(pending).toHaveCount(before - 1, { timeout: 15_000 });
    }
    const rejected = page.getByRole("button", { name: `Remover viagem recusada ${ORIGIN} - ${DESTINATION}` });
    while ((await rejected.count()) > 0) {
      const before = await rejected.count();
      await rejected.first().click();
      await expect(rejected).toHaveCount(before - 1, { timeout: 15_000 });
      log("viagem recusada de teste removida");
    }

    await goFleet("Motoristas");
    await expect(page.locator(".skeleton-bar")).toHaveCount(0, { timeout: 20_000 });
    const removeDriver = page.getByRole("button", { name: `Remover ${DRIVER}` });
    while ((await removeDriver.count()) > 0) {
      const before = await removeDriver.count();
      await removeDriver.first().click();
      await page.getByRole("alertdialog").getByRole("button", { name: "Remover" }).click();
      await expect(removeDriver).toHaveCount(before - 1, { timeout: 15_000 });
      log("motorista de teste removido");
    }
  };

  await step("login-master", login);
  await step("limpeza-inicial", cleanup);

  try {
    await step("cadastrar-motorista", async () => {
      await goFleet("Motoristas");
      await page.getByRole("button", { name: "Cadastrar motorista" }).first().click();
      await page.locator("#driver-name").fill(DRIVER);
      await page.getByRole("button", { name: "Salvar motorista" }).click();
      await expect(page.getByText("Motorista cadastrado")).toBeVisible({ timeout: 20_000 });
    });

    let link = "";
    await step("gerar-convite", async () => {
      const dialog = await accessDialog();
      await dialog.getByRole("button", { name: "Gerar link de convite" }).click();
      const input = dialog.locator("#invite-link");
      await expect(input).toHaveValue(/\/convite\?token=[0-9a-f]{48}$/, { timeout: 15_000 });
      link = await input.inputValue();
      log("convite gerado (token não impresso)");
      await page.keyboard.press("Escape");
    });

    await step("logout-master", logout);

    await step("aceitar-convite", async () => {
      const url = new URL(link);
      await page.goto(`${baseUrl}${url.pathname}${url.search}`);
      await expect(page.getByText(`convidou você (${DRIVER})`)).toBeVisible({ timeout: 15_000 });
      await page.locator("#invite-login").fill(SUB_LOGIN);
      await page.locator("#invite-password").fill(SUB_PASSWORD);
      await page.locator("#invite-confirm").fill(SUB_PASSWORD);
      await page.getByRole("button", { name: "Criar acesso e entrar" }).click();
      await expect(page.getByRole("tab", { name: /frota/i }).first()).toBeVisible({ timeout: 30_000 });
      log(`subusuário ${SUB_LOGIN} criado e logado`);
    });

    await step("sub-abas-liberadas", async () => {
      await expect(page.getByRole("tab", { name: /Cotação/ })).toHaveCount(0);
      await expect(page.getByRole("tab", { name: /Vale a pena/ })).toBeVisible();
      await expect(page.getByRole("tab", { name: /Contas/ })).toHaveCount(0);
      await goFleet();
      await expect(page.getByRole("tab", { name: /Minhas viagens/ })).toBeVisible();
      await expect(page.getByRole("tab", { name: /Enviadas/ })).toBeVisible();
      await expect(page.getByRole("tab", { name: /Aprovações/ })).toHaveCount(0);
      await expect(page.getByRole("tab", { name: /Motoristas/ })).toHaveCount(0);
      await expect(page.getByRole("button", { name: "Gerar PDF" })).toHaveCount(0);
      await expect(page.getByRole("button", { name: "WhatsApp" })).toHaveCount(0);
    });

    await step("sub-lanca-viagem", async () => {
      await goFleet("Enviadas");
      await page.getByRole("button", { name: "Lançar viagem" }).click();
      const dialog = page.getByRole("dialog");
      await expect(dialog.locator("#edit-driver")).toHaveCount(0);
      await dialog.locator("#edit-load-date").fill("2026-12-21");
      await dialog.locator("#edit-plate").fill(PLATE);
      await dialog.locator("#edit-origin").fill(ORIGIN);
      await dialog.locator("#edit-destination").fill(DESTINATION);
      await dialog.getByLabel("Frete recebido").fill("4000");
      await dialog.getByLabel("Diesel").fill("1500");
      await dialog.getByRole("button", { name: "Enviar para aprovação" }).click();
      await expect(page.getByText("Viagem enviada para aprovação")).toBeVisible({ timeout: 20_000 });
      const item = page.locator("li").filter({ hasText: `${ORIGIN} → ${DESTINATION}` });
      await expect(item).toContainText("Aguardando aprovação");
    });

    await step("sub-sai", subLogout);
    await step("login-master-2", login);

    await step("master-recusa", async () => {
      await goFleet("Aprovações");
      const item = page.locator("li").filter({ hasText: `${ORIGIN} → ${DESTINATION}` });
      await expect(item).toContainText(DRIVER);
      await item.getByRole("button", { name: /^Recusar viagem/ }).click();
      await page.locator("#reject-note").fill(REASON);
      await page.getByRole("dialog").getByRole("button", { name: "Recusar" }).click();
      await expect(page.getByText("Viagem recusada")).toBeVisible({ timeout: 15_000 });
      await expect(page.getByRole("button", { name: `Recusar viagem ${ORIGIN} - ${DESTINATION}` })).toHaveCount(0);
      await expect(item).toContainText(`Motivo: ${REASON}`);
    });

    await step("logout-master-2", logout);

    await step("sub-ve-recusa-e-reenvia", async () => {
      await subLogin();
      await goFleet("Enviadas");
      const item = page.locator("li").filter({ hasText: `${ORIGIN} → ${DESTINATION}` });
      await expect(item).toContainText("Recusada");
      await expect(item).toContainText(`Motivo: ${REASON}`);
      await item.getByRole("button", { name: /^Editar viagem/ }).click();
      const dialog = page.getByRole("dialog");
      await dialog.getByLabel("Diesel").fill("1300");
      await dialog.getByRole("button", { name: "Reenviar para aprovação" }).click();
      await expect(page.getByText("Viagem reenviada para aprovação")).toBeVisible({ timeout: 20_000 });
      await expect(item).toContainText("Aguardando aprovação");
    });

    await step("sub-sai-2", subLogout);
    await step("login-master-3", login);

    await step("master-aprova", async () => {
      await goFleet("Aprovações");
      const item = page.locator("li").filter({ hasText: `${ORIGIN} → ${DESTINATION}` });
      await expect(item).toContainText("Custos R$");
      await item.getByRole("button", { name: /^Aprovar viagem/ }).click();
      await expect(page.getByText("Viagem aprovada")).toBeVisible({ timeout: 15_000 });
      await goFleet("Viagens realizadas");
      await page.getByRole("tab", { name: "Resumo" }).click();
      await page.getByRole("radio", { name: "Escolher datas" }).click();
      await page.locator("#periodo-inicio").fill("2026-12-21");
      await page.locator("#periodo-fim").fill("2026-12-21");
      await expect(page.getByText(`${ORIGIN} → ${DESTINATION}`).first()).toBeVisible({ timeout: 15_000 });
      await page.getByRole("radio", { name: "Por fechamento" }).click();
    });

    await step("master-bloqueia", async () => {
      const dialog = await accessDialog();
      await expect(dialog).toContainText(`Login ${SUB_LOGIN}`);
      await dialog.locator("#perm-ativo").click();
      await dialog.getByRole("button", { name: "Salvar permissões" }).click();
      await expect(page.getByText("Permissões salvas")).toBeVisible({ timeout: 15_000 });
      await page.keyboard.press("Escape");
    });

    await step("logout-master-3", logout);

    await step("sub-bloqueado", async () => {
      await subLogin();
      await expect(page.getByText("Acesso bloqueado")).toBeVisible({ timeout: 20_000 });
      await page.getByRole("button", { name: "Sair" }).click();
      await page.locator("#login").waitFor();
    });
  } finally {
    // Cleanup always runs as the master. If the driver session is open, leave it first.
    await page.goto(baseUrl).catch(() => {});
    await page.locator("#login, [role=tablist]").first().waitFor().catch(() => {});
    const subMenu = page.getByRole("button", { name: new RegExp(SUB_LOGIN, "i") });
    if ((await subMenu.count()) > 0) await subLogout().catch((e) => log(`sub logout failed: ${e.message}`));
    if (await page.locator("#login").isVisible().catch(() => false)) {
      await login().catch((e) => log(`cleanup login failed: ${e.message}`));
    }
    await step("limpeza", cleanup);
  }
});
