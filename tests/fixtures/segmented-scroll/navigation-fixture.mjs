export class NavigationFixture {
  constructor(page) {
    this.page = page;
  }

  tab(id) {
    return this.page.locator(`[data-target="${id}"]`);
  }

  async waitUntilMounted() {
    await this.page.waitForFunction(() => window.navigationController?.getState().mounted);
  }

  async waitForArrival(id) {
    await this.page.waitForFunction(target => navigationController.getState().settledId === target, id);
  }
}
