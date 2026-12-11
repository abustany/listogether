import { test as base, type Page } from "@playwright/test";

type Fixtures = {
  // A page with its own storage, so with its own device ID: another device of
  // the same user.
  secondDevice: Page;
};

export const test = base.extend<Fixtures>({
  secondDevice: async ({ browser, baseURL, contextOptions, viewport }, use) => {
    const context = await browser.newContext({ ...contextOptions, baseURL, viewport });
    await use(await context.newPage());
    await context.close();
  },
});

export * from "@playwright/test";
