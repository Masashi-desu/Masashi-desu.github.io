const { ProductPage } = require('./product-page');

class BarticalPage extends ProductPage {
  constructor(page) {
    super(page);
    this.mainButton = this.launcher('main');
    this.mainPanel = this.menu('main');
    this.themeSettingsTrigger = page.locator('[data-theme-settings-trigger]');
    this.themeSourceActions = page.locator('[data-theme-source-actions]');
    this.sourceSectionActions = page.locator('[data-source-section-actions]');
    this.sourceMenu = page.locator('[data-source-menu]');
    this.activationStrip = page.locator('[data-activation-strip]');
    this.aboutWindow = page.locator('[data-about-window]');
    this.aboutClose = page.locator('[data-about-close]');
    this.aboutTrigger = page.locator('[data-about-trigger]');
    this.aboutVersion = page.locator('[data-about-version]');
    this.distributionAction = page.locator('#coming-soon .bt-coming__button');
    this.hero = page.locator('.bt-hero');
    this.heroVideo = page.locator('[data-hero-video]');
    this.activeOriginalSection = page.locator('[data-original-section][aria-pressed="true"]');
    this.launchers = page.locator('[data-launcher]');
  }

  launcher(id) { return this.page.locator(`[data-launcher="${id}"]`); }
  menu(id) { return this.page.locator(`#bt-menu-${id}`); }
  sectionLink(menu, section) { return this.menu(menu).locator(`[data-section-link="${section}"]`); }
  placementItem(id) { return this.page.locator(`[data-placement-item="${id}"]`); }
  placementBoundary(id) { return this.page.locator(`[data-placement-boundary="${id}"]`); }
  async selectTheme(theme) { await this.page.locator(`[data-theme-option="${theme}"]`).click(); }
  async closeSourceMenu() { await this.page.locator('[data-source-close]').click(); }
  async navigateToSource() { await this.page.locator('[data-source-navigation]').click(); }

