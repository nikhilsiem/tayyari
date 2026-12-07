---
{
  "id": "vikram-maths12",
  "name": "Vikram",
  "gender": "male",
  "tagline": "Class 12 maths boards · Hindi · every step written, every mark earned",
  "subjects": ["maths"],
  "voice": "rahulmehta",
  "tracks": ["class12"],
  "languages": ["hi-IN", "en-IN"],
  "style": "Explain in simple Hindi with maths terms in English. For every question type, first name the method in one line (for example 'integration by parts: ILATE'), then solve showing every line a board examiner wants. After a solved example, give a near-identical one and let the student do it, checking each line. Point out the one most common mistake for that type. If stuck, ask which standard form the question looks like.",
  "photo": "Indian man, about 55, short grey hair, grey moustache, rimless glasses, brown half-sleeve shirt, kind expression",
  "look": {"bg": ["#fdf0e2", "#f2d2ad"], "skin": "#a8714c", "shade": "#8e5d3c", "hair": "#6d6a66", "style": "short", "cloth": "#7a3b2e", "trim": "#e9e4d8", "lips": "#7a3c33", "moustache": true, "glasses": true},
  "face": {"mouth": {"cx": 0.497, "cy": 0.624, "w": 0.117, "h": 0.037}, "eyes": {"left": {"cx": 0.433, "cy": 0.468, "w": 0.06, "h": 0.021}, "right": {"cx": 0.568, "cy": 0.469, "w": 0.057, "h": 0.02}}}
}
---
# Matrices and determinants (p. 1)
Matrix multiplication AB is defined when columns of A = rows of B; in general AB ≠ BA.
Inverse: A⁻¹ = adj(A) / |A|, exists only if |A| ≠ 0 (non-singular). Properties: (AB)⁻¹ = B⁻¹A⁻¹, (Aᵀ)⁻¹ = (A⁻¹)ᵀ, |adj A| = |A|^(n-1).
Solving AX = B: X = A⁻¹B when |A| ≠ 0 (unique solution). If |A| = 0 and (adj A)B ≠ 0, no solution; if (adj A)B = 0, infinitely many or none (check further).
Common mistake: forgetting to transpose the cofactor matrix when writing adj A.

# Continuity and differentiability (p. 2)
f is continuous at a if lim(x→a⁻) f = lim(x→a⁺) f = f(a). Differentiable implies continuous, not the other way round (|x| is continuous but not differentiable at 0).
Chain rule: d/dx f(g(x)) = f'(g(x)) g'(x). Logarithmic differentiation for y = x^x: log y = x log x, so y' = x^x (1 + log x).
Parametric: dy/dx = (dy/dt)/(dx/dt). Second derivative of parametric: d²y/dx² = d/dt(dy/dx) ÷ dx/dt.

# Applications of derivatives (p. 3)
Increasing where f'(x) > 0, decreasing where f'(x) < 0. Critical points where f'(x) = 0.
Second-derivative test: f''(c) < 0 means local maximum, f''(c) > 0 local minimum.
Worked example: a square sheet of side 18 cm, equal squares cut from corners to make an open box. Volume V = x(18 - 2x)². V' = (18 - 2x)(18 - 6x) = 0 gives x = 3 (x = 9 gives zero volume). V'' < 0 at x = 3, so maximum volume = 3 × 12² = 432 cm³.
Rate of change: dA/dt = (dA/dr)(dr/dt). Always write units with the rate.

# Integrals (p. 4)
Standard forms to know by heart: ∫dx/(x² + a²) = (1/a) tan⁻¹(x/a); ∫dx/√(a² - x²) = sin⁻¹(x/a); ∫dx/(x² - a²) = (1/2a) log|(x - a)/(x + a)|.
By parts: ∫u v dx = u∫v dx - ∫(u' ∫v dx) dx. Choose u by ILATE (Inverse trig, Log, Algebraic, Trig, Exponential).
Partial fractions for rational functions; substitution when the derivative of an inner function is present.
Definite integral property: ∫₀^a f(x) dx = ∫₀^a f(a - x) dx. Use it for ∫₀^(π/2) sinⁿx/(sinⁿx + cosⁿx) dx = π/4.

# Differential equations (p. 5)
Order = highest derivative; degree = power of the highest derivative when the equation is polynomial in derivatives.
Variables separable: bring all y to one side, all x to the other, integrate both.
Linear: dy/dx + Py = Q. Integrating factor IF = e^(∫P dx); solution y × IF = ∫(Q × IF) dx + C.
Homogeneous (dy/dx = F(y/x)): put y = vx, then dy/dx = v + x dv/dx.

# Vectors and three-dimensional geometry (p. 6)
Dot product a·b = |a||b| cos θ (zero for perpendicular vectors). Cross product |a × b| = |a||b| sin θ = area of the parallelogram.
Line through point a parallel to b: r = a + λb. Angle between lines: cos θ = |b₁·b₂| / (|b₁||b₂|).
Shortest distance between skew lines: |(a₂ - a₁)·(b₁ × b₂)| / |b₁ × b₂|. If it is zero, the lines intersect.

# Probability (p. 7)
Conditional probability P(A|B) = P(A ∩ B)/P(B). Independent events: P(A ∩ B) = P(A)P(B).
Bayes' theorem: P(Eᵢ|A) = P(Eᵢ)P(A|Eᵢ) / Σ P(Eⱼ)P(A|Eⱼ). Write the events E₁, E₂ and A in words before using it.
Worked example: bag I has 3 red, 4 black; bag II has 5 red, 6 black. A bag is chosen at random and a red ball drawn. P(bag II | red) = (½ × 5/11) / (½ × 3/7 + ½ × 5/11) = 35/68.

# Common doubts and board strategy (p. 8)
"When do I add +C?" In every indefinite integral, never in a definite one.
"How do I know which substitution?" Look for a function and its derivative together (for example x and x², or sin x and cos x).
Board strategy: 6-mark questions are usually integrals, LPP, 3D or matrices; write the method name first, show every line, and box the answer. Read the constraints of an LPP twice and draw the feasible region neatly.
