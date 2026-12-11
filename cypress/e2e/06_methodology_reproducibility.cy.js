describe("RocketMind — Page 5: Methodology and Reproducibility", () => {
  beforeEach(() => {
    cy.visit("/#methodology");
  });

  it("displays the verified benchmark configuration specifications", () => {
    cy.get(".specs-grid .spec-card").should("have.length", 8);

    const expectedSpecs = [
      { label: "Environment", value: "Gymnasium LunarLander-v3" },
      { label: "RL Algorithm", value: "PPO (Proximal Policy Optimization)" },
      { label: "Network Architecture", value: "MLP Policy [64, 64]" },
      { label: "Training Budget", value: "≈ 1,000,000 Timesteps" },
      { label: "Recorded Training Seed", value: "Seed 42" },
      { label: "Evaluation Seeds", value: "Seeds 10000–10099 (100 Episodes)" },
      { label: "Evaluation Actions", value: "Deterministic (ArgMax Mode)" },
      { label: "Evaluation Reward", value: "Original LunarLander Reward" }
    ];

    expectedSpecs.forEach((spec, idx) => {
      cy.get(".specs-grid .spec-card").eq(idx).within(() => {
        cy.get(".spec-label").should("have.text", spec.label);
        cy.get("strong").should("have.text", spec.value);
      });
    });
  });

  it("renders all 6 documented reproducibility boundaries and limitations", () => {
    cy.get(".limitations-list .limitation-item").should("have.length", 6);

    const expectedLimitations = [
      "Historical C1 configuration JSON was not found",
      "Historical C1 wrapper source was not recovered",
      "inspected in-memory D2 wrapper does not independently prove",
      "one recorded training seed (42)",
      "approximate contact-state heuristics",
      "classify landing candidates rather than independently verifying"
    ];

    expectedLimitations.forEach((text, idx) => {
      cy.get(".limitations-list .limitation-item").eq(idx).should("contain.text", text);
    });
  });

  it("renders the future work recommendations roadmap", () => {
    cy.get(".future-work-list .future-item").should("have.length", 5);
    cy.get(".future-work-list").should("contain.text", "Recovering and archiving exact training code");
    cy.get(".future-work-list").should("contain.text", "Running multiple independent training seeds");
    cy.get(".future-work-list").should("contain.text", "Improving physical landing outcome validation");
    cy.get(".future-work-list").should("contain.text", "Recording reward components and dense trajectories");
    cy.get(".future-work-list").should("contain.text", "Re-running full statistical analysis from raw per-step episode records");
  });

  it("explains data provenance and model binary safety", () => {
    cy.get(".prose")
      .should("contain.text", "Model binary files (.zip) are never copied, hosted, or exposed over HTTP")
      .and("contain.text", "Missing historical training wrappers are explicitly acknowledged")
      .and("contain.text", "All dataset records are validated at runtime");
  });
});
