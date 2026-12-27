# How Wingform picks a build

The catalogue search in `src/budget.js` checks rectangular wing and tail geometry, weight allowances, available packs and combinations of controls, electronics, radio gear and structural materials. At equal cost it prefers published test data, then the highest trainer score. The score reflects estimated handling, span, reinforcement, control options and battery capacity for the weight. These are design heuristics.

The planner subtracts owned items and adds the selected reserve, rounded up to a rupee, plus the shipping and tax amount entered. The app first tries verified in-stock items, local quotes and owned equipment. If no build fits or a documented motor test can replace a provisional pairing, it can use estimated prices for missing listings and local sheets. Confirmed sold-out listings stay excluded. If they block every design, a planning-only estimate flags the parts requiring another supplier. Estimated consumables and manual prices are labelled separately.

## Comparing results

- **AI match** uses a pairwise logistic ranking model written in JavaScript. If any affordable option has a published motor and prop test, the AI match considers only those options. Candidates must fit the budget and fall within six points of the highest eligible trainer score. See [compatibility checks](COMPATIBILITY.md). The model weighs cost proximity, trainer score, wing loading, servo choices, reinforcement and money saved. Proximity increases across the last 8% of the budget. A higher price alone cannot override the six-point cutoff.
- **Closest cost** selects the greatest eligible total at or below the budget. It may have a lower trainer score than the AI match.
- **Spend less** looks for a saving of at least ₹100 and 4.5% of the AI match, selecting the strongest trainer score within that limit. When only smaller savings are possible, it shows the lowest total available.

Duplicate totals are hidden. If nothing fits, the lowest estimate appears with its shortfall. If no combination meets the constraints, the planner explains which settings to review.

## Training and privacy

The initial model fits 17 synthetic preference comparisons in `src/ranker.js`. They illustrate trade-offs and contain no measured flight data. The model ranks purchasing options. It cannot predict whether a particular aircraft will fly safely.

Choosing **Prefer builds like this** in **Why this build** updates six weights with the chosen design and the displayed alternatives. These weights stay on the device in local storage. Merely looking at a build does not train the model. Resetting the preferences removes the custom weights. No AI service, account or API key is required.

Opening the online budget planner requests fixed retailer pages from the device and exposes ordinary network information to those retailers. It sends no budget, preference weights or aircraft measurements to the stores. Online stock and prices can change before checkout.
