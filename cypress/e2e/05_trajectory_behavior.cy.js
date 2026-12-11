describe("RocketMind — Page 4: Trajectory and Behavior Analysis", () => {
  beforeEach(() => {
    cy.visit("/#behavior");
  });

  it("displays the critical diagnostic caveat regarding contact heuristics", () => {
    cy.get(".callout.warning")
      .should("be.visible")
      .and("contain.text", "Critical Diagnostic Caveat: Historical Contact Heuristic")
      .and("contain.text", "both legs were not simultaneously in contact")
      .and("contain.text", "Airborne-hover proxy (historical contact heuristic)");
  });

  it("renders the 6 recorded trajectory diagnostic metrics in the table", () => {
    cy.get("#view-behavior .data-table").first().find("tbody tr").should("have.length", 6);

    const expectedMetrics = [
      { label: "Mean episode length", base: "428.4", c1: "324.4", d1: "664.7", d2: "412.9" },
      { label: "Steps satisfying hover conditions", base: "18.06", c1: "14.00", d1: "25.16", d2: "18.51" },
      { label: "Airborne-hover proxy (historical contact heuristic)", base: "10.05", c1: "2.54", d1: "18.96", d2: "8.60" },
      { label: "Mean longest airborne-hover proxy run", base: "14.4", c1: "6.6", d1: "32.6", d2: "21.8" },
      { label: "Maximum observed run", base: "88.0", c1: "78.0", d1: "317.0", d2: "732.0" },
      { label: "Time-limit episodes", base: "4.0", c1: "1.0", d1: "7.0", d2: "6.0" }
    ];

    expectedMetrics.forEach((m, idx) => {
      cy.get("#view-behavior .data-table").first().find("tbody tr").eq(idx).within(() => {
        cy.get("strong").should("contain.text", m.label);
        cy.get("td").eq(2).should("contain.text", m.base);
        cy.get("td").eq(3).should("contain.text", m.c1);
        cy.get("td").eq(4).should("contain.text", m.d1);
        cy.get("td").eq(5).should("contain.text", m.d2);
      });
    });
  });

  it("renders the comparative diagnostics grouped SVG chart", () => {
    cy.get('#view-behavior .chart-wrapper[aria-label="Trajectory Diagnostics Comparative Chart"]').should("be.visible");
  });

  it("displays the D2 seed-10000 case study audit panel with step composition", () => {
    cy.get(".case-study-panel").within(() => {
      cy.get("h3").should("contain.text", "Case Study: D2 Policy · Evaluation Seed 10000");
      cy.get(".case-metric-box").eq(0).should("contain.text", "1000 steps");
      cy.get(".case-metric-box").eq(1).should("contain.text", "93.947");
      cy.get(".case-metric-box").eq(2).should("contain.text", "789 steps"); // One-leg contact
      cy.get(".case-metric-box").eq(3).should("contain.text", "211 steps"); // Zero-leg contact
      cy.get(".case-metric-box").eq(4).should("contain.text", "0 steps");   // Two-leg contact
      cy.get(".case-metric-box").eq(5).should("contain.text", "749 steps"); // Low-motion one-leg

      // Step composition bar
      cy.get(".composition-bar").should("be.visible");
      cy.get(".segment-one").should("contain.text", "789 steps (78.9%)");
      cy.get(".segment-zero").should("contain.text", "211 steps (21.1%)");

      // Final state
      cy.get(".callout.neutral").should("contain.text", "Truncated at the 1,000-step time limit; not terminated.");
    });
  });

  it("displays the prolonged single-leg contact prevalence table", () => {
    const expected = [
      { policy: "Baseline", episodes: "1" },
      { policy: "C1", episodes: "0" },
      { policy: "D1", episodes: "1" },
      { policy: "D2", episodes: "2" }
    ];

    expected.forEach((item, idx) => {
      cy.get("#view-behavior .data-table").eq(1).find("tbody tr").eq(idx).within(() => {
        cy.get(".policy-pill strong").should("have.text", item.policy);
        cy.get(".num strong").should("have.text", item.episodes);
      });
    });
  });
});