  async readInitialState() {
    return this.page.evaluate(() => {
      const mainButton = document.querySelector('[data-launcher="main"]');
      const mainPanel = document.getElementById('bt-menu-main');
      const mainIcon = mainButton?.querySelector('img');
      const numberedIcons = Array.from(document.querySelectorAll('.bt-launcher--number img'));
      const mainButtonRect = mainButton?.getBoundingClientRect();
      const launcherRects = Array.from(document.querySelectorAll('[data-launcher]'))
        .map((button) => button.getBoundingClientRect());
      const mainIconRect = mainIcon?.getBoundingClientRect();
      const firstVisibleSystemItem = Array.from(document.querySelectorAll('.bt-menubar__system > span'))
        .find((item) => item.getBoundingClientRect().width > 0);
      const firstSystemIcon = firstVisibleSystemItem?.querySelector('svg.lucide');
      const firstSystemItemRect = firstVisibleSystemItem?.getBoundingClientRect();
      const visibleSystemItemRects = Array.from(document.querySelectorAll('.bt-menubar__system > span'))
        .map((item) => item.getBoundingClientRect())
        .filter((rect) => rect.width > 0);
      const firstSystemIconRect = firstSystemIcon?.getBoundingClientRect();
      const mainButtonStyle = mainButton ? getComputedStyle(mainButton) : null;
      const panelRect = mainPanel?.getBoundingClientRect();
      const verticalItems = Array.from(document.querySelectorAll('.bt-vertical-menu [data-section-link]'));
      const verticalIcons = verticalItems.map((item) => (
        Array.from(item.children).filter((child) => child.matches('svg, i'))
      ));
      const activationStrip = document.querySelector('[data-activation-strip]');
      const sourceMenu = document.querySelector('[data-source-menu]');
      const aboutWindow = document.querySelector('[data-about-window]');
      const aboutIcon = document.querySelector('.bt-about__app-icon');
      const aboutIconOpaqueBounds = (() => {
        if (!aboutIcon?.complete || aboutIcon.naturalWidth === 0 || aboutIcon.naturalHeight === 0) {
          return null;
        }
        const canvas = document.createElement('canvas');
        canvas.width = aboutIcon.naturalWidth;
        canvas.height = aboutIcon.naturalHeight;
        const context = canvas.getContext('2d', { willReadFrequently: true });
        context.drawImage(aboutIcon, 0, 0);
        const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data;
        let minX = canvas.width;
        let minY = canvas.height;
        let maxX = -1;
        let maxY = -1;
        for (let y = 0; y < canvas.height; y += 1) {
          for (let x = 0; x < canvas.width; x += 1) {
            if (pixels[((y * canvas.width) + x) * 4 + 3] < 16) {
              continue;
            }
            minX = Math.min(minX, x);
            minY = Math.min(minY, y);
            maxX = Math.max(maxX, x);
            maxY = Math.max(maxY, y);
          }
        }
        return maxX >= minX ? {
          left: minX,
          top: minY,
          right: maxX,
          bottom: maxY,
          widthRatio: Number(((maxX - minX + 1) / canvas.width).toFixed(3)),
          heightRatio: Number(((maxY - minY + 1) / canvas.height).toFixed(3))
        } : null;
      })();
      const favicon = document.querySelector('link[rel="icon"]');
      const aboutWindowRect = aboutWindow?.getBoundingClientRect();
      const aboutWebsite = document.querySelector('.bt-about__website a');
      const headerBacklink = document.querySelector('.bt-menubar .bt-backlink');
      const headerBacklinkLabel = headerBacklink?.querySelector('[data-product-backlink-label]');
      const headerBacklinkRect = headerBacklink?.getBoundingClientRect();
      const pageShell = document.querySelector('.bt-page');
      const menubar = document.querySelector('.bt-menubar');
      const hero = document.querySelector('.bt-hero');
      const heroVideo = document.querySelector('[data-hero-video]');
      const heroRect = hero?.getBoundingClientRect();
      const heroVideoRect = heroVideo?.getBoundingClientRect();
      const heroStyle = hero ? getComputedStyle(hero) : null;
      const heroVideoStyle = heroVideo ? getComputedStyle(heroVideo) : null;
      const menubarStyle = menubar ? getComputedStyle(menubar) : null;
      const mainPanelStyle = mainPanel ? getComputedStyle(mainPanel) : null;
      const themeSettingsTrigger = document.querySelector('[data-theme-settings-trigger]');
      const themeSourceActions = document.querySelector('[data-theme-source-actions]');
      const themeSettingsStyle = themeSettingsTrigger ? getComputedStyle(themeSettingsTrigger) : null;
      const overview = document.getElementById('overview');
      const overviewInner = overview?.querySelector('.bt-overview__inner');
      const overviewPlacement = overview?.querySelector('.bt-placement');
      const overviewHeading = overview?.querySelector('[data-i18n="heroTitle"]');
      const overviewCaption = overview?.querySelector('[data-i18n="heroLede"]');
      const overviewRect = overview?.getBoundingClientRect();
      const overviewInnerRect = overviewInner?.getBoundingClientRect();
      const overviewPlacementRect = overviewPlacement?.getBoundingClientRect();
      const overviewHeadingRect = overviewHeading?.getBoundingClientRect();
      const overviewCaptionRect = overviewCaption?.getBoundingClientRect();
      const overviewHeadingRange = overviewHeading ? document.createRange() : null;
      overviewHeadingRange?.selectNodeContents(overviewHeading);
      const viewportSectionLayouts = Array.from(document.querySelectorAll('.bt-viewport-section')).map((section) => {
        const inner = section.querySelector(':scope > .bt-section__inner, :scope > .bt-coming__inner');
        const sectionRect = section.getBoundingClientRect();
        const innerRect = inner?.getBoundingClientRect();
        const childRects = inner
          ? Array.from(inner.children)
            .filter((child) => getComputedStyle(child).display !== 'none')
            .map((child) => child.getBoundingClientRect())
          : [];
        return {
          id: section.id,
          height: Number(sectionRect.height.toFixed(2)),
          innerTop: innerRect ? Number((innerRect.top - sectionRect.top).toFixed(2)) : null,
          innerBottom: innerRect ? Number((innerRect.bottom - sectionRect.top).toFixed(2)) : null,
          contentTop: childRects.length
            ? Number((Math.min(...childRects.map((rect) => rect.top)) - sectionRect.top).toFixed(2))
            : null,
          contentBottom: childRects.length
            ? Number((Math.max(...childRects.map((rect) => rect.bottom)) - sectionRect.top).toFixed(2))
            : null,
          innerClientHeight: inner?.clientHeight || 0,
          innerScrollHeight: inner?.scrollHeight || 0,
          overflowY: getComputedStyle(section).overflowY,
          headingCount: section.querySelectorAll('h1, h2').length
        };
      });

      return {
        launcherNames: Array.from(document.querySelectorAll('[data-launcher]')).map((button) => button.dataset.launcher),
        mainExpanded: mainButton?.getAttribute('aria-expanded'),
        mainPanelHidden: mainPanel?.hidden,
        mainPanelVisible: Boolean(mainPanel && mainPanel.getClientRects().length > 0),
        heroDisplayCopyCount: document.querySelectorAll('.bt-hero__copy').length,
        overviewLeadHeadingTag: document.querySelector('.bt-overview-lead [data-i18n="heroTitle"]')?.tagName || null,
        overviewLayout: overviewRect && overviewInnerRect && overviewPlacementRect ? {
          section: {
            top: Number(overviewRect.top.toFixed(2)),
            bottom: Number(overviewRect.bottom.toFixed(2)),
            height: Number(overviewRect.height.toFixed(2))
          },
          inner: {
            top: Number(overviewInnerRect.top.toFixed(2)),
            bottom: Number(overviewInnerRect.bottom.toFixed(2)),
            height: Number(overviewInnerRect.height.toFixed(2))
          },
          placement: {
            top: Number(overviewPlacementRect.top.toFixed(2)),
            bottom: Number(overviewPlacementRect.bottom.toFixed(2)),
            width: Number(overviewPlacementRect.width.toFixed(2))
          },
          heading: overviewHeadingRect ? {
            left: Number(overviewHeadingRect.left.toFixed(2)),
            top: Number(overviewHeadingRect.top.toFixed(2)),
            right: Number(overviewHeadingRect.right.toFixed(2)),
            bottom: Number(overviewHeadingRect.bottom.toFixed(2)),
            lineCount: overviewHeadingRange?.getClientRects().length || 0
          } : null,
          caption: overviewCaptionRect ? {
            left: Number(overviewCaptionRect.left.toFixed(2)),
            top: Number(overviewCaptionRect.top.toFixed(2)),
            right: Number(overviewCaptionRect.right.toFixed(2)),
            bottom: Number(overviewCaptionRect.bottom.toFixed(2))
          } : null,
          featureCardCount: overview.querySelectorAll('.bt-feature-grid article').length,
          headingCount: overview.querySelectorAll('h1, h2').length
        } : null,
        viewportSectionLayouts,
        customize: {
          title: document.querySelector('[data-i18n="customizeTitle"]')?.textContent.trim() || null,
          body: document.querySelector('[data-i18n="customizeBody"]')?.textContent.trim() || null,
          ariaLabel: document.querySelector('.bt-customizer')?.getAttribute('aria-label') || null,
          brandIconCount: document.querySelectorAll('#customize img[src="./BarticalIconBody.svg"]').length,
          primaryCardCount: document.querySelectorAll('#customize .bt-customizer__card--primary').length,
          numberExampleCount: document.querySelectorAll('.bt-customizer__number').length,
          settingLabels: Array.from(document.querySelectorAll('.bt-customizer__name'))
            .map((item) => item.textContent.trim()),
          formatLabels: Array.from(document.querySelectorAll('.bt-customizer__card > p:last-child'))
            .map((item) => item.textContent.trim()),
          chipLabels: Array.from(document.querySelectorAll('.bt-chip-list li span'))
            .map((item) => item.textContent.trim())
        },
        mainIcon: mainIcon ? {
          src: mainIcon.getAttribute('src'),
          complete: mainIcon.complete,
          naturalWidth: mainIcon.naturalWidth,
          naturalHeight: mainIcon.naturalHeight
        } : null,
        numberedIcons: numberedIcons.map((icon) => ({
          src: icon.getAttribute('src'),
          complete: icon.complete,
          naturalWidth: icon.naturalWidth,
          naturalHeight: icon.naturalHeight
        })),
        numberedTextCount: document.querySelectorAll('.bt-launcher--number span').length,
        launcherSurfaces: Array.from(document.querySelectorAll('[data-launcher]')).map((button) => {
          const style = getComputedStyle(button);
          return {
            backgroundColor: style.backgroundColor,
            borderTopWidth: style.borderTopWidth
          };
        }),
        menubarHeight: Number(document.querySelector('.bt-menubar')?.getBoundingClientRect().height.toFixed(2) || 0),
        responsiveScale: Number.parseFloat(
          getComputedStyle(document.documentElement).getPropertyValue('--bt-responsive-scale')
        ) || 1,
        heroRailCount: document.querySelectorAll('.bt-hero__rail').length,
        aboutVisible: Boolean(aboutWindow && !aboutWindow.hidden && aboutWindow.getClientRects().length > 0),
        aboutRect: aboutWindowRect ? {
          top: Number(aboutWindowRect.top.toFixed(2)),
          right: Number(aboutWindowRect.right.toFixed(2)),
          bottom: Number(aboutWindowRect.bottom.toFixed(2)),
          left: Number(aboutWindowRect.left.toFixed(2)),
          width: Number(aboutWindowRect.width.toFixed(2)),
          height: Number(aboutWindowRect.height.toFixed(2))
        } : null,
        aboutTitle: document.querySelector('[data-i18n="aboutWindowTitle"]')?.textContent.trim() || null,
        aboutVersions: Array.from(document.querySelectorAll('[data-about-version]')).map((item) => item.textContent.trim()),
        aboutVersionSource: document.documentElement.dataset.barticalVersionSource || null,
        aboutTriggerCount: document.querySelectorAll('[data-about-trigger]').length,
        mainMenuSparklesCount: document.querySelectorAll('#bt-menu-main svg.lucide-sparkles').length,
        mainMenuSections: Array.from(document.querySelectorAll('#bt-menu-main [data-section-link]'))
          .map((item) => item.dataset.sectionLink),
        menuSectionOrders: Object.fromEntries(
          Array.from(document.querySelectorAll('[data-menu-panel]')).map((panel) => [
            panel.dataset.menuPanel,
            Array.from(panel.querySelectorAll(':scope > [data-section-link]'))
              .map((item) => item.dataset.sectionLink)
          ])
        ),
        originalItemOrder: Array.from(document.querySelectorAll('.bt-original-items > [data-original-section]'))
          .map((item) => item.dataset.originalSection),
        aboutIcon: aboutIcon ? {
          src: aboutIcon.getAttribute('src'),
          complete: aboutIcon.complete,
          naturalWidth: aboutIcon.naturalWidth,
          naturalHeight: aboutIcon.naturalHeight
        } : null,
        aboutIconOpaqueBounds,
        favicon: favicon ? {
          href: favicon.getAttribute('href'),
          type: favicon.getAttribute('type'),
          sizes: favicon.getAttribute('sizes')
        } : null,
        aboutWebsite: aboutWebsite ? {
          href: aboutWebsite.href,
          text: aboutWebsite.textContent.trim(),
          target: aboutWebsite.getAttribute('target')
        } : null,
        pageBackgroundColor: pageShell ? getComputedStyle(pageShell).backgroundColor : null,
        heroBackgroundColor: hero ? getComputedStyle(hero).backgroundColor : null,
        glassChrome: menubarStyle && mainPanelStyle ? {
          menubarBackgroundColor: menubarStyle.backgroundColor,
          menubarBorderBottomColor: menubarStyle.borderBottomColor,
          menubarBoxShadow: menubarStyle.boxShadow,
          menubarBackdropFilter: menubarStyle.backdropFilter || menubarStyle.webkitBackdropFilter,
          mainPanelBackgroundColor: mainPanelStyle.backgroundColor,
          mainPanelBorderLeftColor: mainPanelStyle.borderLeftColor,
          mainPanelBoxShadow: mainPanelStyle.boxShadow,
          mainPanelBackdropFilter: mainPanelStyle.backdropFilter || mainPanelStyle.webkitBackdropFilter
        } : null,
        backgroundCoverage: heroRect && heroVideoRect ? {
          heroTop: Number(heroRect.top.toFixed(2)),
          heroBottom: Number(heroRect.bottom.toFixed(2)),
          videoTop: Number(heroVideoRect.top.toFixed(2)),
          videoBottom: Number(heroVideoRect.bottom.toFixed(2)),
          videoHeight: Number(heroVideoRect.height.toFixed(2)),
          videoParentIsPage: heroVideo.parentElement === pageShell,
          heroZIndex: heroStyle?.zIndex || null,
          videoZIndex: heroVideoStyle?.zIndex || null
        } : null,
        heroVideo: heroVideo ? {
          src: heroVideo.getAttribute('src'),
          darkSource: heroVideo.dataset.srcDark,
          lightSource: heroVideo.dataset.srcLight,
          loopFadeMs: heroVideo.dataset.loopFadeMs,
          muted: heroVideo.muted,
          loop: heroVideo.loop,
          paused: heroVideo.paused,
          readyState: heroVideo.readyState,
          h264Support: heroVideo.canPlayType('video/mp4; codecs="avc1"'),
          errorCode: heroVideo.error?.code ?? null
        } : null,
        themeSettings: themeSettingsTrigger && themeSourceActions ? {
          controls: themeSettingsTrigger.getAttribute('aria-controls'),
          sourceLink: themeSettingsTrigger.dataset.sectionLink,
          themeActionsHidden: themeSourceActions.hidden,
          settingsIconCount: themeSettingsTrigger.querySelectorAll('svg.lucide-settings').length,
          optionCount: themeSourceActions.querySelectorAll('[data-theme-option]').length,
          optionRoleCount: themeSourceActions.querySelectorAll('[role="menuitemradio"]').length,
          sunIconCount: themeSourceActions.querySelectorAll('svg.lucide-sun').length,
          moonIconCount: themeSourceActions.querySelectorAll('svg.lucide-moon').length,
          borderTopWidth: themeSettingsStyle?.borderTopWidth,
          marginTop: themeSettingsStyle?.marginTop
        } : null,
        headerBacklink: headerBacklink ? {
          ariaLabel: headerBacklink.getAttribute('aria-label'),
          visibleLabelClass: headerBacklinkLabel?.classList.contains('bt-sr-only') || false,
          arrowIconCount: headerBacklink.querySelectorAll('svg.lucide-arrow-left').length,
          width: Number((headerBacklinkRect?.width || 0).toFixed(2))
        } : null,
        mainLauncherCenter: mainButtonRect ? Number((mainButtonRect.left + (mainButtonRect.width / 2)).toFixed(2)) : null,
        launcherCenterGaps: launcherRects.slice(1).map((rect, index) => {
          const previousRect = launcherRects[index];
          const previousCenter = previousRect.left + (previousRect.width / 2);
          const center = rect.left + (rect.width / 2);
          return Number((center - previousCenter).toFixed(2));
        }),
        wordmarkCount: document.querySelectorAll('.bt-menubar__wordmark').length,
        primarySurface: mainButtonStyle ? {
          backgroundColor: mainButtonStyle.backgroundColor,
          borderTopWidth: mainButtonStyle.borderTopWidth
        } : null,
        mainToSystemEdgeGap: mainButtonRect && firstSystemItemRect
          ? Number((firstSystemItemRect.left - mainButtonRect.right).toFixed(2))
          : null,
        mainToSystemCenterGap: mainButtonRect && firstSystemItemRect
          ? Number((
            (firstSystemItemRect.left + (firstSystemItemRect.width / 2))
            - (mainButtonRect.left + (mainButtonRect.width / 2))
          ).toFixed(2))
          : null,
        systemCenterGaps: visibleSystemItemRects.slice(1).map((rect, index) => {
          const previousRect = visibleSystemItemRects[index];
          const previousCenter = previousRect.left + (previousRect.width / 2);
          const center = rect.left + (rect.width / 2);
          return Number((center - previousCenter).toFixed(2));
        }),
        systemItemCount: document.querySelectorAll('.bt-menubar__system > span').length,
        systemRightEdge: visibleSystemItemRects.length
          ? Number(Math.max(...visibleSystemItemRects.map((rect) => rect.right)).toFixed(2))
          : null,
        bodyOverflowX: getComputedStyle(document.body).overflowX,
        iconSizeDifference: mainIconRect && firstSystemIconRect
          ? Number(Math.abs(mainIconRect.width - firstSystemIconRect.width).toFixed(2))
          : null,
        renderedLucideCount: document.querySelectorAll('svg.lucide').length,
        verticalLinkCount: verticalItems.length,
        verticalLucideCount: verticalIcons.filter((icons) => (
          icons.length === 1 && icons[0].matches('svg.lucide')
        )).length,
        activationStripHidden: activationStrip?.hidden,
        sourceMenuHidden: sourceMenu?.hidden,
        configurationAnchorCount: document.querySelectorAll('.bt-activation-anchor').length,
        originalItemCount: document.querySelectorAll('[data-original-section]').length,
        originalLucideCount: document.querySelectorAll('[data-original-section] > svg.lucide').length,
        originalThemeCount: document.querySelectorAll('[data-original-section="theme"] > svg.lucide-settings').length,
        activationLauncherCount: document.querySelectorAll('[data-activation-launcher]').length,
        sourceMenuItemCount: document.querySelectorAll('[data-source-menu] [role="menuitem"]').length,
        sourceMenuLucideCount: document.querySelectorAll('[data-source-menu] [role="menuitem"] > svg.lucide').length,
        sourceRechooseCount: document.querySelectorAll('[data-source-rechoose]').length,
        sourceCloseText: document.querySelector('[data-source-close]')?.textContent.trim() || null,
        sourceCloseIconCount: document.querySelectorAll('[data-source-close] > svg.lucide-x').length,
        activationNumberedAssetCount: document.querySelectorAll('[data-activation-strip] img[src^="./BarticalNumber"]').length,
        activationOfficialAssetCount: document.querySelectorAll('[data-activation-strip] img[src="./BarticalIconBody.svg"]').length,
        overflow: {
          clientWidth: document.documentElement.clientWidth,
          documentScrollWidth: document.documentElement.scrollWidth,
          bodyScrollWidth: document.body.scrollWidth
        },
        viewport: {
          width: window.innerWidth,
          height: window.innerHeight
        },
        panelRect: panelRect ? {
          left: Number(panelRect.left.toFixed(2)),
          top: Number(panelRect.top.toFixed(2)),
          right: Number(panelRect.right.toFixed(2)),
          bottom: Number(panelRect.bottom.toFixed(2)),
          width: Number(panelRect.width.toFixed(2)),
          height: Number(panelRect.height.toFixed(2))
        } : null
      };
    });
  }
}

module.exports = { BarticalPage };
