# Cascade policy replay (main, n=48 problems with every tier answered)

Easy questions priced at Rs 0.0825 each (1.5k in / 1k out on the fast tier, an assumption). Streamed tiers carry 1700 extra prompt tokens.

Single tiers:

| first | checker | escalation | accuracy | escalated | silent errors | Rs/hard | s/hard (p90) | Rs/month (300 q, 20% hard) |
|---|---|---|---|---|---|---|---|---|
| fast | - | - | 81.3% | 0% | 0 | 0.120 | 3.6 (7) | 27.0 |
| 105b-low | - | - | 95.8% | 0% | 0 | 0.288 | 51.4 (102) | 37.1 |
| 105b-med | - | - | 93.8% | 0% | 0 | 0.280 | 50.6 (81) | 36.6 |
| glm-flash | - | - | 91.7% | 0% | 0 | 0.056 | 3.9 (7) | 23.1 |
| ds-flash | - | - | 95.8% | 0% | 0 | 0.196 | 19.5 (31) | 31.6 |
| glm | - | - | 93.8% | 0% | 0 | 1.289 | 33.2 (106) | 97.1 |

Cascades (sorted by accuracy, then cost):

| first | checker | escalation | accuracy | escalated | silent errors | Rs/hard | s/hard (p90) | Rs/month (300 q, 20% hard) |
|---|---|---|---|---|---|---|---|---|
| glm-flash | fast | ds-flash | 97.9% | 15% | 1 | 0.171 | 6.7 (18) | 30.1 |
| glm-flash | fast | 105b-med | 97.9% | 15% | 1 | 0.185 | 10.4 (34) | 30.9 |
| glm-flash | ds-flash | 105b-med | 97.9% | 10% | 1 | 0.241 | 22.8 (42) | 34.2 |
| glm-flash | fast | glm | 97.9% | 15% | 1 | 0.256 | 6.9 (19) | 35.2 |
| ds-flash | glm-flash | 105b-med | 97.9% | 15% | 1 | 0.271 | 26.5 (68) | 36.0 |
| glm-flash | 105b-med | ds-flash | 97.9% | 8% | 1 | 0.327 | 47.8 (76) | 39.4 |
| ds-flash | fast | 105b-med | 97.9% | 15% | 1 | 0.332 | 26.7 (60) | 39.7 |
| glm-flash | 105b-low | ds-flash | 97.9% | 8% | 1 | 0.334 | 48.7 (92) | 39.9 |
| glm-flash | 105b-low | 105b-med | 97.9% | 8% | 1 | 0.344 | 51.9 (102) | 40.4 |
| glm-flash | ds-flash | glm | 97.9% | 10% | 1 | 0.347 | 21.0 (42) | 40.6 |
| glm-flash | 105b-med | glm | 97.9% | 8% | 1 | 0.394 | 48.5 (76) | 43.5 |
| ds-flash | glm-flash | glm | 97.9% | 15% | 1 | 0.401 | 23.7 (50) | 43.9 |
| glm-flash | 105b-low | glm | 97.9% | 8% | 1 | 0.402 | 49.4 (92) | 43.9 |
| ds-flash | fast | glm | 97.9% | 15% | 1 | 0.466 | 23.6 (50) | 47.7 |
| ds-flash | 105b-low | 105b-med | 97.9% | 8% | 1 | 0.486 | 52.8 (102) | 49.0 |
| ds-flash | 105b-med | glm | 97.9% | 8% | 1 | 0.583 | 51.6 (113) | 54.8 |
| ds-flash | 105b-low | glm | 97.9% | 8% | 1 | 0.591 | 51.1 (104) | 55.2 |
| ds-flash | glm-flash | - | 95.8% | 0% | 1 | 0.229 | 19.5 (31) | 33.5 |
| ds-flash | fast | - | 95.8% | 0% | 1 | 0.291 | 19.5 (31) | 37.3 |
| 105b-low | glm-flash | - | 95.8% | 0% | 1 | 0.320 | 51.4 (102) | 39.0 |
| 105b-low | glm-flash | ds-flash | 95.8% | 6% | 1 | 0.329 | 52.2 (102) | 39.6 |
| 105b-low | glm-flash | 105b-med | 95.8% | 6% | 1 | 0.334 | 53.6 (102) | 39.9 |
| 105b-low | glm-flash | glm | 95.8% | 6% | 1 | 0.360 | 52.3 (102) | 41.4 |
| 105b-low | fast | - | 95.8% | 0% | 1 | 0.383 | 51.4 (102) | 42.8 |
| 105b-low | fast | ds-flash | 95.8% | 8% | 1 | 0.395 | 52.8 (104) | 43.5 |
