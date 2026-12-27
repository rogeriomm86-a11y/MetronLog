// Feature: comprovantes (Histórico → Comprovantes). Writes to the real Supabase: attaches one small
// test PDF to the first cost of the first trip, then always removes it. Never touches trips or costs.
import { journey, expect } from "../lib.mjs";

const FILE_NAME = "verify-comprovante.pdf";
const PDF = Buffer.from(
  "%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n" +
    "3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 200 200]>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF\n",
);

await journey(async ({ page, step, login, log }) => {
  let attached = false;

  const removeTestReceipt = async () => {
    await page.getByRole("button", { name: `Remover ${FILE_NAME}` }).first().click();
    await page.getByRole("alertdialog").getByRole("button", { name: "Remover" }).click();
    await expect(page.getByText("Comprovante removido")).toBeVisible();
    await expect(page.getByRole("button", { name: `Remover ${FILE_NAME}` })).toHaveCount(0);
    attached = false;
  };

  await step("login", login);

  try {
    await step("aba-comprovantes", async () => {
      await page.getByRole("tab", { name: "Vale a pena?" }).click();
      await page.getByRole("tab", { name: /Histórico/ }).click();
      await page.getByRole("tab", { name: "Comprovantes" }).click();
      await expect(page.getByText("Comprovantes dos custos")).toBeVisible();
      await expect(page.getByText("Não foi possível carregar os comprovantes")).toHaveCount(0);
      const buttons = page.getByRole("button", { name: /^Anexar comprovante de / });
      await expect(buttons.first()).toBeVisible({ timeout: 15_000 });
      log(`custos com botão Anexar no período: ${await buttons.count()}`);
    });

    const target = page.getByRole("button", { name: /^Anexar comprovante de / }).first();
    const targetName = await target.getAttribute("aria-label");

    await step("recusa-tipo-invalido", async () => {
      const chooser = page.waitForEvent("filechooser");
      await target.click();
      await (await chooser).setFiles({ name: "nota.txt", mimeType: "text/plain", buffer: Buffer.from("x") });
      await expect(page.getByText("Envie um arquivo PDF, PNG ou JPG.")).toBeVisible();
    });

    await step("anexar-pdf", async () => {
      const chooser = page.waitForEvent("filechooser");
      await target.click();
      await (await chooser).setFiles({ name: FILE_NAME, mimeType: "application/pdf", buffer: PDF });
      await expect(page.getByText(/Comprovante anexado em/)).toBeVisible({ timeout: 20_000 });
      attached = true;
      await expect(page.getByRole("button", { name: FILE_NAME, exact: true })).toBeVisible();
      log(`anexado em: ${targetName}`);
    });

    await step("abrir-comprovante", async () => {
      // Headless Chromium downloads the PDF instead of showing it (navigation is aborted), so
      // capture the signed URL the new tab requests and fetch it directly.
      const popup = page.waitForEvent("popup");
      const signed = page.context().waitForEvent("request", {
        predicate: (request) => /\/storage\/v1\/object\/sign\/metronlog-receipts\/.*[?&]token=/.test(request.url()),
        timeout: 15_000,
      });
      await page.getByRole("button", { name: FILE_NAME, exact: true }).click();
      const tab = await popup;
      const url = (await signed).url();
      const response = await page.request.get(url);
      log(`link assinado: HTTP ${response.status()} ${response.headers()["content-type"]}`);
      expect(response.status()).toBe(200);
      expect((await response.body()).subarray(0, 5).toString()).toBe("%PDF-");
      await tab.close();
    });

    await step("remover-comprovante", removeTestReceipt);
  } finally {
    if (attached) {
      log("cleanup: removendo o comprovante de teste");
      await removeTestReceipt().catch((e) => log(`cleanup FAILED, remova ${FILE_NAME} à mão: ${e.message}`));
    }
  }
});
