class OverlayScrollbars {
  constructor(page, layer) {
    this.page = page;
    this.layer = layer;
  }

  static document(page) {
    return new OverlayScrollbars(page, page.locator('.overlay-scrollbars--page'));
  }

  static forScroller(page, scroller) {
    return new OverlayScrollbars(page, scroller.locator('+ .overlay-scrollbars'));
  }

  thumb(axis) {
    return this.layer.locator(`.overlay-scrollbar--${axis}`);
  }

  async dragToEnd(axis) {
    const thumb = this.thumb(axis);
    // Scroll events schedule thumb placement on the next animation frame.
    // Let Playwright wait for a stable, hittable thumb before pressing it.
    await thumb.hover();
    const position = await thumb.boundingBox();
    const track = await this.layer.boundingBox();
    const start = { x: position.x + position.width / 2, y: position.y + position.height / 2 };
    const end = axis === 'x'
      ? { x: track.x + track.width - 1, y: start.y }
      : { x: start.x, y: track.y + track.height - 1 };
    await this.page.mouse.down();
    await this.page.mouse.move(end.x, end.y, { steps: 8 });
    await this.page.mouse.up();
  }
}

module.exports = { OverlayScrollbars };
