describe("RocketMind — Page 1: Research Overview", () => {
  beforeEach(() => {
    cy.visit("/#overview");
  });

  it("displays the research hero with epistemological boundaries", () => {
    cy.get("#hero-title")
      .should("be.visible")
      .and("contain.text", "Teaching an AI to Land a Rocket — and Understanding Why It Succeeds or Fails.");

    cy.get(".hero-status-pill")
      .should("contain.text", "Recorded Experiment Archive")
      .and("contain.text", "LunarLander-v3");

    cy.get(".epistemic-distinctions")
      .should("contain.text", "Training vs Eval Reward")
      .and("contain.text", "Observed vs Causal");

    cy.get(".hero-visual .craft-badge").should("contain.text", "Gymnasium LunarLander-v3");
    cy.get(".hero-visual .audit-note").should("contain.text", "RECORDED EXPERIMENTS · NOT LIVE SIMULATION");
  });

  it("hero CTA buttons route to experiments and methodology", () => {
    cy.get('.hero .actions a[href="#experiments"]').click();
    cy.url().should("include", "#experiments");
    cy.get("#view-experiments").should("be.visible");

    cy.visit("/#overview");
    cy.get('.hero .actions a[href="#methodology"]').click();
    cy.url().should("include", "#methodology");
    cy.get("#view-methodology").should("be.visible");
  });

  it("displays all four key benchmark parameter metrics", () => {
    cy.get(".metric-grid .metric-card").should("have.length", 4);

    cy.get(".metric-grid .metric-card").eq(0).within(() => {
      cy.get(".metric-value").should("have.text", "4");
      cy.get(".metric-label").should("contain.text", "Baseline, C1, D1, D2");
    });

    cy.get(".metric-grid .metric-card").eq(1).within(() => {
      cy.get(".metric-value").should("have.text", "100");
      cy.get(".metric-label").should("contain.text", "Per policy on common seeds");
    });

    cy.get(".metric-grid .metric-card").eq(2).within(() => {
      cy.get(".metric-value").should("have.text", "1,000,000");
      cy.get(".metric-label").should("contain.text", "Timesteps per policy");
    });

    cy.get(".metric-grid .metric-card").eq(3).within(() => {
      cy.get(".metric-value").should("have.text", "234.99");
      cy.get(".metric-label").should("contain.text", "Original environment reward");
    });
  });

  it("renders comparative mean return SVG chart and summary table", () => {
    // Check SVG bar chart
    cy.get("#view-overview .chart-wrapper svg.chart-svg").should("be.visible");
    cy.get("#view-overview .chart-bar-group").should("have.length", 4);
    cy.get("#view-overview .chart-axis-caption").should("contain.text", "Axis starts at 0 to avoid exaggerating differences");

    // Check summary table values
    cy.get("#view-overview .data-table tbody tr").should("have.length", 4);

    const expected = [
      { name: "Baseline", mean: "160.00", median: "202.01", above200: "54%" },
      { name: "C1", mean: "234.99", median: "252.72", above200: "91%" },
      { name: "D1", mean: "139.13", median: "170.45", above200: "13%" },
      { name: "D2", mean: "198.79", median: "225.69", above200: "74%" }
    ];

    expected.forEach((item, idx) => {
      cy.get("#view-overview .data-table tbody tr").eq(idx).within(() => {
        cy.get("strong").should("have.text", item.name);
        cy.get(".num").eq(0).should("have.text", item.mean);
        cy.get(".num").eq(1).should("have.text", item.median);
        cy.get(".highlight-num").should("have.text", item.above200);
      });
    });
  });

  it("features three concise empirical findings", () => {
    cy.get(".findings-grid .finding-card").should("have.length", 3);

    cy.get(".findings-grid .finding-card").eq(0).within(() => {
      cy.get(".finding-number").should("have.text", "01");
      cy.get("h3").should("contain.text", "C1 achieved the strongest observed evaluation performance");
    });

    cy.get(".findings-grid .finding-card").eq(1).within(() => {
      cy.get(".finding-number").should("have.text", "02");
      cy.get("h3").should("contain.text", "D1 underperformed the baseline on paired returns");
    });

    cy.get(".findings-grid .finding-card").eq(2).within(() => {
      cy.get(".finding-number").should("have.text", "03");
      cy.get("h3").should("contain.text", "D2 outperformed baseline on paired returns but remained below C1");
    });
  });
});
