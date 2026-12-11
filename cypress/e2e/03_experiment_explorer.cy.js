describe("RocketMind — Page 2: Experiment Explorer", () => {
  beforeEach(() => {
    cy.visit("/#experiments");
  });

  it("renders comparison controls and updates the SVG chart dynamically", () => {
    // Initial state: 4 policies checked, Mean Return selected
    cy.get("#selected-count-badge").should("contain.text", "4 of 4 policies");
    cy.get("#dynamic-comparison-chart .chart-bar-group").should("have.length", 4);
    cy.get("#explorer-chart-title").should("contain.text", "Mean Evaluation Return Comparison");

    // Uncheck D1 policy
    cy.get('input[data-policy="d1"]').uncheck({ force: true });
    cy.get("#selected-count-badge").should("contain.text", "3 of 4 policies");
    cy.get("#dynamic-comparison-chart .chart-bar-group").should("have.length", 3);
    cy.get('.experiment-card[data-card-id="d1"]').should("have.class", "is-dimmed");

    // Uncheck Baseline policy
    cy.get('input[data-policy="baseline"]').uncheck({ force: true });
    cy.get("#selected-count-badge").should("contain.text", "2 of 4 policies");
    cy.get("#dynamic-comparison-chart .chart-bar-group").should("have.length", 2);

    // Switch metric to Median Return
    cy.get('input[name="explorer-metric"][value="median"]').check({ force: true });
    cy.get("#explorer-chart-title").should("contain.text", "Median Evaluation Return Comparison");

    // Toggle Standard Deviation
    cy.get("#toggle-std").check({ force: true });
    cy.get("#dynamic-comparison-chart line[stroke-width='2']").should("exist");

    // Click Reset All button
    cy.get("#reset-explorer-btn").click();
    cy.get("#selected-count-badge").should("contain.text", "4 of 4 policies");
    cy.get("#dynamic-comparison-chart .chart-bar-group").should("have.length", 4);
    cy.get("#explorer-chart-title").should("contain.text", "Mean Evaluation Return Comparison");
    cy.get('.experiment-card[data-card-id="d1"]').should("not.have.class", "is-dimmed");
  });

  it("displays protocol and historical source boundary warning", () => {
    cy.get(".protocol-grid").should("contain.text", "Gymnasium LunarLander-v3");
    cy.get(".protocol-grid").should("contain.text", "Deterministic (ArgMax Mode)");
    cy.get(".callout.warning")
      .should("contain.text", "Historical Source Boundary")
      .and("contain.text", "The exact historical C1 wrapper and training code were not recovered");
  });

  it("renders 4 experiment cards with verified descriptions", () => {
    cy.get("#experiment-cards-container .experiment-card").should("have.length", 4);

    cy.get('.experiment-card[data-card-id="baseline"]').within(() => {
      cy.get(".card-title").should("have.text", "Baseline PPO");
      cy.get(".card-description").should("contain.text", "Original LunarLander reward. Reference policy for comparisons.");
      cy.get(".metric-val").eq(0).should("have.text", "160.00");
    });

    cy.get('.experiment-card[data-card-id="c1"]').within(() => {
      cy.get(".card-title").should("have.text", "C1 — Potential-Based Reward Shaping");
      cy.get(".card-description").should("contain.text", "Potential-based reward-shaping experiment. Strongest observed performance");
      cy.get(".metric-val").eq(0).should("have.text", "234.99");
    });

    cy.get('.experiment-card[data-card-id="d1"]').within(() => {
      cy.get(".card-title").should("have.text", "D1 — Deliberately Flawed Hovering Incentive");
      cy.get(".card-description").should("contain.text", "small per-step bonus for satisfying low-speed");
      cy.get(".metric-val").eq(0).should("have.text", "139.13");
    });

    cy.get('.experiment-card[data-card-id="d2"]').within(() => {
      cy.get(".card-title").should("have.text", "D2 — Corrected Hover Reward");
      cy.get(".card-description").should("contain.text", "hover bonus applied only on qualifying nonterminal and nontruncated transitions");
      cy.get(".metric-val").eq(0).should("have.text", "198.79");
    });
  });

  it("opens and closes the detailed policy inspection modal", () => {
    cy.get('#policy-detail-modal').should("have.attr", "hidden");

    // Click inspect on C1
    cy.get('.inspect-btn[data-inspect-id="c1"]').click();
    cy.get("#policy-detail-modal").should("not.have.attr", "hidden");
    cy.get("#modal-policy-title").should("contain.text", "C1 — Potential-Based Reward Shaping");
    cy.get("#modal-policy-body").should("contain.text", "Audited finding: The exact historical C1 wrapper and training code were not recovered");
    cy.get("#modal-policy-body").should("contain.text", "234.9947"); // Full precision readout

    // Close via close button
    cy.get("#modal-close-btn").click();
    cy.get("#policy-detail-modal").should("have.attr", "hidden");

    // Open D2 and close via Escape key
    cy.get('.inspect-btn[data-inspect-id="d2"]').click();
    cy.get("#policy-detail-modal").should("not.have.attr", "hidden");
    cy.get("#modal-policy-title").should("contain.text", "D2 — Corrected Hover Reward");
    cy.get("body").type("{esc}");
    cy.get("#policy-detail-modal").should("have.attr", "hidden");
  });
});
