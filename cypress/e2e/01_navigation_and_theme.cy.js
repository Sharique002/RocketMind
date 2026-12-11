describe("RocketMind — Navigation, Routing & Theme Switcher", () => {
  beforeEach(() => {
    cy.visit("/");
  });

  it("loads the page with correct title and research branding", () => {
    cy.title().should("contain", "RocketMind");
    cy.title().should("contain", "Reinforcement Learning Research Platform");
    cy.get(".brand").should("be.visible");
    cy.get(".brand strong").should("have.text", "RocketMind");
    cy.get(".brand small").should("contain", "RL Research Platform");
  });

  it("defaults to dark-first scientific theme and toggles to light mode", () => {
    // Should default to dark theme
    cy.get("html").should("have.attr", "data-theme", "dark");
    cy.get("#theme-toggle").should("be.visible").and("have.attr", "aria-label", "Switch to light theme");

    // Click theme toggle -> switch to light
    cy.get("#theme-toggle").click();
    cy.get("html").should("have.attr", "data-theme", "light");
    cy.get("#theme-toggle").should("have.attr", "aria-label", "Switch to dark research theme");

    // Verify localStorage persistence
    cy.window().then((win) => {
      expect(win.localStorage.getItem("rocketmind-theme")).to.equal("light");
    });

    // Click again -> switch back to dark
    cy.get("#theme-toggle").click();
    cy.get("html").should("have.attr", "data-theme", "dark");
    cy.window().then((win) => {
      expect(win.localStorage.getItem("rocketmind-theme")).to.equal("dark");
    });
  });

  it("navigates through all primary routes using header navigation", () => {
    const routes = [
      { name: "Overview", hash: "#overview", viewId: "#view-overview" },
      { name: "Flight Replay", hash: "#replay", viewId: "#view-replay" },
      { name: "Experiments", hash: "#experiments", viewId: "#view-experiments" },
      { name: "Statistical Analysis", hash: "#analysis", viewId: "#view-analysis" },
      { name: "Behavior", hash: "#behavior", viewId: "#view-behavior" },
      { name: "Methodology", hash: "#methodology", viewId: "#view-methodology" }
    ];

    routes.forEach((route) => {
      cy.get(`.main-nav a[href="${route.hash}"]`).click();
      cy.url().should("include", route.hash);
      cy.get(`.main-nav a[href="${route.hash}"]`)
        .should("have.class", "active")
        .and("have.attr", "aria-current", "page");
      cy.get(route.viewId).should("be.visible");
    });
  });

  it("supports direct hash navigation and back/forward browser history", () => {
    cy.visit("/#experiments");
    cy.get("#view-experiments").should("be.visible");
    cy.get('.main-nav a[href="#experiments"]').should("have.class", "active");

    cy.visit("/#analysis");
    cy.get("#view-analysis").should("be.visible");
    cy.get('.main-nav a[href="#analysis"]').should("have.class", "active");

    cy.go("back");
    cy.url().should("include", "#experiments");
    cy.get("#view-experiments").should("be.visible");

    cy.go("forward");
    cy.url().should("include", "#analysis");
    cy.get("#view-analysis").should("be.visible");
  });

  it("has accessible skip link targeting main container", () => {
    cy.get(".skip-link").should("have.attr", "href", "#app");
    cy.get("#app").should("have.attr", "role", "main");
  });

  it("footer links properly route to methodology and top-level pages", () => {
    cy.get(".site-footer").scrollIntoView();
    cy.get('.footer-links a[href="#methodology"]').click();
    cy.url().should("include", "#methodology");
    cy.get("#view-methodology").should("be.visible");
  });
});
