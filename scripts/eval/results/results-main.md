# Hard-question eval: main

Generated 2026-11-03T15:50:55.048Z. Prices in INR per 1M tokens (UNVERIFIED, from search snippets): sarvam-105b-conversations 15/60, sarvam-105b 15/60, glm5.3-flash 13.5/45, deepseekv4.1-flash-1017 25/105, glm5.3 126/390.

| Tier | Model | n | Accuracy | single | multi | integer | numeric | Phys | Chem | Math | Out tok | s/problem (p90) | Rs/problem | Empty or cut |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| fast | sarvam-105b-conversations | 55 | **78%** | 93% | 67% | 64% | 91% | 85% | 75% | 73% | 1590 | 3.7 (7.1) | 0.10 | 5 |
| glm-flash | glm5.3-flash | 55 | **89%** | 93% | 93% | 79% | 91% | 90% | 85% | 93% | 664 | 4 (7.1) | 0.03 | 0 |
| glm | glm5.3 | 52 | **92%** | 100% | 87% | 92% | 90% | 95% | 85% | 100% | 2874 | 35.4 (106.4) | 1.16 | 3 |
| 105b-low | sarvam-105b | 50 | **96%** | 100% | 93% | 100% | 90% | 90% | 100% | 100% | 4326 | 51.6 (101.9) | 0.26 | 1 |
| ds-flash | deepseekv4.1-flash-1017 | 54 | **96%** | 100% | 87% | 100% | 100% | 90% | 100% | 100% | 1371 | 18.4 (29.9) | 0.15 | 0 |
| 105b-med | sarvam-105b | 51 | **94%** | 100% | 93% | 90% | 91% | 90% | 95% | 100% | 4169 | 50.3 (78.6) | 0.25 | 2 |
