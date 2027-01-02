import { expect, test, type Page } from "@playwright/test";
import { fixtureInsights, placeholderInsights } from "../src/test/insightsFixture";

const SECTION_HEADINGS = [
  { id: "trends", title: "AI & developer trends" },
  { id: "work", title: "Project showcase" },
  { id: "platform", title: "How lavallet.net is put together" },
  { id: "about", title: "About & credentials" },
] as const;

const CREDENTIALS = [
  {
    id: "AI-901",
    name: "Microsoft Certified: Azure AI Fundamentals",
    href: "https://learn.microsoft.com/api/credentials/share/en-us/JackLavallet-7287/AA54C61BE11A3E3B?sharingId=580C8C4A607409DA",
  },
  {
    id: "AI-103",
    name: "Microsoft Certified: Azure AI Apps and Agents Developer Associate",
    href: "https://learn.microsoft.com/api/credentials/share/en-us/JackLavallet-7287/A6D2C3FE4C97B75F?sharingId=580C8C4A607409DA",
  },
  {
    id: "AI-500",
    name: "Microsoft Certified: Multi-Agent AI Solutions Expert",
    href: "https://learn.microsoft.com/en-us/credentials/certifications/multi-agent-ai-solutions-expert/",
  },
] as const;

const OTHER_CREDENTIALS = [
  {
    name: "Google AI Essentials",
    href: "https://www.coursera.org/account/accomplishments/specialization/8YTCCMMZABD2?utm_source=link&utm_medium=certificate&utm_content=cert_image&utm_campaign=sharing_cta&utm_product=s12n",
  },
  {
    name: "Python for .NET Developers",
    href: "https://training.talkpython.fm/certificates/shared/6a624d2a342a2a29da8a2504",
  },
  {
    name: "Other IT related or legacy certifications",
    href: "https://www.linkedin.com/in/jlavallet/details/certifications/",
  },
] as const;

function collectPageErrors(page: Page) {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("pageerror", (error) => {
    errors.push(error.message);
  });
  return errors;
}

function heading(page: Page, title: string) {
  return page.locator(".section-heading-bar", { hasText: title });
}

async function expandSection(page: Page, title: string) {
  const button = heading(page, title);
  if ((await button.getAttribute("aria-expanded")) !== "true") {
    await button.click();
  }
  await expect(button).toHaveAttribute("aria-expanded", "true");
}

