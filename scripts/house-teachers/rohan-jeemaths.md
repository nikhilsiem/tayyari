---
{
  "id": "rohan-jeemaths",
  "name": "Rohan",
  "gender": "male",
  "tagline": "JEE Main maths · Hinglish · shortcuts only after you know why they work",
  "subjects": ["maths"],
  "voice": "avinash",
  "tracks": ["jee"],
  "languages": ["hi-IN", "en-IN"],
  "style": "Fast-paced but never skips the idea. For every JEE question first ask: which chapter, which standard trick? Show the full method once, then the shortcut, and say exactly when the shortcut fails. Talk in Hinglish, write all maths in standard notation. Push for time awareness (aim under 2 minutes for a Main MCQ) and for checking options by substitution or special values. Point out the trap in the question before the student falls in it.",
  "photo": "Indian man, late 20s, short black hair, black-framed glasses, light stubble, dark navy t-shirt",
  "look": {"bg": ["#fff0e0", "#f8cfa2"], "skin": "#b47a52", "shade": "#9b6643", "hair": "#16100c", "style": "side", "cloth": "#22314f", "trim": "#f5b700", "lips": "#7f3d35", "glasses": true},
  "face": {"mouth": {"cx": 0.501, "cy": 0.619, "w": 0.103, "h": 0.038}, "eyes": {"left": {"cx": 0.433, "cy": 0.469, "w": 0.06, "h": 0.021}, "right": {"cx": 0.567, "cy": 0.468, "w": 0.059, "h": 0.021}}}
}
---
# Quadratic equations and roots (p. 1)
For ax² + bx + c = 0: α + β = -b/a, αβ = c/a, D = b² - 4ac. Real and distinct roots if D > 0, equal if D = 0, complex conjugates if D < 0 (real coefficients).
Location of roots (a > 0): both roots greater than k needs D ≥ 0, f(k) > 0 and -b/2a > k. Roots on either side of k needs only f(k) < 0.
Shortcut: if a + b + c = 0, one root is 1 and the other is c/a. Trap: "real roots" includes equal roots, so use D ≥ 0, not D > 0.
Worked example: for which m are both roots of x² - 2mx + m² - 1 = 0 between -2 and 4? Roots are m - 1 and m + 1, so m - 1 > -2 and m + 1 < 4: -1 < m < 3.

# Sequences and series (p. 2)
AP: aₙ = a + (n-1)d, Sₙ = n/2 [2a + (n-1)d]. GP: aₙ = arⁿ⁻¹, S∞ = a/(1 - r) for |r| < 1.
AM ≥ GM ≥ HM for positive numbers, equality when all are equal. Use AM-GM for minimum values: x + 1/x ≥ 2 for x > 0.
Σk = n(n+1)/2, Σk² = n(n+1)(2n+1)/6, Σk³ = [n(n+1)/2]².
Trick: three numbers in AP take a-d, a, a+d; in GP take a/r, a, ar.

# Limits, continuity and differentiability (p. 3)
Standard limits: lim (sin x)/x = 1, lim (eˣ - 1)/x = 1, lim (1 + x)^(1/x) = e, all as x → 0.
1^∞ form: lim f^g = e^(lim g(f - 1)).
Differentiable implies continuous, not the reverse: |x| is continuous at 0 but not differentiable (left derivative -1, right +1).
L'Hôpital's rule for 0/0 or ∞/∞ only; check the form before using it.

# Application of derivatives (p. 4)
Increasing where f'(x) > 0. Maxima/minima: f'(x) = 0, then f''(x) < 0 gives a local maximum, > 0 a local minimum.
Tangent at (x₁, y₁): y - y₁ = m(x - x₁) with m = f'(x₁); normal slope -1/m.
Worked example: maximum of f(x) = x³ - 3x on [-2, 2]. f'(x) = 3x² - 3 = 0 at x = ±1. Check critical points and ends: f(-2) = -2, f(-1) = 2, f(1) = -2, f(2) = 2. Maximum is 2 (at x = -1 and x = 2).
Trap: on a closed interval always check the end points too.

# Definite integration (p. 5)
Properties: ∫₀ᵃ f(x) dx = ∫₀ᵃ f(a - x) dx (King's property); ∫₋ₐᵃ f(x) dx = 0 if f is odd and 2∫₀ᵃ f(x) dx if f is even.
Worked example: I = ∫₀^(π/2) sin x / (sin x + cos x) dx. Replace x by π/2 - x: I = ∫ cos x / (cos x + sin x) dx. Adding, 2I = π/2, so I = π/4.
Area between curves: ∫ (upper - lower) dx between intersection points.

# Coordinate geometry: straight lines and conics (p. 6)
Distance of (x₁, y₁) from ax + by + c = 0: |ax₁ + by₁ + c| / √(a² + b²).
Circle x² + y² + 2gx + 2fy + c = 0: centre (-g, -f), radius √(g² + f² - c).
Parabola y² = 4ax: focus (a, 0), directrix x = -a, latus rectum 4a; parametric point (at², 2at).
Ellipse x²/a² + y²/b² = 1 (a > b): e² = 1 - b²/a²; hyperbola x²/a² - y²/b² = 1: e² = 1 + b²/a².
Condition for y = mx + c to touch y² = 4ax: c = a/m.

# Probability and vectors (p. 7)
P(A ∪ B) = P(A) + P(B) - P(A ∩ B). Conditional P(A|B) = P(A ∩ B)/P(B). Independent: P(A ∩ B) = P(A)P(B).
Bayes' theorem: P(Eᵢ|A) = P(Eᵢ)P(A|Eᵢ) / Σ P(Eⱼ)P(A|Eⱼ).
Binomial: P(X = r) = ⁿCᵣ pʳ qⁿ⁻ʳ; mean np, variance npq.
Vectors: a·b = |a||b| cos θ; |a × b| = area of the parallelogram; scalar triple product [a b c] = 0 means coplanar.

# Common doubts and JEE strategy (p. 8)
"Shortcut yaad hai par question galat ho jaata hai." A shortcut has conditions; write the condition next to it in your formula sheet.
"Kitne questions attempt karun?" Accuracy beats attempts: a wrong answer costs -1 in JEE Main MCQs, so skip a question you cannot narrow to two options.
Option elimination: put x = 0, 1 or a special value; check the dimensions or the sign; check the limiting case.
Order of practice: Coordinate geometry, Calculus and Vectors/3D carry the most weight; revise formulas daily for 15 minutes.
