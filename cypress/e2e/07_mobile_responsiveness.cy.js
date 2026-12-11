describe("RocketMind — Mobile Responsiveness & Navigation Drawer", () => {
  beforeEach(() => {
    cy.viewport(390, 844);
    cy.visit("/#overview");
  });

  it("displays hamburger button and toggles navigation drawer on mobile", () => {
    // Menu button should be visible on mobile
    cy.get(".menu-button").should("be.visible").and("have.attr", "aria-expanded", "false");
    cy.get(".main-nav").should("not.be.visible");

    // Click hamburger button to open drawer
    cy.get(".menu-button").click();
    cy.get(".menu-button").should("have.attr", "aria-expanded", "true");
    cy.get(".main-nav").should("be.visible").and("have.class", "open");

    // Click a link inside the drawer -> navigates and closes drawer
    cy.get('.main-nav a[href="#experiments"]').click();
    cy.url().should("include", "#experiments");
    cy.get("#view-experiments").should("be.visible");
    cy.get(".menu-button").should("have.attr", "aria-expanded", "false");
    cy.get(".main-nav").should("not.be.visible");
  });

  it("toggles visual theme properly on mobile viewport", () => {
    cy.get("#theme-toggle").should("be.visible").click();
    cy.get("html").should("have.attr", "data-theme", "light");

    cy.get("#theme-toggle").click();
    cy.get("html").should("have.attr", "data-theme", "dark");
  });

  it("does not exhibit horizontal scroll overflow on mobile width", () => {
    const routes = ["#overview", "#experiments", "#analysis", "#behavior", "#methodology"];

    routes.forEach((route) => {
      cy.visit(`/${route}`);
      cy.window().then((win) => {
        const overflowing = [];
        win.document.querySelectorAll("*").forEach((el) => {
          if (el.offsetWidth > win.innerWidth) {
            overflowing.push(`${el.tagName}.${el.className} [w=${el.offsetWidth}]`);
          }
        });
        if (overflowing.length > 0) {
          cy.log("Overflowing on " + route + ": " + overflowing.slice(0, 5).join(", "));
        }
        const docWidth = win.document.documentElement.scrollWidth;
        const viewWidth = win.innerWidth;
        expect(docWidth, `scrollWidth (${docWidth}) <= innerWidth (${viewWidth}) on ${route}`).to.be.at.most(viewWidth + 5);
      });
    });
  });
});
