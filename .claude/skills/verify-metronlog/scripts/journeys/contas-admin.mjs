// Feature: contas-admin. Read-only: never creates, resets or deletes accounts.
import { journey, expect } from "../lib.mjs";

await journey(async ({ page, step, login, log }) => {
  await step("login", login);
  await step("lista-contas", async () => {
    const tab = page.getByRole("tab", { name: "Contas" });
    if ((await tab.count()) === 0) throw new Error("precondition unmet: VERIFY_LOGIN is not an admin (no Contas tab)");
    await tab.click();
    await expect(page.getByText("Contas cadastradas")).toBeVisible();
    await expect(page.getByText(process.env.VERIFY_LOGIN, { exact: false }).first()).toBeVisible();
    log("account list rendered and includes the verify login");
  });
});
