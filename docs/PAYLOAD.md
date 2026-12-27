# Golf-ball capacity

Choose **Budget → Max golf balls → Classic 3**. Enter the build budget and optionally the maximum wingspan. Use **Exact span** for a fixed wing. Pick **Techfest** for the supplied event limits or **Open** for the equipment and geometry checks alone. Prices can include local estimates. A radio, receiver and charger are included unless marked as owned. Golf balls are excluded from purchase costs.

The three tabs show the best affordable build of each feasible type. If all builds exceed the budget, Wingform shows the cheapest candidate, its shortfall and zero affordable balls. Use **Tray, weight & event checks** to see the limiting constraints. Open **Check your measured capacity** to recheck the same build using measured empty mass and static thrust. This does not change the ordering or the original estimate.

## What counts as a ball

The model uses 45 g per ball, 43 mm diameter and 45 mm cells inside a covered tray. There is no ten-ball cutoff. Spare fixed weight is separate from the golf balls. Enter it only for mass beyond the quoted equipment. If copying a measured analyzer design, enter mass without balls. That value is a floor on empty mass before any extra fixed weight.

| Layout | Wing aspect ratio | Body length as share of span | Body cross section | Tray grid across × high |
| --- | --- | --- | --- | --- |
| High-wing utility | 4.7–6 | 73.5% | 68 × 84 mm | 1 × 1 |
| Wide-body freighter | 4–4.9 | 79% | 114 × 115 mm | 2 × 2 |
| Shoulder-wing motor glider | 6–7.6 | 77% | 65 × 69 mm | 1 × 1 |

Widths and heights allow 18 mm total clearance per dimension. The symmetric bay is centered at the initial 25% chord CG target. The longitudinal envelope allows for the motor, battery, leads and the tail. Its maximum length is 32%, 33% or 27% of the respective fuselage length. The assumed tray and retention mass is 14 g plus 2 g per available cell. Further allowances for the freighter and glider are 22 g and 8 g respectively. The tray price is editable.

## Ranking and constraints

The solver checks each sampled span, chord, material set, gear and electrical combination. It tries 10 mm span steps and the entered cap, approximately 5 mm chord steps and the aspect ratio boundaries. The glider uses carbon spars. Existing analyzer dimensions override sampled dimensions when imported and must suit a layout.

For a given candidate, usable mass is the smallest limit from [power and control checks](COMPATIBILITY.md), cubic loading of 10, surface loading of 45 g/dm², the chosen gear and the event thrust rule. The estimated ball count is the smaller of tray space and the whole number of 45 g increments remaining after subtracting empty mass. Parts, tray, rounding, reserve, manual quotes, purchases already owned and shipping are included in the cost calculation. The search keeps the least expensive build for each layout, count and evidence level. For a given budget, most balls wins. Ties favor published test data, lower total cost, then larger mass margin. Trainer AI preferences cannot override this ranking.

The preset uses the event limits supplied by the user. Span is at most 1,200 mm, empty mass at most 1,000 g, prop diameter at most 13 inches and static thrust in gf at most the empty mass in g. Published static thrust above this last limit excludes that candidate. The two A2212 profiles lack measured thrust. Their results are provisional and require the displayed thrust interval to be verified. Select **Only motors with published test data** to exclude them. Measured thrust must cover the assumed 0.65 loaded thrust ratio. The measured recheck can reduce estimates based on available thrust, but cannot waive hardware constraints.

## Limits of the estimate

This is a catalogue search. The results depend on prices, stock, aircraft mass, available motor combinations and the sampled geometry. They do not predict an official score. The 3D view is illustrative. The analyzer uses general trainer reference thresholds. Changing the loaded design requires a fresh search. The saved budget report retains the original selection.

Check actual cell placement, latches, spar and battery clearance, centered load distribution and measured CG both empty and loaded. The mass and space screens cannot establish structural capacity, electrical safety, stall behavior, in-flight stability, landing performance or event compliance. Confirm current rules and obtain an experienced supervisor's assessment before flying. All balls must stay secured inside through touchdown.
