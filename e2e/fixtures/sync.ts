import { expect, type Page } from "fixtures/test";
import { expectList, fillList } from "fixtures/list";

// Runs action, and waits for the end of the sync that it starts. Each sync uses
// its own WebSocket.
export async function waitForSync(page: Page, action: () => Promise<unknown>) {
  const socket = page.waitForEvent("websocket", (ws) => ws.url().endsWith("/api/v1/document/sync"));
  await action();
  const ws = await socket;
  if (!ws.isClosed()) await ws.waitForEvent("close");
}

// The app syncs when its window gets the focus.
export async function startSync(page: Page) {
  await page.evaluate(() => window.dispatchEvent(new Event("focus")));
}

export async function sync(page: Page) {
  await waitForSync(page, () => startSync(page));
}

// Leaving the editor saves the list, and the save starts a sync.
export async function leaveList(page: Page) {
  await waitForSync(page, () => page.getByRole("link", { name: "Back to lists" }).click());
  await expect(page).toHaveURL((url) => url.pathname === "/");
}

export async function blurEditor(page: Page) {
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
}

// Creates a list on the first device, imports it on the second one, and opens
// it on both.
export async function shareList(
  first: Page,
  second: Page,
  name: string,
  sections: { name: string; items: string[] }[],
) {
  await fillList(first, name, sections);
  const listId = new URL(first.url()).pathname.slice(1);
  await leaveList(first);

  await second.goto(`/import/${listId}`);
  await expect(second.getByText(`Successfully imported list «${name}»`)).toBeVisible();
  await second.getByRole("link", { name: "Back to lists" }).click();

  for (const page of [first, second]) {
    await page.getByRole("link", { name, exact: true }).click();
    await expectList(page, name, sections);
  }
}
