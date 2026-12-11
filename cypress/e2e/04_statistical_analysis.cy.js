describe("RocketMind — Page 3: Statistical Analysis", () => {
  beforeEach(() => {
    cy.visit("/#analysis");
  });

  it("displays the paired evaluation results table with canonical metrics", () => {
    cy.get("#view-analysis .data-table tbody tr").should("have.length", 3);

    // C1 - Baseline
    cy.get("#view-analysis .data-table tbody tr").eq(0).within(() => {
      cy.get("strong").should("have.text", "C1 − Baseline");
      cy.get("td").eq(1).should("contain.text", "+74.99");
      cy.get("td").eq(2).should("contain.text", "+52.45");
      cy.get("td").eq(3).should("have.text", "94%");
      cy.get("td").eq(4).should("have.text", "6%");
      cy.get("td").eq(5).should("have.text", "[+55.26, +95.62]");
    });

    // D1 - Baseline
    cy.get("#view-analysis .data-table tbody tr").eq(1).within(() => {
      cy.get("strong").should("have.text", "D1 − Baseline");
      cy.get("td").eq(1).should("contain.text", "-20.87");
      cy.get("td").eq(2).should("contain.text", "-32.78");
      cy.get("td").eq(3).should("have.text", "19%");
      cy.get("td").eq(4).should("have.text", "81%");
      cy.get("td").eq(5).should("have.text", "[−38.76, −2.65]");
    });

    // D2 - Baseline
    cy.get("#view-analysis .data-table tbody tr").eq(2).within(() => {
      cy.get("strong").should("have.text", "D2 − Baseline");
      cy.get("td").eq(1).should("contain.text", "+38.79");
      cy.get("td").eq(2).should("contain.text", "+22.31");
      cy.get("td").eq(3).should("have.text", "79%");
      cy.get("td").eq(4).should("have.text", "21%");
      cy.get("td").eq(5).should("have.text", "[+18.67, +59.47]");
    });
  });

  it("renders per-seed win rates chart", () => {
    cy.get('#view-analysis .chart-wrapper[aria-label="Win Rate vs Baseline comparison chart"]').should("be.visible");
  });

  it("renders bootstrap 95% confidence interval forest plot with zero reference line", () => {
    const forestPlot = cy.get('#view-analysis .chart-wrapper[aria-label="Bootstrap 95% Confidence Interval Forest Plot"]');
    forestPlot.should("be.visible");
    forestPlot.within(() => {
      cy.get("svg.chart-svg").should("be.visible");
      cy.get(".ci-plot-row").should("have.length", 3);
      cy.get(".forest-plot-legend").should("contain.text", "Zero Reference (No Difference)");
    });
  });

  it("prominently displays the critical single-training-seed limitation callout", () => {
    cy.get(".callout.critical")
      .should("be.visible")
      .and("contain.text", "Each policy was trained using one recorded training seed (42). The evaluation confidence intervals do not quantify variation across independently trained models.");
  });

  it("explains the paired bootstrap procedure", () => {
    cy.get(".prose-columns")
      .should("contain.text", "LunarLander-v3")
      .and("contain.text", "identical deterministic seed array (10000–10099)")
      .and("contain.text", "non-parametric percentile bootstrap");
  });
});