test.describe("lavallet.net regression", () => {
  test("boots the production build with no console errors or page exceptions", async ({ page }) => {
    const errors = collectPageErrors(page);
    await page.goto("/");
    await expect(page).toHaveTitle("Jack Lavallet · Enterprise Architect · Technical Leader · Microsoft Certified in AI");
    const jsonLd = await page.locator('script[type="application/ld+json"]').evaluate((node) => node.textContent ?? "");
    expect(jsonLd).toContain('"jobTitle": "Enterprise Architect · Technical Leader · Microsoft Certified in AI"');
    await expect(page.getByRole("heading", { name: "Jack Lavallet" })).toBeVisible();
    await expect(
      page.getByText("Enterprise Architect · Technical Leader · Microsoft Certified in AI · C#, Python, .NET & Azure Cloud"),
    ).toBeVisible();
    await expect(page.getByText("01 — Trends")).toBeVisible();
    await expect(page.getByText("02 — Work")).toBeVisible();
    await expect(page.getByText("03 — Architecture")).toBeVisible();
    await expect(page.getByRole("heading", { name: "Website Insights" })).toBeVisible();
    await expect(page.getByText("04 — Insights")).toBeVisible();
    await expect(page.getByText("05 — About")).toBeVisible();
    await expect(page.getByRole("navigation", { name: "Primary" }).getByRole("link")).toHaveText([
      "Trends",
      "Work",
      "Architecture",
      "Insights",
      "About",
    ]);
    await expandSection(page, "AI & developer trends");
    await expect(page.locator("#trends").getByText(/Last updated/i)).toBeVisible();
    expect(errors).toEqual([]);
  });

  test("floats the Runtime panel beside the hero copy on desktop and stacks it on mobile", async ({ page }) => {
    const errors = collectPageErrors(page);

    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto("/");
    const firstParagraph = page.locator("#top p.text-muted").first();
    const runtime = page.getByRole("complementary", { name: "Platform snapshot" });
    await expect(firstParagraph).toBeVisible();
    await expect(runtime).toBeVisible();
    await expect(runtime).toContainText("trends.json · every 12h");
    await expect(runtime).toContainText("insights.json · every 24h");

    const desktop = await page.evaluate(() => {
      const subtitle = document.querySelector("#top .hero-subtitle");
      const paragraph = document.querySelector("#top p.text-muted");
      const panel = document.querySelector('aside[aria-label="Platform snapshot"]');
      const buttons = document.querySelector("#top .hero-actions");
      const name = document.querySelector("#top h1");
      if (!subtitle || !paragraph || !panel || !buttons || !name) {
        throw new Error("Hero alignment targets are missing");
      }
      const subtitleBox = subtitle.getBoundingClientRect();
      const panelBox = panel.getBoundingClientRect();
      return {
        subtitleWidth: subtitleBox.width,
        subtitleHeight: subtitleBox.height,
        subtitleLineHeight: Number.parseFloat(getComputedStyle(subtitle).lineHeight),
        heroWidth: document.querySelector("#top")!.getBoundingClientRect().width - 40,
        paragraphTop: paragraph.getBoundingClientRect().top,
        panelTop: panelBox.top,
        panelLeft: panelBox.left,
        panelBottom: panelBox.bottom,
        nameTop: name.getBoundingClientRect().top,
        buttonsTop: buttons.getBoundingClientRect().top,
        floatValue: getComputedStyle(panel).float,
      };
    });
    expect(desktop.floatValue).toBe("right");
    expect(desktop.subtitleWidth).toBeGreaterThan(desktop.heroWidth - 2);
    expect(desktop.subtitleHeight).toBeLessThanOrEqual(desktop.subtitleLineHeight + 2);
    expect(Math.abs(desktop.panelTop - desktop.paragraphTop)).toBeLessThanOrEqual(2);
    expect(desktop.panelTop).toBeGreaterThan(desktop.nameTop + 40);
    expect(desktop.buttonsTop).toBeGreaterThanOrEqual(desktop.panelBottom - 1);

    await page.setViewportSize({ width: 390, height: 844 });
    const mobile = await page.evaluate(() => {
      const paragraph = document.querySelector("#top p.text-muted");
      const panel = document.querySelector('aside[aria-label="Platform snapshot"]');
      const buttons = document.querySelector("#top .btn");
      if (!paragraph || !panel || !buttons) throw new Error("Hero alignment targets are missing");
      return {
        paragraphTop: paragraph.getBoundingClientRect().top,
        panelTop: panel.getBoundingClientRect().top,
        buttonsBottom: buttons.getBoundingClientRect().bottom,
        panelLeft: panel.getBoundingClientRect().left,
        paragraphLeft: paragraph.getBoundingClientRect().left,
        floatValue: getComputedStyle(panel).float,
      };
    });
    expect(mobile.floatValue).toBe("none");
    expect(mobile.panelTop).toBeGreaterThan(mobile.buttonsBottom);
    expect(Math.abs(mobile.panelLeft - mobile.paragraphLeft)).toBeLessThanOrEqual(1);
    expect(mobile.panelTop).toBeGreaterThan(mobile.paragraphTop);
    expect(errors).toEqual([]);
  });

  test("keeps Website Insights visible with zeros when a snapshot has no reportable traffic", async ({ page }) => {
    const errors = collectPageErrors(page);
    await page.route("**/data/insights.json", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(placeholderInsights),
      });
    });
    await page.goto("/");
    await expect(page.getByRole("heading", { name: "Website Insights" })).toBeVisible();
    await expect(page.getByRole("navigation", { name: "Primary" }).getByRole("link", { name: "Insights" })).toBeVisible();
    await expect(page.locator("#top").getByRole("link", { name: "Insights" })).toBeVisible();
    await expect(page.getByText("04 — Insights")).toBeVisible();
    await expect(page.getByText("05 — About")).toBeVisible();
    await page.getByRole("navigation", { name: "Primary" }).getByRole("link", { name: "Insights" }).click();
    await expect(page.locator("#insights-period-panel").getByText("0", { exact: true })).toHaveCount(3);
    await expect(page.getByRole("heading", { name: "Page views" })).toHaveCount(0);
    await expect(page.getByRole("heading", { name: "Top clicks" })).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test("shows Website Insights from a labeled fixture and switches visible periods", async ({ page }) => {
    const errors = collectPageErrors(page);
    await page.route("**/data/insights.json", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(fixtureInsights),
      });
    });
    await page.goto("/");

    await expect(page.getByRole("navigation", { name: "Primary" }).getByRole("link", { name: "Insights" })).toBeVisible();
    await page.getByRole("navigation", { name: "Primary" }).getByRole("link", { name: "Insights" }).click();
    await expect(heading(page, "Website Insights")).toHaveAttribute("aria-expanded", "true");
    await expect(page.getByText("04 — Insights")).toBeVisible();
    await expect(page.getByText("05 — About")).toBeVisible();
    const insightsBox = await page.locator("#insights").boundingBox();
    const aboutBox = await page.locator("#about").boundingBox();
    expect(insightsBox && aboutBox && insightsBox.y < aboutBox.y).toBeTruthy();
    await expect(page.getByRole("tab", { name: /Weekly/i })).toHaveAttribute("aria-selected", "true");
    await expect(page.getByRole("tab", { name: /Yearly/i })).toBeVisible();
    await expect(page.getByText("42", { exact: true })).toBeVisible();

    await expect(page.getByRole("heading", { name: "Top pages" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Top clicks" })).toBeVisible();
    await expect(page.getByRole("list", { name: "Top clicks" }).getByText("/clicks/meal-planner/demo: 0")).toBeVisible();

    await page.getByRole("tab", { name: /Monthly/i }).click();
    await expect(page.getByRole("tab", { name: /Monthly/i })).toHaveAttribute("aria-selected", "true");
    await expect(page.getByText("80", { exact: true })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Top pages" })).toHaveCount(0);
    await expect(page.getByRole("list", { name: "Top clicks" }).getByText("/clicks/sports-tracker/repo: 0")).toBeVisible();

    await page.getByRole("tab", { name: /Yearly/i }).click();
    await expect(page.getByRole("tab", { name: /Yearly/i })).toHaveAttribute("aria-selected", "true");
    await expect(page.locator("#insights-period-panel").getByText("0", { exact: true })).toHaveCount(3);
    await expect(page.getByRole("heading", { name: "Page views" })).toHaveCount(0);
    await expect(page.getByRole("heading", { name: "Top clicks" })).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test("scrolls an expanded section header below the sticky bar and does not paint a full-width rule", async ({
    page,
  }) => {
    const errors = collectPageErrors(page);
    await page.goto("/");

    const trendsButton = heading(page, "AI & developer trends");
    const workButton = heading(page, "Project showcase");
    const trendsHeading = page.locator("#trends-heading");
    const workHeading = page.locator("#work-heading");

    await trendsButton.click();
    await expect(trendsButton).toHaveAttribute("aria-expanded", "true");
    await expect
      .poll(async () => {
        const headerBottom = await page.locator("header").evaluate((el) => el.getBoundingClientRect().bottom);
        const headingTop = await trendsHeading.evaluate((el) => el.getBoundingClientRect().top);
        return headingTop - headerBottom;
      })
      .toBeGreaterThanOrEqual(4);
    await expect
      .poll(async () => trendsHeading.evaluate((el) => el.getBoundingClientRect().top))
      .toBeLessThan(120);
    await expect(page.locator("#work")).toHaveCSS("border-top-color", "rgba(0, 0, 0, 0)");

    await trendsButton.click();
    await expect(trendsButton).toHaveAttribute("aria-expanded", "false");
    await expect(page.locator("#trends-section-panel")).toHaveCSS("grid-template-rows", "0px");

    await workButton.click();
    await expect(workButton).toHaveAttribute("aria-expanded", "true");
    await expect
      .poll(async () => {
        const headerBottom = await page.locator("header").evaluate((el) => el.getBoundingClientRect().bottom);
        const headingTop = await workHeading.evaluate((el) => el.getBoundingClientRect().top);
        return headingTop - headerBottom;
      })
      .toBeGreaterThanOrEqual(4);
    await expect(page.locator("#work")).toHaveCSS("border-top-color", "rgba(0, 0, 0, 0)");
    await expect(page.locator("#platform")).toHaveCSS("border-top-color", "rgba(0, 0, 0, 0)");

    expect(errors).toEqual([]);
  });

  test("positions an expanded Insights header below the sticky bar on desktop and mobile", async ({ page }) => {
    const errors = collectPageErrors(page);

    for (const viewport of [
      { width: 1280, height: 900 },
      { width: 390, height: 844 },
    ]) {
      await page.setViewportSize(viewport);
      await page.goto("/");
      const insightsButton = heading(page, "Website Insights");
      await insightsButton.click();
      await expect(insightsButton).toHaveAttribute("aria-expanded", "true");
      await expect
        .poll(async () => {
          const headerBottom = await page.locator("header").evaluate((el) => el.getBoundingClientRect().bottom);
          const headingTop = await page.locator("#insights-heading").evaluate((el) => el.getBoundingClientRect().top);
          return headingTop - headerBottom;
        })
        .toBeGreaterThanOrEqual(4);
      await expect
        .poll(async () => {
          const headerBottom = await page.locator("header").evaluate((el) => el.getBoundingClientRect().bottom);
          const headingTop = await page.locator("#insights-heading").evaluate((el) => el.getBoundingClientRect().top);
          return headingTop - headerBottom;
        })
        .toBeLessThan(28);
    }

    expect(errors).toEqual([]);
  });

  test("keeps the four main sections collapsed by default and expands each heading", async ({ page }) => {
    const errors = collectPageErrors(page);
    await page.goto("/");

    for (const section of SECTION_HEADINGS) {
      const button = heading(page, section.title);
      await expect(button).toHaveAttribute("aria-expanded", "false");
      await expect(page.locator(`#${section.id}-section-panel`)).toHaveAttribute("aria-hidden", "true");
      await expect(page.locator(`#${section.id}-section-panel`)).not.toBeEmpty();
    }

    for (const section of SECTION_HEADINGS) {
      await expandSection(page, section.title);
      await expect(page.locator(`#${section.id}-section-panel`)).toHaveAttribute("aria-hidden", "false");
      await heading(page, section.title).click();
      await expect(heading(page, section.title)).toHaveAttribute("aria-expanded", "false");
    }

    expect(errors).toEqual([]);
  });

  test("auto-expands sections from navbar and hero jump links", async ({ page }) => {
    const errors = collectPageErrors(page);
    await page.goto("/");

    await page.getByRole("navigation", { name: "Primary" }).getByRole("link", { name: "Work" }).click();
    await expect(heading(page, "Project showcase")).toHaveAttribute("aria-expanded", "true");
    await expect(page).toHaveURL(/#work$/);

    await page.locator("#top").getByRole("link", { name: "Trends" }).click();
    await expect(heading(page, "AI & developer trends")).toHaveAttribute("aria-expanded", "true");
    await expect(page).toHaveURL(/#trends$/);

    await page.getByRole("navigation", { name: "Primary" }).getByRole("link", { name: "Architecture" }).click();
    await expect(heading(page, "How lavallet.net is put together")).toHaveAttribute("aria-expanded", "true");

    await page.getByRole("navigation", { name: "Primary" }).getByRole("link", { name: "About" }).click();
    await expect(heading(page, "About & credentials")).toHaveAttribute("aria-expanded", "true");

    await page.locator("#top").getByRole("link", { name: "Work" }).click();
    await expect(heading(page, "Project showcase")).toHaveAttribute("aria-expanded", "true");
    await expect(page.locator("#top a.btn")).toHaveText([
      "Trends",
      "Work",
      "Architecture",
      "Insights",
      "About",
      "GitHub",
      "LinkedIn",
    ]);
    const githubPill = page.locator("#top").getByRole("link", { name: "GitHub (opens in a new tab)" });
    const linkedinPill = page.locator("#top").getByRole("link", { name: "LinkedIn (opens in a new tab)" });
    await expect(githubPill).toHaveClass(/btn-solid/);
    await expect(linkedinPill).toHaveClass(/btn-solid/);
    await expect(githubPill).toHaveAttribute("target", "_blank");
    await expect(linkedinPill).toHaveAttribute("target", "_blank");
    await expect(githubPill).toHaveAttribute("rel", "noopener noreferrer");
    await expect(linkedinPill).toHaveAttribute("rel", "noopener noreferrer");
    await expect(linkedinPill).toHaveAttribute("href", "https://www.linkedin.com/in/jlavallet/");

    expect(errors).toEqual([]);
  });

  test("steps through the AI Trends carousel and toggles auto-advance", async ({ page }) => {
    const errors = collectPageErrors(page);
    await page.goto("/");
    await expandSection(page, "AI & developer trends");

    const carousel = page.getByRole("region", { name: /Fortune 500 Microsoft AI/i });
    await expect(carousel).toBeVisible();
    await expect(page.getByText("Slide 1 of 6")).toBeVisible();
    await expect(page.getByRole("tablist", { name: "Chart slides" }).getByRole("tab")).toHaveCount(6);
    await page.waitForTimeout(400);
    await expect(page.getByText("Slide 1 of 6")).toBeVisible();
    await page.getByRole("button", { name: "Pause auto-advance" }).click();
    await expect(page.getByRole("button", { name: "Play auto-advance" })).toBeVisible();
    await expect(page.getByText("Slide 1 of 6")).toBeVisible();

    await page.getByRole("button", { name: "Next chart" }).click();
    await expect(page.getByText("Slide 2 of 6")).toBeVisible();
    await expect(page.getByRole("heading", { name: /Urgency Gap/i })).toBeVisible();

    await page.getByRole("button", { name: "Previous chart" }).click();
    await expect(page.getByText("Slide 1 of 6")).toBeVisible();

    const play = page.getByRole("button", { name: "Play auto-advance" });
    await expect(play).toHaveAttribute("aria-pressed", "false");
    await play.click();
    await expect(page.getByRole("button", { name: "Pause auto-advance" })).toHaveAttribute("aria-pressed", "true");

    expect(errors).toEqual([]);
  });

  test("keeps filled buttons quieter than pure white or black in both themes", async ({ page }) => {
    const errors = collectPageErrors(page);
    await page.goto("/");
    await expandSection(page, "Project showcase");

    const filled = page.locator("#top").getByRole("link", { name: "GitHub (opens in a new tab)" });
    const outlined = page.locator("#top").getByRole("link", { name: "Trends", exact: true });
    const architecture = page.locator("#work").getByRole("button", { name: "Architecture" }).first();
    const headerGithub = page.locator("header").getByRole("link", { name: "GitHub", exact: true });

    const rgb = (value: string) => {
      const match = value.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
      expect(match).not.toBeNull();
      return [Number(match![1]), Number(match![2]), Number(match![3])] as const;
    };
    const luminance = ([r, g, b]: readonly [number, number, number]) => {
      const channel = (value: number) => {
        const scaled = value / 255;
        return scaled <= 0.04045 ? scaled / 12.92 : ((scaled + 0.055) / 1.055) ** 2.4;
      };
      return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
    };
    const contrast = (a: readonly [number, number, number], b: readonly [number, number, number]) => {
      const lighter = Math.max(luminance(a), luminance(b));
      const darker = Math.min(luminance(a), luminance(b));
      return (lighter + 0.05) / (darker + 0.05);
    };
    const colorsOf = async (locator: ReturnType<Page["locator"]>) => {
      const styles = await locator.evaluate((el) => {
        const computed = getComputedStyle(el);
        return { background: computed.backgroundColor, color: computed.color };
      });
      return { background: rgb(styles.background), color: rgb(styles.color) };
    };

    const expectQuietFill = async (theme: "dark" | "light") => {
      const expectedFill = theme === "dark" ? ([184, 194, 206] as const) : ([62, 72, 86] as const);
      const expectedLabel = theme === "dark" ? ([18, 23, 34] as const) : ([245, 241, 233] as const);

      await expect.poll(async () => (await colorsOf(filled)).background).toEqual([...expectedFill]);
      await expect.poll(async () => (await colorsOf(architecture)).background).toEqual([...expectedFill]);

      const filledColors = await colorsOf(filled);
      const architectureColors = await colorsOf(architecture);
      const outlinedColors = await colorsOf(outlined);
      const headerColors = await colorsOf(headerGithub);

      expect(filledColors.background).toEqual(architectureColors.background);
      expect(filledColors.color).toEqual(architectureColors.color);
      expect(filledColors.color).toEqual([...expectedLabel]);
      expect(contrast(filledColors.background, filledColors.color)).toBeGreaterThanOrEqual(4.5);
      expect(filledColors.background).not.toEqual(outlinedColors.background);
      expect(headerColors.background).toEqual(outlinedColors.background);

      if (theme === "dark") {
        expect(luminance(filledColors.background)).toBeLessThan(0.8);
        expect(luminance(filledColors.background)).toBeGreaterThan(luminance(outlinedColors.background));
      } else {
        expect(luminance(filledColors.background)).toBeGreaterThan(0.03);
        expect(luminance(filledColors.background)).toBeLessThan(luminance(outlinedColors.background));
      }
    };

    await expect.poll(() => page.evaluate(() => document.documentElement.classList.contains("dark"))).toBe(true);
    await expectQuietFill("dark");

    await page.getByRole("button", { name: "Switch to light theme" }).click();
    await expect.poll(() => page.evaluate(() => document.documentElement.classList.contains("light"))).toBe(true);
    await expectQuietFill("light");

    expect(errors).toEqual([]);
  });

  test("toggles light and dark theme and persists the preference", async ({ page }) => {
    const errors = collectPageErrors(page);
    await page.goto("/");

    await expect(page.locator("html")).toHaveClass(/dark/);
    await page.getByRole("button", { name: "Switch to light theme" }).click();
    await expect(page.locator("html")).toHaveClass(/light/);
    await expect.poll(() => page.evaluate(() => localStorage.getItem("lavallet-theme"))).toBe("light");

    await page.reload();
    await expect(page.locator("html")).toHaveClass(/light/);
    await page.getByRole("button", { name: "Switch to dark theme" }).click();
    await expect(page.locator("html")).toHaveClass(/dark/);

    expect(errors).toEqual([]);
  });

  test("swaps the fixed page backdrop with the theme", async ({ page }) => {
    const errors = collectPageErrors(page);
    await page.goto("/");

    const backdrop = () =>
      page.evaluate(() => {
        const style = getComputedStyle(document.body, "::before");
        return {
          image: style.backgroundImage,
          position: style.position,
          size: style.backgroundSize,
        };
      });

    await expect(page.locator("html")).toHaveClass(/dark/);
    await expect.poll(async () => (await backdrop()).image).toContain("background-nebula.png");
    await expect.poll(async () => (await backdrop()).position).toBe("fixed");
    await expect.poll(async () => (await backdrop()).size).toBe("cover");

    await page.getByRole("button", { name: "Switch to light theme" }).click();
    await expect(page.locator("html")).toHaveClass(/light/);
    await expect.poll(async () => (await backdrop()).image).toMatch(/background-light-diagram/);
    await expect.poll(async () => (await backdrop()).position).toBe("fixed");
    await expect.poll(async () => (await backdrop()).size).toBe("cover");

    await page.getByRole("button", { name: "Switch to dark theme" }).click();
    await expect.poll(async () => (await backdrop()).image).toContain("background-nebula.png");
    await expect.poll(async () => (await backdrop()).position).toBe("fixed");

    expect(errors).toEqual([]);
  });

  test("exposes well-formed credential links and internal anchors", async ({ page }) => {
    const errors = collectPageErrors(page);
    await page.goto("/");

    const hero = page.locator("#top");
    for (const credential of CREDENTIALS) {
      const link = hero.getByRole("link", { name: new RegExp(`^${credential.id}`) });
      await expect(link).toHaveAttribute("href", credential.href);
      await expect(link).toHaveAttribute("target", "_blank");
      await expect(link).toHaveAttribute("rel", /noopener/);
    }

    await expect(hero.getByText("In progress")).toBeVisible();
    await expect(hero.getByText("In progress")).toHaveClass(/chip-progress/);
    await expect(hero).not.toContainText("[in progress]");

    await expandSection(page, "About & credentials");
    await expect(page.locator("#about")).not.toContainText("Bio placeholder.");
    await expect(page.locator("#about p.text-lg.text-muted")).toHaveText([
      "I grew up between two influences: a mechanical engineer father and a teacher mother. I spent countless days in my dad's shop learning how things work, how to fix them, and how to picture a solution before starting. I started college in architecture, but a spinal cord injury at 18 changed my path. I rebuilt my life, switched to computer engineering, and got to watch the World Wide Web be born. I built my career on it, and AI will be the next paradigm shift I get to be part of. It's an exciting time.",
      "People I've worked with would tell you I'm happiest learning something new and then helping others put it to work. I love to teach, collaborate, and encourage, and I try to lead by example. I'm quick to spot the edge cases and unhappy paths, but I don't let them stall a good solution. I try to live by the golden rule. I believe that respect is earned, that you give it to get it, and that you lead from the front.",
      "Outside of work, I'm a husband, a dad of four, and a grandfather of one; watching my family grow humbles me. My oldest is about to graduate as a third-generation Auburn engineering major, and her siblings are headed toward nursing, the Air Force, and the finish line at the next cross-country meet. I'm an Auburn football season ticket holder (basketball tickets are still on the wish list), and I've spent plenty of time on 3D printing, CAD/CAM, camping, and travel. My Christian faith has carried me, especially through rebuilding after my injury – it led me to teach an adult Bible study for more than ten years – and I lean on it now in this season of health recovery and career transition.",
    ]);
    await expect(page.locator("#about").getByRole("heading", { level: 3, name: "Professional Certifications" })).toBeVisible();
    await expect(page.locator("#about")).toContainText("Microsoft Certified: Azure AI Fundamentals");
    await expect(page.locator("#about")).toContainText("Microsoft Certified: Azure AI Apps and Agents Developer Associate");
    await expect(page.locator("#about")).toContainText("Microsoft Certified: Multi-Agent AI Solutions Expert");
    await expect(page.locator("#about").getByText("In progress")).toBeVisible();
    await expect(page.locator("#about").getByText("In progress")).toHaveClass(/chip-progress/);
    await expect(page.locator("#about")).not.toContainText("[in progress]");
    await expect(page.locator("#about").getByText("Certification placeholder")).toHaveCount(0);
    await expect(page.locator("#about").locator("ul.list-disc > li")).toHaveText([
      /Microsoft Certified: Multi-Agent AI Solutions Expert[\s\S]*In progress/,
      /Microsoft Certified: Azure AI Apps and Agents Developer Associate/,
      /Microsoft Certified: Azure AI Fundamentals/,
      /Google AI Essentials/,
      /Python for \.NET Developers/,
      /Other IT related or legacy certifications/,
    ]);
    for (const credential of CREDENTIALS) {
      const link = page.locator("#about").getByRole("link", { name: new RegExp(credential.name) });
      await expect(link).toHaveAttribute("href", credential.href);
    }
    for (const credential of OTHER_CREDENTIALS) {
      const link = page.locator("#about").getByRole("link", { name: credential.name });
      await expect(link).toHaveAttribute("href", credential.href);
      await expect(link).toHaveAttribute("target", "_blank");
      await expect(link).toHaveAttribute("rel", /noopener/);
    }
    await expect(page.locator("#about")).not.toContainText("Enterprise architect and Microsoft certified AI developer.");

    const anchors = page.locator('a[href^="#"]');
    const count = await anchors.count();
    expect(count).toBeGreaterThan(0);

    for (let index = 0; index < count; index += 1) {
      const href = await anchors.nth(index).getAttribute("href");
      expect(href).toMatch(/^#[A-Za-z][\w-]*$/);
      const id = href!.slice(1);
      await expect(page.locator(`#${id}`)).toHaveCount(1);
    }

    expect(errors).toEqual([]);
  });

  test("breathes live demo buttons and leaves coming-soon demos still", async ({ page, browser }) => {
    const errors = collectPageErrors(page);
    await page.goto("/");
    await expandSection(page, "Project showcase");

    const liveDemo = page.locator("#work").getByRole("link", { name: "Live Demo" });
    await expect(liveDemo).toHaveClass(/btn-breathe/);
    await expect
      .poll(async () =>
        liveDemo.evaluate((el) => {
          const style = getComputedStyle(el);
          return {
            name: style.animationName,
            playState: style.animationPlayState,
            duration: style.animationDuration,
          };
        }),
      )
      .toEqual({ name: "btn-breathe", playState: "running", duration: "3s" });

    const comingSoon = page.locator("#work").getByRole("button", { name: "Live Demo · Coming soon" });
    await expect(comingSoon).toHaveCount(3);
    for (let index = 0; index < 3; index += 1) {
      const button = comingSoon.nth(index);
      await expect(button).not.toHaveClass(/btn-breathe/);
      await expect(button).toHaveCSS("animation-name", "none");
    }

    const reduced = await browser.newContext({ reducedMotion: "reduce", baseURL: page.url() });
    const reducedPage = await reduced.newPage();
    await reducedPage.goto("/");
    await expandSection(reducedPage, "Project showcase");
    const reducedLive = reducedPage.locator("#work").getByRole("link", { name: "Live Demo" });
    await expect(reducedLive).toHaveClass(/btn-breathe/);
    await expect(reducedLive).toHaveCSS("animation-name", "none");
    await reduced.close();

    expect(errors).toEqual([]);
  });
});
