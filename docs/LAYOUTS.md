# Single-motor layout search

Open **Budget → Max golf balls → 5 layouts**. Use **Techfest** for the supplied limits or **Open** to omit event restrictions. The target is an editable comparison point. It starts at 36 balls, or 1,620 g. It never enters the solver. Changing the target, including clearing it, does not change the selected design.

**Design report** includes a plan view, geometry, assumptions, component quantities and costs. Use Print / PDF for a copy. This report is separate from the rectangular trainer analyzer. Its drawing is a concept sketch. The center of the teal tray indicates available cargo space. It does not predict balance, stability or a suitable CG.

## What is compared

All five concepts have one tractor motor. Span is sampled in 25 mm increments and at the supplied maximum. Exact span restricts this to one candidate. The Techfest preset uses the user's 1,200 mm span, 1,000 g empty mass, 13 inch propeller and 1.0 maximum static thrust to empty weight. The open search uses available half-wing spar stock up to 1 m per side. Confirm every event rule separately.

| Layout | Geometry | Assumed CL max | Assumed CD zero | Assumed efficiency factor |
| --- | --- | ---: | ---: | ---: |
| Wide-body monoplane | One rectangular wing | 1.20 | 0.052 | 0.75 |
| Twin-boom pod | One wing, paired tail booms | 1.16 | 0.061 | 0.72 |
| Biplane | Two equal wings | 1.08 | 0.075 | 0.64 |
| Tandem | Two equal fore and aft wings | 1.06 | 0.063 | 0.66 |
| Flying wing | Swept, tip chord 52% of root | 0.94 | 0.045 | 0.67 |

The coefficients are illustrative assumptions. The twin-boom version uses a shorter central pod. The biplane sketch offsets one wing slightly for legibility. The flying wing requires compatible transmitter mixing and a separate stability study. For every geometry the search compares tray widths, heights, motors, battery and electronics sets, stock materials, reinforcement, landing gear and cost. A closed tray uses 45 mm cells for 43 mm balls weighing 45 g. Price estimates include reserve and entered fees. Owned gear is credited. Balls are excluded from cost.

## Flight calculation

This is a first-order comparison. It replaces the fixed trainer thrust ratio, power per kilogram and wing loading limits only in the five-layout search. The electrical, cell, propeller and BEC checks remain. See [hardware assumptions](COMPATIBILITY.md) for the motor tables. The Classic 3 search retains its [earlier model](PAYLOAD.md).

The equations follow the NASA Glenn introductions to [lift](https://www1.grc.nasa.gov/beginners-guide-to-aeronautics/lift-equation/), [drag](https://www1.grc.nasa.gov/beginners-guide-to-aeronautics/drag-equation/) and [induced drag](https://www1.grc.nasa.gov/beginners-guide-to-aeronautics/induced-drag-coefficient/). The following parameters and approximations are Wingform's own. They have not been fitted to wind tunnel results or the reported competitor flight.

- Weight W is gross mass times standard gravity. Area S sums each lifting wing. Aspect ratio is span squared divided by S. The two-wing approximations use a shared effective span and assumed efficiency. They cannot resolve interference, stagger, load sharing or stall order.
- Stall speed is the square root of 2W divided by air density, S and maximum lift coefficient. Assumed air density is 1.225 kg/m³. At 1.3 times stall speed, CL equals CL max divided by 1.3 squared.
- Drag coefficient equals CD zero plus CL squared divided by π, aspect ratio and the efficiency factor. Drag D equals W times CD divided by CL. Geometry-specific coefficients are constant within each family, so changes in fuselage drag, Reynolds number and trim are uncertain.
- Required useful power is D times comparison speed plus W times 0.6 m/s assumed climb rate. Available useful power is 43% of reference electrical input. This fraction includes motor, ESC and propeller losses. The solver also assumes 70% of static thrust is available and checks a speed limit of 80% of geometric pitch speed. Missing RPM uses 75% of KV times reference voltage. These are uncertain performance assumptions.
- A separate hinge moment estimate checks control torque at 1.6 times stall speed. It uses 1:1 linkage, a half-chord lever, an assumed 0.5 normal coefficient, a factor of two on load and 60% of nominal stall torque. Verify every linkage and the combined electrical and mechanical loads.
- The gross mass ceiling is the minimum of the power, pitch speed, torque and applicable thrust bounds. After subtracting empty mass, the number of full 45 g increments is limited to internal tray space. Comparisons use count first, published data second, then cost and remaining mass margin. There is no programmed ball limit.
- A supplier-only motor with unknown thrust gives a conditional result. Check the required thrust, and for Techfest also verify it does not exceed empty weight. Use the published motor filter to omit these assumptions. The sensitivity count uses 5% more empty mass and 15% less useful power, holding the other assumptions fixed. A fresh structural limit in Test your measurements can further reduce the modeled result.

## Interpretation

The offline example at ₹19,999 gives 36 balls in the monoplane model, but just 0.08 W of power margin. The sensitivity scenario gives 29. Neither is a verified carrying capacity. Small changes to drag or propeller efficiency can alter the ranking. A retailer quote or manual price can also change the selected design.

The search does not establish structural strength, usable battery duration, current at full charge, runway length, launch and landing behavior, trim, flutter, stability, load restraint or compliance. The same component name may cover several variants. Inspect fit, component ratings, CG and retention with an experienced builder. Keep all balls secured inside through touchdown. Verify the finished aircraft under appropriate supervision before relying on any capacity or competition estimate.
