# How to read a Wingform power match

Enter any positive whole number of millimetres for your maximum span, or leave the field blank. By default the planner may choose a smaller wing. Select **Exact span** to require that measurement. **Use analyzer wing** imports span, chord and fuselage length. A measured all-up mass becomes a lower bound, before any additional payload. Leave added payload at zero if that weight already includes it. The planner recalculates equipment, wing position, mass and tail. It clears the old CG and thrust on transfer because the hardware has changed.

**Compare motor options** reruns the search for each motor with the same constraints. Dimensions can vary unless locked. **Motor, payload & shipping** lets you select one motor or require published test data. An owned radio or charger is a cost credit and must meet the requirements displayed for the resulting build.

## Motor evidence

Each row uses one 3S motor and one prop size. A point from a test table describes that test only. Verify the exact winding, product generation, blade series, adapter and rotation. The two A2212 entries have no verified thrust figures in the model. Their current allowances only enable provisional estimates. They are excluded by the published data filter.

| Motor and primary reference | Prop | Reference voltage | Current | Static thrust |
| --- | --- | ---: | ---: | ---: |
| [SunnySky X2204 1480 KV](https://en.rcsunnysky.com/x-fixedwingseries/1098.html) | GWS 8040 | 11.1 V | 7.1 A | 420 gf |
| [SunnySky X2208 1260 KV](https://en.rcsunnysky.com/x-fixedwingseries/1100.html) | GWS 8043 | 11.1 V | 9.6 A | 600 gf |
| [SunnySky X2212-III 980 KV](https://en.rcsunnysky.com/x-fixedwingseries/38.html) | APC 9045 | 11.1 V | 12.2 A | 785 gf |
| [SunnySky X2814 900 KV](https://en.rcsunnysky.com/x-fixedwingseries/1103.html) | APC 12 × 6 | 12.5 V | 30.5 A | 1,940 gf |
| [A2212 1400 KV](https://www.flyrobo.in/a2212_1400kv_brushless_motor_for_rc_airplane) | 8 × 6 | Assumed 11.1 V | 12 A allowance | Unknown |
| [A2212 1000 KV](https://www.flyrobo.in/a2212_1000kv_brushless_motor_for_rc_airplane) | 9 × 5 | Assumed 11.1 V | 10 A allowance | Unknown |

The 980 KV test approaches the 13 A rated current. Full charge can increase load. The 9 × 4.5 calculation assumes the conservative APC multirotor RPM formula. The 12 × 6 calculation assumes Thin Electric. Verify the actual [APC series and limit](https://www.apcprop.com/technical-information/rpm-limits/). A different propeller with the same diameter and pitch can draw a different current. Never assume an unknown RPM is acceptable. Respect all time-limited ratings.

## Assumptions in the screen

- The trainer model requires at least 140 W/kg of reference electrical input where a published point exists. The two provisional setups use 175 W/kg. The model allows only 85% of listed thrust toward a target of 0.65 times loaded weight. The X2208 uses a further 500 g limit. These are planning choices. A supplier-only result has no thrust check.
- The ESC, pack rating and estimated wiring capacity must each cover 125% of reference current. XT30 and XT60 circuit allowances are 20 and 40 A. The energy check requires at least 2.4 equivalent minutes using 80% capacity at the reference current. This is a sizing comparison. Motor time limits can be far shorter.
- The 5 V receiver supply must cover an assumed 0.15 A plus 0.8 A per SG90 or 1 A per MG90S, with 15% headroom. Simultaneous real current can be higher. The [Skywalker V2 manual](https://www.hobbywing.com/en/uploads/file/20250930/64b726be7a56c9f415385f77683cdc46.pdf) covers several different models. Verify the regular 3–4S variant with 5 V, 5 A switching BEC. Check the actual receiver and transmitter as a matched set and verify four usable PWM channels. Twin wing servos share one channel through a Y-lead.
- The control estimate uses twice theoretical stall speed, an assumed normal coefficient of 0.5, half the control chord as lever, 1:1 linkage, a factor of two on hinge moment and 60% of nominal stall torque. Actual linkage, control travel, torque, stall current and binding require inspection.
- Battery dimensions and mass are planning allowances. The pack must fit an assumed bay with 16 mm total width and height allowance and 20 mm spare length. Verify strap, cable bends, hatch, main plug, balance port and charge current. Each estimate assumes standard 3S LiPo and a 4-pin JST-XH balance plug. A 450 mAh pack requires the adjustable charger in this catalogue.
- The search samples 10 mm span steps plus the exact requested maximum where supported. Chord uses roughly 5 mm steps and proportion targets. The stock list has 1 m continuous spars for each half-wing, so the current plans can cover at most 2 m. Larger exact spans need a new structural specification. Foam quantities use surface area plus 22% allowance. They do not guarantee that every cut nests on a sheet. Check seams, spar loads, center joint, control linkages and ground clearance separately.
- Starting balance is 25% of rectangular chord. Use actual loaded weights and positions for CG. The app cannot establish structural strength, electrical safety, airworthiness or flight performance. Have an experienced builder verify the complete installation and measured current, thrust, RPM and control loads.

## Prices and source files

The four SunnySky prices, matching props and small pack prices are editable INR allowances. Store checks cover selected items only. **Parts & costs** separates retailer quotes, estimates and manual prices. Select **Edit prices** to use your supplier's costs. Check availability and final delivered cost before buying.

The motor tables and electrical checks are in [power.js](../src/power.js). The layout and bill of materials are in [budget.js](../src/budget.js). Regression cases in [power.test.mjs](../tests/power.test.mjs) cover motor selection, invalid pairings, exact spans and price arithmetic.
