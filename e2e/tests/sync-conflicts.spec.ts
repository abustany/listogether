import { expect, test, type Page } from "fixtures/test";
import { addItem, expectList, locators } from "fixtures/list";
import { blurEditor, leaveList, shareList, startSync, sync, waitForSync } from "fixtures/sync";

const ListName = "Shared list";
const Section = "Items";

async function deleteItem(page: Page, s: number, i: number) {
  const item = locators(page).item(s, i);
  const text = await item.innerText();

  await item.click();
  await page.keyboard.press("End");
  for (let k = 0; k < text.length; k++) await page.keyboard.press("Backspace");
  // A backspace in an empty item deletes it.
  await page.keyboard.press("Backspace");
}

async function clickReload(page: Page) {
  await waitForSync(page, () => locators(page).updatedBanner.getByRole("button", { name: "Reload" }).click());
}

test("Changes apply to the items that the user saw", async ({ page, secondDevice }) => {
  const l = locators(page);
  await shareList(page, secondDevice, ListName, [{ name: Section, items: ["a", "b", "c"] }]);

  await test.step("Delete the first item on the second device", async () => {
    await deleteItem(secondDevice, 0, 0);
    await expectList(secondDevice, ListName, [{ name: Section, items: ["b", "c"] }]);
    await leaveList(secondDevice);
  });

  await test.step("Check the last item on the first device, which still shows the deleted item", async () => {
    await l.item(0, 1).click();
    await startSync(page);
    await expect(l.updatedBanner).toBeVisible();
    await expectList(page, ListName, [{ name: Section, items: ["a", "b", "c"] }]);

    await l.checkbox(0, 2).click();
  });

  const expected = [{ name: Section, items: ["b", { text: "c", checked: true }] }];

  await test.step("Reload the first device", async () => {
    await clickReload(page);
    await expectList(page, ListName, expected);
  });

  await test.step("The second device gets the same list", async () => {
    await secondDevice.getByRole("link", { name: ListName, exact: true }).click();
    await sync(secondDevice);
    await expectList(secondDevice, ListName, expected);
  });
});

test("A rename from another device is kept", async ({ page, secondDevice }) => {
  const l = locators(page);
  await shareList(page, secondDevice, ListName, [{ name: Section, items: ["a"] }]);

  await test.step("Rename the list on the second device", async () => {
    await locators(secondDevice).listName.fill("New name");
    await leaveList(secondDevice);
  });

  await test.step("Edit an item on the first device, which still shows the old name", async () => {
    await l.item(0, 0).click();
    await page.keyboard.press("End");
    await startSync(page);
    await expect(l.updatedBanner).toBeVisible();
    await expect(l.listName).toHaveValue(ListName);

    await page.keyboard.type(" edited");
  });

  await test.step("Reload the first device", async () => {
    await clickReload(page);
    await expectList(page, "New name", [{ name: Section, items: ["a edited"] }]);
  });
});

test("The editor reloads when it is idle", async ({ page, secondDevice }) => {
  const l = locators(page);
  await shareList(page, secondDevice, ListName, [{ name: Section, items: ["a", "b", "c"] }]);

  await addItem(secondDevice, 0, "d");
  await leaveList(secondDevice);

  await blurEditor(page);
  await sync(page);
  await expectList(page, ListName, [{ name: Section, items: ["a", "b", "c", "d"] }]);
  await expect(l.updatedBanner).toBeHidden();
});

test("The banner reloads the editor and keeps the focus", async ({ page, secondDevice }) => {
  const l = locators(page);
  await shareList(page, secondDevice, ListName, [{ name: Section, items: ["a", "b", "c"] }]);

  await addItem(secondDevice, 0, "d");
  await leaveList(secondDevice);

  await test.step("Edit an item while the sync runs", async () => {
    await l.item(0, 1).click();
    await page.keyboard.press("End");
    await startSync(page);
    await expect(l.updatedBanner).toBeVisible();
    await expectList(page, ListName, [{ name: Section, items: ["a", "b", "c"] }]);

    await page.keyboard.type(" and more");
  });

  await test.step("Reload", async () => {
    await clickReload(page);
    await expectList(page, ListName, [{ name: Section, items: ["a", "b and more", "c", "d"] }]);
    await expect(l.updatedBanner).toBeHidden();
  });

  await test.step("The focus and the caret are where they were", async () => {
    await expect(l.item(0, 1)).toBeFocused();
    await page.keyboard.type("!");
    await expect(l.item(0, 1)).toHaveText("b and more!");
  });
});

test("The editor reloads when the focus leaves it", async ({ page, secondDevice }) => {
  const l = locators(page);
  await shareList(page, secondDevice, ListName, [{ name: Section, items: ["a", "b", "c"] }]);

  await addItem(secondDevice, 0, "d");
  await leaveList(secondDevice);

  await l.item(0, 1).click();
  await startSync(page);
  await expect(l.updatedBanner).toBeVisible();

  await blurEditor(page);
  await expectList(page, ListName, [{ name: Section, items: ["a", "b", "c", "d"] }]);
  await expect(l.updatedBanner).toBeHidden();
});

test("A reload keeps the scroll position", async ({ page, secondDevice }) => {
  const l = locators(page);
  const items = Array.from({ length: 40 }, (_, i) => `Item ${i + 1}`);
  await shareList(page, secondDevice, ListName, [{ name: Section, items }]);

  await addItem(secondDevice, 0, "Item 41");
  await leaveList(secondDevice);

  // The editor is the parent of the sections, and it scrolls.
  const editor = l.sections.first().locator("xpath=..");
  await editor.evaluate((el) => {
    el.scrollTop = 300;
  });
  const scrollTop = await editor.evaluate((el) => el.scrollTop);
  expect(scrollTop).toBeGreaterThan(0);

  await blurEditor(page);
  await sync(page);
  await expect(l.item(0, 40)).toHaveText("Item 41");
  await expect.poll(() => editor.evaluate((el) => el.scrollTop)).toBe(scrollTop);
});
