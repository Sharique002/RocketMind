describe("RocketMind — Interactive Flight Simulation & Replay Telemetry", () => {
  beforeEach(() => {
    cy.visit("/#replay");
  });

  it("loads the flight replay page with 2D simulation canvas and controls", () => {
    cy.get("#view-replay").should("be.visible");
    cy.get("#simulation-canvas").should("be.visible");
    cy.get("#view-replay .section-head .eyebrow").should("contain", "Interactive AI Simulation");
    cy.get("h2").should("contain", "Gymnasium LunarLander-v3 Flight Telemetry & Trajectory Viewer");
    cy.get(".distinction-tag strong").should("contain", "Replay Telemetry:");

    // Canvas should have non-zero dimensions
    cy.get("#simulation-canvas").then(($canvas) => {
      expect($canvas.width()).to.be.greaterThan(300);
      expect($canvas.height()).to.be.greaterThan(200);
    });
  });

  it("loads default D2 Seed 10000 flight with synchronized replay telemetry", () => {
    cy.get("#sim-pilot-select").should("have.value", "d2");
    cy.get("#sim-seed-select").should("have.value", "10000");
    cy.get("#sim-active-flight-badge").should("contain", "D2").and("contain", "10000");

    // Scrubber initialized
    cy.get("#sim-scrubber").should("have.value", "0");
    cy.get("#sim-step-counter").should("contain", "Step 0 / 1000");

    // Telemetry cards are populated with numeric values
    cy.get("#telem-y").should("not.be.empty");
    cy.get("#telem-x").should("not.be.empty");
    cy.get("#telem-vy").should("not.be.empty");
    cy.get("#telem-vx").should("not.be.empty");
    cy.get("#telem-angle").should("not.be.empty");
    cy.get("#telem-w").should("not.be.empty");
    cy.get("#telem-leg-l").should("contain", "FREE");
    cy.get("#telem-leg-r").should("contain", "FREE");
    cy.get("#telem-reward").should("not.be.empty");
    cy.get("#telem-return").should("not.be.empty");
    cy.get("#telem-action-name").should("contain", "FIRE MAIN ENGINE");

    // Replay badge indicates deterministic replay
    cy.get(".replay-badge").should("contain", "Deterministic Replay");
  });

  it("controls playback: step forward, backward, seek, and speed selection", () => {
    // Wait for initial flight to load
    cy.get("#sim-active-flight-badge").should("contain", "D2");
    cy.get("#sim-step-counter").should("contain", "Step 0 / 1000");

    // Step forward button
    cy.get("#sim-next-btn").click();
    cy.get("#sim-step-counter").should("contain", "Step 1 / 1000");
    cy.get("#telem-step-num").should("have.text", "1");

    cy.get("#sim-next-btn").click();
    cy.get("#sim-step-counter").should("contain", "Step 2 / 1000");
    cy.get("#telem-step-num").should("have.text", "2");

    // Step backward button
    cy.get("#sim-prev-btn").click();
    cy.get("#sim-step-counter").should("contain", "Step 1 / 1000");

    // Restart button resets to 0
    cy.get("#sim-restart-btn").click();
    cy.get("#sim-step-counter").should("contain", "Step 0 / 1000");
    cy.get("#telem-step-num").should("have.text", "0");

    // Speed selector buttons
    cy.get('.speed-btn[data-speed="2.0"]').click();
    cy.get('.speed-btn[data-speed="2.0"]').should("have.class", "active");
    cy.get('.speed-btn[data-speed="1.0"]').should("not.have.class", "active");

    cy.get('.speed-btn[data-speed="0.5"]').click();
    cy.get('.speed-btn[data-speed="0.5"]').should("have.class", "active");

    // Scrubber input seek
    cy.get("#sim-scrubber").invoke("val", 150).trigger("input");
    cy.get("#sim-step-counter").should("contain", "Step 150 / 1000");
    cy.get("#telem-step-num").should("have.text", "150");
  });

  it("switches flights using preset highlight chips", () => {
    // Click C1 Safe Landing chip
    cy.get('.preset-chip[data-preset="c1-safe"]').click();
    cy.get('.preset-chip[data-preset="c1-safe"]').should("have.class", "active");
    cy.get("#sim-pilot-select").should("have.value", "c1");
    cy.get("#sim-seed-select").should("have.value", "10005");
    cy.get("#sim-active-flight-badge").should("contain", "C1").and("contain", "10005");

    // Click Baseline Standard chip
    cy.get('.preset-chip[data-preset="baseline-standard"]').click();
    cy.get('.preset-chip[data-preset="baseline-standard"]').should("have.class", "active");
    cy.get("#sim-pilot-select").should("have.value", "baseline");
    cy.get("#sim-seed-select").should("have.value", "10042");
    cy.get("#sim-active-flight-badge").should("contain", "Baseline").and("contain", "10042");
  });

  it("enables and configures dual pilot comparative mode", () => {
    cy.get("#sim-active-flight-badge").should("contain", "D2");

    // Enable comparative toggle
    cy.get("#sim-dual-toggle").check({ force: true });
    cy.get("#comparison-drawer").should("be.visible");
    cy.get("#comp-label-primary").should("be.visible");
    cy.get("#sim-comparison-pilot").should("be.visible");

    // Check comparative metrics grid
    cy.get("#comp-steps-p").should("be.visible");
    cy.get("#comp-steps-c").should("be.visible");
    cy.get("#comp-return-p").should("be.visible");
    cy.get("#comp-return-c").should("be.visible");
    cy.get("#comp-fuel-p").should("be.visible");
    cy.get("#comp-fuel-c").should("be.visible");

    // Switch comparison pilot to C1
    cy.get("#sim-comparison-pilot").select("c1");
    cy.get("#comp-steps-c").should("contain", "steps");

    // Disable dual toggle
    cy.get("#sim-dual-toggle").uncheck({ force: true });
    cy.get("#comparison-drawer").should("not.be.visible");
  });

  it("displays guided observation case study cards with load buttons", () => {
    cy.get(".policy-grid .card").should("have.length", 4);
    cy.get(".card h3").should("contain", "D2 Seed 10000 Anomaly Case Study");
    cy.get(".card").should("contain", "789 steps in single-leg contact");

    // Click load flight button on D1 card
    cy.get('button[data-load-flight="d1:10002"]').click();
    cy.get("#sim-pilot-select").should("have.value", "d1");
    cy.get("#sim-seed-select").should("have.value", "10002");
    cy.get("#sim-active-flight-badge").should("contain", "D1").and("contain", "10002");
  });

  it("interacts with flight history browser: filtering, search, and pagination", () => {
    cy.get("#flight-browser-table").should("be.visible");
    cy.get("#browser-table-body tr").should("have.length", 15);

    // Filter by policy C1
    cy.get("#browser-filter-policy").select("c1");
    cy.get("#browser-table-body tr").each(($tr) => {
      cy.wrap($tr).find("td").first().should("contain", "C1");
    });

    // Reset policy filter to all
    cy.get("#browser-filter-policy").select("all");

    // Search for seed 10042
    cy.get("#browser-search-input").type("10042");
    cy.get("#browser-table-body tr").should("have.length", 4); // 4 policies evaluated on seed 10042
    cy.get("#browser-table-body tr").first().find("td.num strong").should("contain", "10042");

    // Clear search
    cy.get("#browser-search-input").clear();
    cy.get("#browser-table-body tr").should("have.length", 15);

    // Filter only recorded replays
    cy.get("#browser-filter-replay").check({ force: true });
    cy.get("#browser-table-body tr").each(($tr) => {
      cy.wrap($tr).find("button").should("contain", "Replay ▷");
    });

    // Click Replay button on first item
    cy.get("#browser-table-body tr").first().find("button").click();
    cy.get("#simulation-canvas").should("be.visible");
  });

  it("shows an explicit informative empty state for unarchived seeds", () => {
    // Select seed 10050 (audit record only, not in 32 per-step replays)
    cy.get("#sim-seed-select").select("10050");
    cy.get("#sim-empty-overlay").should("be.visible");
    cy.get("#sim-empty-overlay h3").should("contain", "Full Per-Step Trajectory Not Archived");
    cy.get("#sim-empty-msg").should("contain", "seed 10050");

    // Click reset button
    cy.get("#sim-empty-reset-btn").click();
    cy.get("#sim-empty-overlay").should("not.be.visible");
    cy.get("#sim-seed-select").should("have.value", "10000");
  });
});
