from math import *
from fractions import Fraction
from itertools import product
import random
from qbank_phy_che import Q, mcq, num

M, B = "mathematics", "biology"
J, N = ["jee"], ["neet"]

def det3(m):
    a, b, c = m
    return a[0]*(b[1]*c[2]-b[2]*c[1]) - a[1]*(b[0]*c[2]-b[2]*c[0]) + a[2]*(b[0]*c[1]-b[1]*c[0])

def simpson(f, a, b, n=2000):
    h = (b - a) / n
    s = f(a) + f(b) + sum((4 if i % 2 else 2) * f(a + i * h) for i in range(1, n))
    return s * h / 3

# ---------------- MATHEMATICS ----------------
num("mat-q001", J, M, "mat-01", "Sets and their representation, union, intersection, complement, power set", 1,
    r"If $n(A) = 20$, $n(B) = 15$ and $n(A\cap B) = 5$, find $n(A\cup B)$.",
    30, r"1. $n(A\cup B) = n(A) + n(B) - n(A\cap B)$.\n2. $= 20 + 15 - 5 = 30$.", 20 + 15 - 5)
num("mat-q002", J, M, "mat-01", "Relations, types of relations, equivalence relations", 2,
    r"How many relations can be defined on a set with $3$ elements?",
    512, r"1. A relation on $A$ is any subset of $A\times A$.\n2. $|A\times A| = 3^2 = 9$.\n3. Number of subsets $= 2^9 = 512$.", 2 ** 9)
num("mat-q003", J, M, "mat-01", "Functions: one-one, into and onto functions, composition of functions", 2,
    r"How many onto (surjective) functions are there from a set of $4$ elements to a set of $2$ elements?",
    14, r"1. Total functions: $2^4 = 16$.\n2. Not onto: functions that send every element to the same single image, $2$ of them.\n3. Onto functions $= 16 - 2 = 14$.",
    sum(1 for f in product([0, 1], repeat=4) if set(f) == {0, 1}))
mcq("mat-q004", J, M, "mat-02", "Algebra of complex numbers, modulus and argument, conjugate", 1,
    r"The modulus of $\dfrac{3+4i}{1-i}$ is",
    [r"$5$", r"$\dfrac{5}{\sqrt2}$", r"$5\sqrt2$", r"$\dfrac52$"], "B",
    r"1. $\left|\dfrac{z_1}{z_2}\right| = \dfrac{|z_1|}{|z_2|}$.\n2. $|3+4i| = 5$ and $|1-i| = \sqrt2$.\n3. Modulus $= \dfrac{5}{\sqrt2}$.")
assert abs(abs((3 + 4j) / (1 - 1j)) - 5 / sqrt(2)) < 1e-12
num("mat-q005", J, M, "mat-02", "Algebra of complex numbers, modulus and argument, conjugate", 1,
    r"Evaluate $(1+i)^8$.",
    16, r"1. $(1+i)^2 = 1 + 2i + i^2 = 2i$.\n2. $(1+i)^8 = (2i)^4 = 16i^4 = 16$.", ((1 + 1j) ** 8).real)
num("mat-q006", J, M, "mat-02", "Relations between roots and coefficients, nature of roots, formation of quadratic equations with given roots", 1,
    r"If $\alpha, \beta$ are the roots of $x^2 - 5x + 6 = 0$, find $\alpha^2 + \beta^2$.",
    13, r"1. $\alpha + \beta = 5$, $\alpha\beta = 6$.\n2. $\alpha^2 + \beta^2 = (\alpha+\beta)^2 - 2\alpha\beta = 25 - 12 = 13$.", 2 ** 2 + 3 ** 2)
mcq("mat-q007", J, M, "mat-02", "Relations between roots and coefficients, nature of roots, formation of quadratic equations with given roots", 1,
    r"For what values of $k$ does $x^2 + kx + 9 = 0$ have equal roots?",
    [r"$k = \pm 3$", r"$k = 6$ only", r"$k = \pm 6$", r"$k = \pm 9$"], "C",
    r"1. Equal roots: discriminant $k^2 - 4(1)(9) = 0$.\n2. $k^2 = 36 \Rightarrow k = \pm 6$.")
num("mat-q008", J, M, "mat-03", "Determinants of order two and three, evaluation, area of triangles using determinants", 1,
    r"Evaluate $\begin{vmatrix} 2 & 1 & 3 \\ 0 & 4 & 5 \\ 1 & 0 & 6 \end{vmatrix}$.",
    41, r"1. Expand along row 1: $2(4\cdot6 - 5\cdot0) - 1(0\cdot6 - 5\cdot1) + 3(0\cdot0 - 4\cdot1)$.\n2. $= 2(24) - 1(-5) + 3(-4) = 48 + 5 - 12 = 41$.", det3([[2, 1, 3], [0, 4, 5], [1, 0, 6]]))
num("mat-q009", J, M, "mat-03", "Adjoint and inverse of a square matrix", 2,
    r"$A$ is a $3\times3$ matrix with $|A| = 4$. Find $|2\,\text{adj}(A)|$.",
    128, r"1. For an $n\times n$ matrix, $|\text{adj}A| = |A|^{n-1} = 4^2 = 16$.\n2. $|kB| = k^n|B|$, so $|2\,\text{adj}A| = 2^3 \times 16 = 128$.", 2 ** 3 * 4 ** 2)
mcq("mat-q010", J, M, "mat-03", "Test of consistency and solution of simultaneous linear equations in two or three variables using matrices", 3,
    r"The system $x + y + z = 6$, $x + 2y + 3z = 14$, $x + 3y + \lambda z = \mu$ fails to have a unique solution when",
    [r"$\lambda = 3$", r"$\lambda = 4$", r"$\lambda = 5$", r"$\mu = 14$"], "C",
    r"1. A unique solution exists iff the coefficient determinant $\neq 0$.\n2. $\Delta = \begin{vmatrix}1&1&1\\1&2&3\\1&3&\lambda\end{vmatrix} = 1(2\lambda - 9) - 1(\lambda - 3) + 1(3 - 2) = \lambda - 5$.\n3. $\Delta = 0 \iff \lambda = 5$ (then there are no or infinitely many solutions depending on $\mu$).")
assert det3([[1, 1, 1], [1, 2, 3], [1, 3, 5]]) == 0 and det3([[1, 1, 1], [1, 2, 3], [1, 3, 4]]) != 0
num("mat-q011", J, M, "mat-04", "Permutation as an arrangement and combination as selection", 1,
    r"In how many distinct ways can the letters of the word BANANA be arranged?",
    60, r"1. $6$ letters with A repeated $3$ times and N repeated $2$ times.\n2. Arrangements $= \dfrac{6!}{3!\,2!} = \dfrac{720}{12} = 60$.", factorial(6) // (factorial(3) * factorial(2)))
num("mat-q012", J, M, "mat-04", "Meaning of P(n, r) and C(n, r), simple applications", 2,
    r"A committee of $3$ is chosen from $5$ men and $4$ women. In how many ways can it include at least one woman?",
    74, r"1. All committees: $\binom93 = 84$.\n2. Committees with no woman: $\binom53 = 10$.\n3. At least one woman: $84 - 10 = 74$.", comb(9, 3) - comb(5, 3))
num("mat-q013", J, M, "mat-05", "General term and middle term", 1,
    r"Find the coefficient of $x^3$ in $(1 + 2x)^6$.",
    160, r"1. General term: $T_{r+1} = \binom6r (2x)^r$.\n2. $r = 3$: $\binom63 \cdot 2^3 = 20 \times 8 = 160$.", comb(6, 3) * 8)
num("mat-q014", J, M, "mat-05", "General term and middle term", 2,
    r"Find the term independent of $x$ in $\left(x + \dfrac{1}{x^2}\right)^9$.",
    84, r"1. $T_{r+1} = \binom9r x^{9-r}x^{-2r} = \binom9r x^{9-3r}$.\n2. Independent of $x$: $9 - 3r = 0 \Rightarrow r = 3$.\n3. Term $= \binom93 = 84$.", comb(9, 3))
num("mat-q015", J, M, "mat-06", "Arithmetic and geometric progressions", 1,
    r"Find the sum of the first $20$ terms of the AP $3, 7, 11, \ldots$",
    820, r"1. $a = 3$, $d = 4$, $n = 20$.\n2. $S_n = \dfrac n2[2a + (n-1)d] = 10[6 + 76] = 820$.", sum(3 + 4 * k for k in range(20)))
num("mat-q016", J, M, "mat-06", "Arithmetic and geometric progressions", 1,
    r"Find the sum to infinity of $1 + \dfrac13 + \dfrac19 + \dfrac1{27} + \cdots$",
    1.5, r"1. GP with $a = 1$, $r = \tfrac13$, $|r| < 1$.\n2. $S_\infty = \dfrac{a}{1-r} = \dfrac{1}{2/3} = \dfrac32 = 1.5$.", 1 / (1 - 1 / 3), tol=1e-9)
num("mat-q017", J, M, "mat-06", "Relation between AM and GM", 2,
    r"Find the minimum value of $x + \dfrac{9}{x}$ for $x > 0$.",
    6, r"1. AM $\geq$ GM: $\dfrac{x + 9/x}{2} \geq \sqrt{x\cdot\dfrac9x} = 3$.\n2. So $x + \dfrac9x \geq 6$, with equality at $x = 3$.", min(x / 100 + 9 / (x / 100) for x in range(1, 2000)), tol=1e-6)
num("mat-q018", J, M, "mat-07", "Limits, continuity and differentiability", 1,
    r"Evaluate $\displaystyle\lim_{x\to0}\dfrac{\sin 3x}{x}$.",
    3, r"1. Write $\dfrac{\sin 3x}{x} = 3\cdot\dfrac{\sin 3x}{3x}$.\n2. As $x\to0$, $\dfrac{\sin 3x}{3x}\to1$, so the limit is $3$.", sin(3e-6) / 1e-6, tol=1e-6)
num("mat-q019", J, M, "mat-07", "Limits, continuity and differentiability", 2,
    r"Evaluate $\displaystyle\lim_{x\to0}\dfrac{1 - \cos x}{x^2}$.",
    0.5, r"1. $1 - \cos x = 2\sin^2\dfrac x2$.\n2. $\dfrac{2\sin^2(x/2)}{x^2} = \dfrac12\left(\dfrac{\sin(x/2)}{x/2}\right)^2 \to \dfrac12$.", (1 - cos(1e-4)) / 1e-8, tol=1e-4)
num("mat-q020", J, M, "mat-07", "Limits, continuity and differentiability", 1,
    r"$f(x) = \dfrac{x^2 - 4}{x - 2}$ for $x \neq 2$ and $f(2) = k$. Find $k$ so that $f$ is continuous at $x = 2$.",
    4, r"1. For $x\neq2$, $f(x) = \dfrac{(x-2)(x+2)}{x-2} = x + 2$.\n2. $\lim_{x\to2} f(x) = 4$, so continuity needs $k = 4$.", (2.000001 ** 2 - 4) / 0.000001, tol=1e-5)
num("mat-q021", J, M, "mat-07", "Differentiation of sum, difference, product and quotient of two functions; trigonometric, inverse trigonometric, logarithmic, exponential, composite and implicit functions; derivatives up to order two", 2,
    r"If $y = x^x$ ($x > 0$), find $\dfrac{dy}{dx}$ at $x = 1$.",
    1, r"1. $\ln y = x\ln x$.\n2. Differentiate: $\dfrac1y\dfrac{dy}{dx} = \ln x + 1$, so $\dfrac{dy}{dx} = x^x(1 + \ln x)$.\n3. At $x = 1$: $1\cdot(1 + 0) = 1$.", ((1 + 1e-7) ** (1 + 1e-7) - 1) / 1e-7, tol=1e-5)
num("mat-q022", J, M, "mat-07", "Applications of derivatives: rate of change, monotonic functions, maxima and minima of functions of one variable", 2,
    r"Find the local maximum value of $f(x) = x^3 - 3x$.",
    2, r"1. $f'(x) = 3x^2 - 3 = 0 \Rightarrow x = \pm1$.\n2. $f''(x) = 6x$; $f''(-1) = -6 < 0$, so $x = -1$ is a local maximum.\n3. $f(-1) = -1 + 3 = 2$.", (-1) ** 3 - 3 * (-1))
mcq("mat-q023", J, M, "mat-07", "Applications of derivatives: rate of change, monotonic functions, maxima and minima of functions of one variable", 1,
    r"The radius of a circle grows at $2\ \text{cm s}^{-1}$. How fast is the area growing when the radius is $5\ \text{cm}$?",
    [r"$10\pi\ \text{cm}^2\text{s}^{-1}$", r"$20\pi\ \text{cm}^2\text{s}^{-1}$", r"$25\pi\ \text{cm}^2\text{s}^{-1}$", r"$50\pi\ \text{cm}^2\text{s}^{-1}$"], "B",
    r"1. $A = \pi r^2 \Rightarrow \dfrac{dA}{dt} = 2\pi r\dfrac{dr}{dt}$.\n2. $= 2\pi(5)(2) = 20\pi\ \text{cm}^2\text{s}^{-1}$.")
num("mat-q024", J, M, "mat-08", "Integration by substitution, by parts and by partial fractions", 2,
    r"Evaluate $\displaystyle\int_0^1 x e^x\,dx$.",
    1, r"1. By parts: $\int xe^x\,dx = xe^x - e^x + C$.\n2. $[xe^x - e^x]_0^1 = (e - e) - (0 - 1) = 1$.", simpson(lambda x: x * exp(x), 0, 1), tol=1e-8)
mcq("mat-q025", J, M, "mat-08", "Fundamental theorem of calculus, properties of definite integrals", 1,
    r"$\displaystyle\int_0^{\pi/2}\sin^2 x\,dx$ equals",
    [r"$\dfrac{\pi}{2}$", r"$1$", r"$\dfrac{\pi}{4}$", r"$\dfrac12$"], "C",
    r"1. $\sin^2x = \dfrac{1 - \cos 2x}{2}$.\n2. $\int_0^{\pi/2}\dfrac{1-\cos2x}{2}dx = \left[\dfrac x2 - \dfrac{\sin2x}{4}\right]_0^{\pi/2} = \dfrac\pi4$.")
assert abs(simpson(lambda x: sin(x) ** 2, 0, pi / 2) - pi / 4) < 1e-9
mcq("mat-q026", J, M, "mat-08", "Evaluation of definite integrals, determining areas of regions bounded by simple curves in standard form", 2,
    r"The area of the region enclosed by $y = x^2$ and $y = x$ is",
    [r"$\dfrac12$", r"$\dfrac13$", r"$\dfrac16$", r"$\dfrac23$"], "C",
    r"1. Intersections: $x^2 = x \Rightarrow x = 0, 1$. On $(0,1)$, $x > x^2$.\n2. Area $= \int_0^1(x - x^2)\,dx = \dfrac12 - \dfrac13 = \dfrac16$.")
assert abs(simpson(lambda x: x - x * x, 0, 1) - 1 / 6) < 1e-12
num("mat-q027", J, M, "mat-09", "Solution of differential equations by the method of separation of variables", 1,
    r"Solve $\dfrac{dy}{dx} = y$ with $y(0) = 2$, and give $y(1)$ to two decimals.",
    5.44, r"1. Separate: $\dfrac{dy}{y} = dx \Rightarrow \ln|y| = x + C$, so $y = Ae^x$.\n2. $y(0) = 2 \Rightarrow A = 2$.\n3. $y(1) = 2e \approx 5.44$.", 2 * e, tol=0.005)
num("mat-q028", J, M, "mat-09", "Solution of homogeneous and linear differential equations of the form dy/dx + p(x) y = q(x)", 2,
    r"Solve $\dfrac{dy}{dx} + y = 1$ with $y(0) = 0$. Find $y(\ln 2)$.",
    0.5, r"1. Integrating factor: $e^{\int1\,dx} = e^x$.\n2. $\dfrac{d}{dx}(ye^x) = e^x \Rightarrow ye^x = e^x + C$.\n3. $y(0) = 0 \Rightarrow C = -1$, so $y = 1 - e^{-x}$.\n4. $y(\ln2) = 1 - \tfrac12 = 0.5$.", 1 - exp(-log(2)), tol=1e-9)
num("mat-q029", J, M, "mat-10", "Straight line: various forms of equations, intersection of lines, angles between two lines, conditions for concurrence, distance of a point from a line, coordinates of centroid, orthocentre and circumcentre of a triangle", 1,
    r"Find the perpendicular distance of the point $(1, 2)$ from the line $3x + 4y - 1 = 0$.",
    2, r"1. $d = \dfrac{|ax_1 + by_1 + c|}{\sqrt{a^2 + b^2}}$.\n2. $d = \dfrac{|3 + 8 - 1|}{5} = \dfrac{10}{5} = 2$.", abs(3 + 8 - 1) / 5)
num("mat-q030", J, M, "mat-10", "Circle: standard form, general form, equation of a circle when the endpoints of a diameter are given, intersection of a line with a circle", 1,
    r"Find the radius of the circle $x^2 + y^2 - 4x + 6y - 12 = 0$.",
    5, r"1. Compare with $x^2 + y^2 + 2gx + 2fy + c = 0$: $g = -2$, $f = 3$, $c = -12$.\n2. Centre $(2, -3)$; $r = \sqrt{g^2 + f^2 - c} = \sqrt{4 + 9 + 12} = 5$.", sqrt(4 + 9 + 12))
num("mat-q031", J, M, "mat-10", "Conic sections: parabola, ellipse and hyperbola in standard forms", 1,
    r"Find the length of the latus rectum of the parabola $y^2 = 12x$.",
    12, r"1. Compare with $y^2 = 4ax$: $4a = 12$, $a = 3$, focus $(3, 0)$.\n2. Latus rectum $= 4a = 12$.", 12)
num("mat-q032", J, M, "mat-10", "Conic sections: parabola, ellipse and hyperbola in standard forms", 2,
    r"Find the eccentricity of the ellipse $\dfrac{x^2}{25} + \dfrac{y^2}{16} = 1$.",
    0.6, r"1. $a^2 = 25$, $b^2 = 16$ with $a > b$.\n2. $e = \sqrt{1 - \dfrac{b^2}{a^2}} = \sqrt{1 - \dfrac{16}{25}} = \dfrac35 = 0.6$.", sqrt(1 - 16 / 25), tol=1e-9)
mcq("mat-q033", J, M, "mat-10", "Conic sections: parabola, ellipse and hyperbola in standard forms", 2,
    r"The eccentricity of the hyperbola $\dfrac{x^2}{9} - \dfrac{y^2}{16} = 1$ is",
    [r"$\dfrac54$", r"$\dfrac53$", r"$\dfrac{\sqrt7}{3}$", r"$\dfrac43$"], "B",
    r"1. $e = \sqrt{1 + \dfrac{b^2}{a^2}} = \sqrt{1 + \dfrac{16}{9}} = \sqrt{\dfrac{25}{9}} = \dfrac53$.")
num("mat-q034", J, M, "mat-11", "Coordinates of a point in space, distance between two points, section formula", 1,
    r"Find the distance between the points $(1, 2, 3)$ and $(4, 6, 15)$.",
    13, r"1. Differences: $3, 4, 12$.\n2. $d = \sqrt{9 + 16 + 144} = \sqrt{169} = 13$.", sqrt(9 + 16 + 144))
num("mat-q035", J, M, "mat-11", "Skew lines, shortest distance between them and its equation", 3,
    r"Find the shortest distance between the lines $\vec r = t\,\hat i$ and $\vec r = 2\hat k + s\,\hat j$, where $t, s \in \mathbb{R}$.",
    2, r"1. Line 1: point $A(0,0,0)$, direction $\vec b_1 = \hat i$. Line 2: point $B(0,0,2)$, direction $\vec b_2 = \hat j$.\n2. $\vec b_1\times\vec b_2 = \hat k$, $|\hat k| = 1$; $\overrightarrow{AB} = 2\hat k$.\n3. $d = \dfrac{|\overrightarrow{AB}\cdot(\vec b_1\times\vec b_2)|}{|\vec b_1\times\vec b_2|} = \dfrac{2}{1} = 2$.", 2)
mcq("mat-q036", J, M, "mat-12", "Scalar and vector products", 2,
    r"For $\vec a = \hat i + 2\hat j + 2\hat k$ and $\vec b = 2\hat i - \hat j + 2\hat k$, the area of the parallelogram with adjacent sides $\vec a$ and $\vec b$ is",
    [r"$\sqrt{65}$", r"$9$", r"$\sqrt{41}$", r"$4$"], "A",
    r"1. $\vec a\times\vec b = \begin{vmatrix}\hat i&\hat j&\hat k\\1&2&2\\2&-1&2\end{vmatrix} = (4+2)\hat i - (2-4)\hat j + (-1-4)\hat k = 6\hat i + 2\hat j - 5\hat k$.\n2. Area $= |\vec a\times\vec b| = \sqrt{36 + 4 + 25} = \sqrt{65}$.")
_a, _b = (1, 2, 2), (2, -1, 2)
_c = (_a[1]*_b[2]-_a[2]*_b[1], _a[2]*_b[0]-_a[0]*_b[2], _a[0]*_b[1]-_a[1]*_b[0])
assert _c == (6, 2, -5) and sum(x * x for x in _c) == 65
num("mat-q037", J, M, "mat-13", "Measures of dispersion: mean, median, mode of grouped and ungrouped data, standard deviation, variance and mean deviation", 1,
    r"Find the variance of the data $2, 4, 6, 8, 10$.",
    8, r"1. Mean $= 30/5 = 6$.\n2. Squared deviations: $16, 4, 0, 4, 16$; sum $= 40$.\n3. Variance $= 40/5 = 8$.", sum((x - 6) ** 2 for x in [2, 4, 6, 8, 10]) / 5)
mcq("mat-q038", J, M, "mat-13", "Probability of an event, addition and multiplication theorems, Bayes' theorem", 1,
    r"Two fair dice are thrown. The probability that the sum is $7$ is",
    [r"$\dfrac{1}{6}$", r"$\dfrac{5}{36}$", r"$\dfrac{7}{36}$", r"$\dfrac{1}{12}$"], "A",
    r"1. Favourable outcomes: $(1,6),(2,5),(3,4),(4,3),(5,2),(6,1)$, i.e. $6$.\n2. $P = 6/36 = 1/6$.")
assert Fraction(sum(1 for a, b in product(range(1, 7), repeat=2) if a + b == 7), 36) == Fraction(1, 6)
num("mat-q039", J, M, "mat-13", "Probability of an event, addition and multiplication theorems, Bayes' theorem", 2,
    r"Bag I has $3$ red and $2$ black balls; bag II has $2$ red and $3$ black balls. A bag is chosen at random and one ball drawn is red. Find the probability that it came from bag I.",
    0.6, r"1. $P(R|I) = \tfrac35$, $P(R|II) = \tfrac25$, $P(I) = P(II) = \tfrac12$.\n2. Bayes: $P(I|R) = \dfrac{\tfrac12\cdot\tfrac35}{\tfrac12\cdot\tfrac35 + \tfrac12\cdot\tfrac25} = \dfrac{3}{5}$.\n3. $= 0.6$.", float(Fraction(1, 2) * Fraction(3, 5) / (Fraction(1, 2) * Fraction(3, 5) + Fraction(1, 2) * Fraction(2, 5))), tol=1e-12)
num("mat-q040", J, M, "mat-13", "Probability distribution of a random variable", 2,
    r"A fair coin is tossed $10$ times. $X$ is the number of heads. Find the variance of $X$.",
    2.5, r"1. $X$ is binomial with $n = 10$, $p = \tfrac12$.\n2. $\text{Var}(X) = np(1-p) = 10\cdot\tfrac12\cdot\tfrac12 = 2.5$.", sum(comb(10, k) * (k - 5) ** 2 for k in range(11)) / 2 ** 10, tol=1e-12)
num("mat-q041", J, M, "mat-14", "Trigonometric identities and trigonometric functions", 1,
    r"Find the maximum value of $3\sin x + 4\cos x$.",
    5, r"1. $a\sin x + b\cos x = \sqrt{a^2+b^2}\,\sin(x + \varphi)$.\n2. Maximum $= \sqrt{9 + 16} = 5$.", max(3 * sin(t / 1000) + 4 * cos(t / 1000) for t in range(6284)), tol=1e-5)
mcq("mat-q042", J, M, "mat-14", "Inverse trigonometric functions and their properties", 3,
    r"$\tan^{-1}1 + \tan^{-1}2 + \tan^{-1}3$ equals",
    [r"$\dfrac{\pi}{2}$", r"$\dfrac{3\pi}{4}$", r"$\dfrac{\pi}{4}$", r"$\pi$"], "D",
    r"1. Since $2\cdot3 > 1$: $\tan^{-1}2 + \tan^{-1}3 = \pi + \tan^{-1}\dfrac{2+3}{1-6} = \pi + \tan^{-1}(-1) = \dfrac{3\pi}{4}$.\n2. Adding $\tan^{-1}1 = \dfrac\pi4$ gives $\pi$.")
assert abs(atan(1) + atan(2) + atan(3) - pi) < 1e-12
num("mat-q043", J, M, "mat-14", "Trigonometric identities and trigonometric functions", 1,
    r"How many solutions does $\sin x = \dfrac12$ have in $[0, 2\pi]$?",
    2, r"1. $\sin x > 0$ in quadrants I and II.\n2. Solutions: $x = \dfrac\pi6$ and $x = \dfrac{5\pi}{6}$, so $2$ solutions.", 2)

# ---------------- BIOLOGY ----------------
mcq("bio-q001", N, B, "bio-01", "What is living, biodiversity, need for classification, taxonomy and systematics, concept of species and taxonomical hierarchy, binomial nomenclature", 1,
    r"Which sequence of taxonomic categories runs from the most inclusive to the least inclusive?",
    [r"Kingdom, Phylum, Class, Order, Family, Genus, Species", r"Kingdom, Class, Phylum, Family, Order, Genus, Species", r"Species, Genus, Family, Order, Class, Phylum, Kingdom", r"Kingdom, Phylum, Order, Class, Family, Genus, Species"], "A",
    r"1. Higher categories include more organisms with fewer shared traits.\n2. Descending order: Kingdom > Phylum (Division for plants) > Class > Order > Family > Genus > Species.\n3. The list starting with Species has the right categories but in the reverse direction.")
mcq("bio-q002", N, B, "bio-01", "Five kingdom classification: Monera, Protista and Fungi; lichens; viruses and viroids", 1,
    r"Viroids differ from viruses because viroids",
    [r"have DNA without a protein coat", r"have free RNA without a protein coat", r"have a protein coat but no nucleic acid", r"are bacteria without a cell wall"], "B",
    r"1. Viroids (discovered by T.O. Diener, causing potato spindle tuber disease) are small, free RNA molecules.\n2. Unlike viruses, they lack a protein capsid.\n3. Infectious proteins without nucleic acid are prions, not viroids.")
mcq("bio-q003", N, B, "bio-01", "Plant kingdom: algae, bryophytes, pteridophytes, gymnosperms (salient features and examples)", 1,
    r"In bryophytes, the dominant, independent phase of the life cycle is the",
    [r"sporophyte", r"gametophyte", r"protonema only", r"embryo"], "B",
    r"1. The main moss or liverwort plant body is haploid and produces gametes: it is the gametophyte.\n2. The sporophyte is attached to and nutritionally dependent on the gametophyte.\n3. In pteridophytes onwards, the sporophyte becomes dominant.")
mcq("bio-q004", N, B, "bio-01", "Animal kingdom: salient features and classification of non-chordates up to phyla and chordates up to class level", 2,
    r"In which group does the notochord extend from head to tail and persist throughout life?",
    [r"Urochordata", r"Vertebrata", r"Cephalochordata", r"Hemichordata"], "C",
    r"1. Urochordata: notochord only in the larval tail.\n2. Vertebrata: notochord in the embryo, replaced by the vertebral column in adults.\n3. Cephalochordata (e.g. *Branchiostoma*): notochord runs head to tail and persists for life.\n4. Hemichordata has a stomochord, not a true notochord.")
mcq("bio-q005", N, B, "bio-02", "Families: Malvaceae, Cruciferae, Leguminosae, Compositae, Gramineae (as per syllabus)", 2,
    r"Diadelphous stamens arranged as $(9) + 1$ are characteristic of the family",
    [r"Solanaceae", r"Liliaceae", r"Fabaceae", r"Brassicaceae"], "C",
    r"1. In Fabaceae (pea family), nine stamens fuse by their filaments and one is free.\n2. This gives two bundles, $(9) + 1$: diadelphous.\n3. Solanaceae stamens are epipetalous; Brassicaceae are tetradynamous.")
mcq("bio-q006", N, B, "bio-02", "Anatomy and functions of tissues and tissue systems in flowering plants", 2,
    r"Which feature distinguishes a typical monocot stem in transverse section?",
    [r"Vascular bundles arranged in a ring, open", r"Scattered, closed vascular bundles with a sclerenchymatous sheath", r"Distinct pith and endodermis with casparian strips", r"Radial vascular bundles"], "B",
    r"1. Monocot stems have many vascular bundles scattered through the ground tissue.\n2. Each bundle is conjoint and closed (no cambium) and is enclosed by a sclerenchymatous bundle sheath.\n3. A ring of open bundles is typical of dicot stems; radial bundles are found in roots.")
mcq("bio-q007", N, B, "bio-02", "Animal tissues; morphology, anatomy and functions of organ systems of an insect (cockroach)", 1,
    r"In the cockroach, excretion is carried out mainly by",
    [r"nephridia", r"green glands", r"Malpighian tubules", r"flame cells"], "C",
    r"1. Cockroach Malpighian tubules lie at the junction of midgut and hindgut.\n2. They absorb nitrogenous wastes and convert them to uric acid (uricotelism).\n3. Nephridia occur in annelids, green glands in prawns, flame cells in flatworms.")
mcq("bio-q008", N, B, "bio-03", "Cell envelope, cell membrane, cell wall, cell organelles: structure and function", 1,
    r"Prokaryotic ribosomes are of the type",
    [r"80S, made of 60S and 40S", r"70S, made of 50S and 30S", r"70S, made of 40S and 30S", r"80S, made of 50S and 30S"], "B",
    r"1. Prokaryotes have 70S ribosomes with 50S and 30S subunits.\n2. S (Svedberg) values reflect sedimentation, so they are not additive: $50 + 30 \neq 70$.\n3. Eukaryotic cytoplasmic ribosomes are 80S (60S + 40S).")
mcq("bio-q009", N, B, "bio-03", "Cell envelope, cell membrane, cell wall, cell organelles: structure and function", 1,
    r"The main site of lipid (including steroid) synthesis in animal cells is the",
    [r"rough endoplasmic reticulum", r"Golgi apparatus", r"smooth endoplasmic reticulum", r"lysosome"], "C",
    r"1. SER lacks ribosomes and holds enzymes for lipid and steroid synthesis.\n2. RER makes proteins; Golgi modifies and packages; lysosomes digest.")
mcq("bio-q010", N, B, "bio-03", "Cell division: cell cycle, mitosis, meiosis and their significance", 2,
    r"A diploid cell has $2n = 16$ chromosomes and $2C$ DNA in $G_1$. After S phase, its chromosome number and DNA content are",
    [r"$32$ and $4C$", r"$16$ and $2C$", r"$16$ and $4C$", r"$8$ and $2C$"], "C",
    r"1. S phase replicates DNA, so the content doubles from $2C$ to $4C$.\n2. Each chromosome now has two sister chromatids joined at the centromere, so the chromosome number stays $16$.")
mcq("bio-q011", N, B, "bio-03", "Cell division: cell cycle, mitosis, meiosis and their significance", 1,
    r"Crossing over between homologous chromosomes takes place during",
    [r"leptotene", r"zygotene", r"pachytene", r"diakinesis"], "C",
    r"1. Synapsis begins in zygotene, forming bivalents.\n2. In pachytene, non-sister chromatids exchange segments (recombinase-mediated crossing over).\n3. Chiasmata become visible in diplotene and terminalise in diakinesis.")
num("bio-q012", N, B, "bio-03", "Cell division: cell cycle, mitosis, meiosis and their significance", 1,
    r"How many rounds of mitosis are needed for one cell to produce $64$ cells?",
    6, r"1. Each mitotic round doubles the number of cells: after $k$ rounds there are $2^k$ cells.\n2. $2^k = 64 \Rightarrow k = 6$.", log2(64))
mcq("bio-q013", N, B, "bio-03", "Biomolecules: proteins, carbohydrates, lipids, nucleic acids; enzymes: types, properties, enzyme action, classification and nomenclature", 2,
    r"Malonate inhibits succinate dehydrogenase because it",
    [r"denatures the enzyme", r"resembles succinate and competes for the active site", r"binds an allosteric site irreversibly", r"removes the enzyme's cofactor"], "B",
    r"1. Malonate is structurally similar to succinate.\n2. It binds the active site without reacting, blocking substrate binding: competitive inhibition.\n3. Raising the succinate concentration can overcome it.")
mcq("bio-q014", N, B, "bio-04", "Photosynthesis: site, pigments, photochemical and biosynthetic phases, cyclic and non-cyclic photophosphorylation, chemiosmotic hypothesis, photorespiration, C3 and C4 pathways, factors affecting photosynthesis", 1,
    r"In C$_4$ plants, the first stable product of CO$_2$ fixation in mesophyll cells is",
    [r"3-phosphoglyceric acid", r"oxaloacetic acid", r"ribulose bisphosphate", r"malic acid"], "B",
    r"1. PEP carboxylase fixes CO$_2$ (as $\text{HCO}_3^-$) onto phosphoenolpyruvate in mesophyll cells.\n2. The product, the 4-carbon oxaloacetic acid (OAA), gives the pathway its name.\n3. OAA is then converted to malate or aspartate and sent to bundle-sheath cells.")
num("bio-q015", N, B, "bio-04", "Photosynthesis: site, pigments, photochemical and biosynthetic phases, cyclic and non-cyclic photophosphorylation, chemiosmotic hypothesis, photorespiration, C3 and C4 pathways, factors affecting photosynthesis", 2,
    r"How many ATP molecules does the Calvin cycle use to make one molecule of glucose?",
    18, r"1. Each CO$_2$ fixed needs $3$ ATP and $2$ NADPH (carboxylation, reduction, regeneration of RuBP).\n2. Glucose has $6$ carbons, so $6$ turns: $6 \times 3 = 18$ ATP (and $12$ NADPH).", 6 * 3)
num("bio-q016", N, B, "bio-04", "Respiration: exchange of gases, glycolysis, fermentation, TCA cycle, electron transport system, energy relations, amphibolic pathways, respiratory quotient", 1,
    r"What is the respiratory quotient (RQ) for complete aerobic oxidation of glucose?",
    1, r"1. $\text{C}_6\text{H}_{12}\text{O}_6 + 6\text{O}_2 \rightarrow 6\text{CO}_2 + 6\text{H}_2\text{O}$.\n2. RQ $= \dfrac{\text{CO}_2 \text{ evolved}}{\text{O}_2 \text{ consumed}} = \dfrac66 = 1$.\n3. (Fats give about $0.7$; organic acids give more than $1$.)", 6 / 6)
mcq("bio-q017", N, B, "bio-04", "Plant growth and development: phases of growth, growth rate, differentiation, dedifferentiation, redifferentiation, plant growth regulators (auxin, gibberellin, cytokinin, ethylene, ABA)", 1,
    r"Which plant growth regulator is a gas that promotes fruit ripening?",
    [r"Gibberellin", r"Ethylene", r"Abscisic acid", r"Cytokinin"], "B",
    r"1. Ethylene is a simple gaseous hormone.\n2. It increases respiration rate during ripening (climacteric) and is used to ripen fruits commercially, e.g. via ethephon.")
num("bio-q018", N, B, "bio-05", "Breathing and respiration: respiratory organs in animals, human respiratory system, mechanism of breathing, exchange and transport of gases, regulation, respiratory volumes and disorders", 2,
    r"A person has tidal volume $500\ \text{mL}$, inspiratory reserve volume $3000\ \text{mL}$, and expiratory reserve volume $1100\ \text{mL}$. Find the vital capacity (in mL).",
    4600, r"1. Vital capacity = maximum air breathed out after a maximum inspiration $= \text{TV} + \text{IRV} + \text{ERV}$.\n2. $= 500 + 3000 + 1100 = 4600$ mL.", 500 + 3000 + 1100, unit_label="mL")
num("bio-q019", N, B, "bio-05", "Body fluids and circulation: blood composition, blood groups, coagulation, lymph, human heart and blood vessels, cardiac cycle, cardiac output, ECG, double circulation, disorders", 1,
    r"Heart rate is $72$ beats per minute and stroke volume is $70\ \text{mL}$. Find the cardiac output (in mL per minute).",
    5040, r"1. Cardiac output $= \text{stroke volume} \times \text{heart rate}$.\n2. $= 70 \times 72 = 5040$ mL min$^{-1}$ (about $5$ L).", 70 * 72, unit_label="mL min^-1")
mcq("bio-q020", N, B, "bio-05", "Body fluids and circulation: blood composition, blood groups, coagulation, lymph, human heart and blood vessels, cardiac cycle, cardiac output, ECG, double circulation, disorders", 1,
    r"In a normal ECG, the QRS complex represents",
    [r"atrial depolarisation", r"ventricular depolarisation", r"ventricular repolarisation", r"atrial repolarisation"], "B",
    r"1. P wave: atrial depolarisation.\n2. QRS complex: ventricular depolarisation, which starts ventricular contraction.\n3. T wave: ventricular repolarisation.")
num("bio-q021", N, B, "bio-05", "Excretory products and their elimination: human excretory system, urine formation, osmoregulation, regulation of kidney function, role of other organs, disorders, dialysis", 2,
    r"A healthy adult's glomerular filtration rate is about $125\ \text{mL min}^{-1}$. How much filtrate (in litres, nearest whole number) is formed per day?",
    180, r"1. Per day: $125 \times 60 \times 24 = 180000$ mL.\n2. $= 180$ L, of which about $99\%$ is reabsorbed by the tubules.", 125 * 60 * 24 / 1000, tol=0.5, unit_label="L")
mcq("bio-q022", N, B, "bio-05", "Locomotion and movement: types of movement, skeletal muscle, contractile proteins, muscle contraction, skeletal system, joints, disorders", 2,
    r"During contraction of a skeletal muscle fibre, which band keeps the same length?",
    [r"I band", r"H zone", r"A band", r"The whole sarcomere"], "C",
    r"1. In the sliding filament model, thin (actin) filaments slide over thick (myosin) filaments.\n2. The A band equals the length of the thick filaments, which do not shorten, so it stays the same.\n3. I band and H zone narrow; the sarcomere shortens.")
mcq("bio-q023", N, B, "bio-05", "Neural control and coordination: neuron and nerves, nervous system in humans, generation and conduction of nerve impulse", 2,
    r"The sodium-potassium pump helps maintain the resting membrane potential by moving",
    [r"$3\ \text{Na}^+$ in and $2\ \text{K}^+$ out", r"$3\ \text{Na}^+$ out and $2\ \text{K}^+$ in", r"$2\ \text{Na}^+$ out and $3\ \text{K}^+$ in", r"equal numbers of $\text{Na}^+$ and $\text{K}^+$ out"], "B",
    r"1. The Na$^+$/K$^+$-ATPase uses one ATP to pump $3\ \text{Na}^+$ out and $2\ \text{K}^+$ in.\n2. This keeps $\text{Na}^+$ high outside and $\text{K}^+$ high inside, so the inside is negative at rest (polarised).")
mcq("bio-q024", N, B, "bio-05", "Chemical coordination and regulation: endocrine glands and hormones, mechanism of hormone action, hypo- and hyperactivity disorders", 2,
    r"Addison's disease results from reduced secretion of hormones by the",
    [r"adrenal medulla", r"thyroid", r"adrenal cortex", r"anterior pituitary only"], "C",
    r"1. The adrenal cortex secretes glucocorticoids (cortisol) and mineralocorticoids (aldosterone).\n2. Their deficiency causes Addison's disease: weakness, low blood pressure, weight loss, skin pigmentation.")
num("bio-q025", N, B, "bio-06", "Sexual reproduction in flowering plants: flower structure, development of gametophytes, pollination, outbreeding devices, pollen-pistil interaction, double fertilisation, endosperm and embryo development, seed and fruit, apomixis, parthenocarpy, polyembryony", 2,
    r"Leaf cells of an angiosperm have $24$ chromosomes. How many chromosomes are in its endosperm cells?",
    36, r"1. Leaf cells are diploid: $2n = 24$, so $n = 12$.\n2. Endosperm forms when a male gamete ($n$) fuses with the two polar nuclei ($2n$): triple fusion gives $3n$.\n3. $3 \times 12 = 36$.", 24 // 2 * 3)
num("bio-q026", N, B, "bio-06", "Human reproduction: male and female reproductive systems, gametogenesis, menstrual cycle, fertilisation, embryo development up to blastocyst, implantation, pregnancy and placenta, parturition, lactation", 2,
    r"How many functional sperms are formed from $25$ primary spermatocytes?",
    100, r"1. Each primary spermatocyte ($2n$) undergoes meiosis to give $4$ haploid spermatids.\n2. Each spermatid matures into one sperm.\n3. $25 \times 4 = 100$. (In contrast, one primary oocyte yields one ovum.)", 25 * 4)
mcq("bio-q027", N, B, "bio-06", "Reproductive health: need, STDs, birth control, MTP, amniocentesis, infertility and assisted reproductive technologies", 2,
    r"Transfer of an early embryo with up to $8$ blastomeres into the fallopian tube is called",
    [r"GIFT", r"ZIFT", r"IUT", r"ICSI"], "B",
    r"1. ZIFT: zygote intra-fallopian transfer of a zygote or early embryo (up to 8 blastomeres).\n2. IUT transfers embryos with more than 8 blastomeres into the uterus.\n3. GIFT transfers an ovum, and ICSI injects a sperm directly into an ovum.")
num("bio-q028", N, B, "bio-07", "Mendelian inheritance, deviations: incomplete dominance, co-dominance, multiple alleles (ABO blood groups), pleiotropy, polygenic inheritance", 2,
    r"In a dihybrid cross $TtRr \times TtRr$ with independent assortment, what fraction of the offspring is $TtRr$?",
    0.25, r"1. $P(Tt) = \tfrac12$ from $Tt \times Tt$; $P(Rr) = \tfrac12$ likewise.\n2. Independent genes: $P(TtRr) = \tfrac12 \times \tfrac12 = \tfrac14 = 0.25$ ($4$ of the $16$ boxes).",
    sum(1 for a, b, c, d in product("Tt", "Tt", "Rr", "Rr") if {a, b} == {"T", "t"} and {c, d} == {"R", "r"}) / 16, tol=1e-12)
mcq("bio-q029", N, B, "bio-07", "Mendelian inheritance, deviations: incomplete dominance, co-dominance, multiple alleles (ABO blood groups), pleiotropy, polygenic inheritance", 1,
    r"Red ($RR$) and white ($rr$) snapdragons give pink F$_1$. The F$_2$ phenotypic ratio is",
    [r"$3:1$", r"$1:2:1$", r"$9:3:3:1$", r"$1:1$"], "B",
    r"1. Incomplete dominance: heterozygote $Rr$ is intermediate (pink).\n2. $Rr \times Rr$ gives $RR : Rr : rr = 1:2:1$.\n3. Each genotype has its own phenotype, so red : pink : white $= 1:2:1$.")
num("bio-q030", N, B, "bio-07", "Mendelian inheritance, deviations: incomplete dominance, co-dominance, multiple alleles (ABO blood groups), pleiotropy, polygenic inheritance", 2,
    r"Parents with genotypes $I^Ai$ and $I^Bi$ have children. How many different ABO blood groups are possible among them?",
    4, r"1. Gametes: $I^A, i$ and $I^B, i$.\n2. Offspring: $I^AI^B$ (AB), $I^Ai$ (A), $I^Bi$ (B), $ii$ (O).\n3. All four blood groups are possible, each with probability $\tfrac14$.",
    len({"".join(sorted(g)) for g in product(["A", "o"], ["B", "o"])}))
mcq("bio-q031", N, B, "bio-07", "Chromosome theory of inheritance, linkage and crossing over, sex determination, sex-linked inheritance (haemophilia, colour blindness), Mendelian and chromosomal disorders", 2,
    r"A colour-blind man marries a woman with normal vision who is not a carrier. Which statement about their children is correct?",
    [r"All sons are colour-blind", r"All daughters are carriers and all sons have normal vision", r"Half the daughters are colour-blind", r"All children have normal vision and none are carriers"], "B",
    r"1. Colour blindness is X-linked recessive. Father $X^cY$, mother $XX$.\n2. Daughters receive $X^c$ from father and $X$ from mother: $XX^c$, carriers with normal vision.\n3. Sons receive $Y$ from father and $X$ from mother: normal.")
num("bio-q032", N, B, "bio-07", "Molecular basis: DNA as genetic material, structure of DNA and RNA, DNA packaging, replication, central dogma, transcription, genetic code, translation, lac operon, Human Genome Project, DNA fingerprinting", 1,
    r"A double-stranded DNA sample has $20\%$ adenine. What percentage is cytosine?",
    30, r"1. Chargaff's rule: A = T and G = C.\n2. A + T $= 40\%$, so G + C $= 60\%$.\n3. C $= 30\%$.", (100 - 2 * 20) / 2, unit_label="%")
mcq("bio-q033", N, B, "bio-07", "Molecular basis: DNA as genetic material, structure of DNA and RNA, DNA packaging, replication, central dogma, transcription, genetic code, translation, lac operon, Human Genome Project, DNA fingerprinting", 1,
    r"Which codon codes for methionine and also acts as the start codon?",
    [r"UAA", r"AUG", r"UGA", r"GUG only"], "B",
    r"1. AUG codes for methionine and initiates translation.\n2. UAA, UAG and UGA are stop codons that code for no amino acid.")
mcq("bio-q034", N, B, "bio-07", "Molecular basis: DNA as genetic material, structure of DNA and RNA, DNA packaging, replication, central dogma, transcription, genetic code, translation, lac operon, Human Genome Project, DNA fingerprinting", 2,
    r"In the *lac* operon of *E. coli*, transcription of the structural genes is switched on when",
    [r"the repressor binds the operator", r"the inducer binds the repressor and inactivates it", r"glucose is abundant and lactose is absent", r"the $i$ gene is deleted along with the promoter"], "B",
    r"1. The $i$ gene makes a repressor that binds the operator and blocks RNA polymerase.\n2. Lactose (as allolactose) acts as inducer: it binds the repressor, changing its shape so it cannot bind the operator.\n3. RNA polymerase then transcribes $z$, $y$ and $a$ genes. This is negative regulation.")
num("bio-q035", N, B, "bio-07", "Evolution: origin of life, evidences, Darwin's contribution, modern synthetic theory, mechanism of evolution, gene flow and genetic drift, Hardy-Weinberg principle, adaptive radiation, human evolution", 3,
    r"In a population in Hardy-Weinberg equilibrium, $16\%$ of individuals show a recessive trait. Find the frequency of heterozygous carriers (as a decimal).",
    0.48, r"1. $q^2 = 0.16 \Rightarrow q = 0.4$.\n2. $p = 1 - q = 0.6$.\n3. Carriers: $2pq = 2(0.6)(0.4) = 0.48$.", 2 * 0.6 * sqrt(0.16), tol=1e-9)
mcq("bio-q036", N, B, "bio-07", "Evolution: origin of life, evidences, Darwin's contribution, modern synthetic theory, mechanism of evolution, gene flow and genetic drift, Hardy-Weinberg principle, adaptive radiation, human evolution", 1,
    r"Darwin's finches of the Galapagos Islands are an example of",
    [r"convergent evolution", r"adaptive radiation", r"industrial melanism", r"genetic drift only"], "B",
    r"1. From one ancestral seed-eating finch, many species evolved with different beaks suited to different foods.\n2. Evolution of diverse forms from a common ancestor, radiating into different habitats, is adaptive radiation.")
mcq("bio-q037", N, B, "bio-08", "Health and disease: pathogens and parasites causing human diseases (malaria, dengue, chikungunya, filariasis, ascariasis, typhoid, pneumonia, common cold, amoebiasis, ringworm), basic concepts of immunology, vaccines, cancer, HIV and AIDS, adolescence, drug and alcohol abuse", 1,
    r"The infective stage of *Plasmodium* injected into humans by a female *Anopheles* mosquito is the",
    [r"merozoite", r"gametocyte", r"sporozoite", r"trophozoite"], "C",
    r"1. Sporozoites develop in the mosquito and collect in its salivary glands.\n2. A bite injects them into human blood; they first multiply in liver cells, then infect RBCs as merozoites.")
mcq("bio-q038", N, B, "bio-08", "Health and disease: pathogens and parasites causing human diseases (malaria, dengue, chikungunya, filariasis, ascariasis, typhoid, pneumonia, common cold, amoebiasis, ringworm), basic concepts of immunology, vaccines, cancer, HIV and AIDS, adolescence, drug and alcohol abuse", 2,
    r"Colostrum gives a newborn passive immunity mainly through antibodies of class",
    [r"IgG", r"IgA", r"IgM", r"IgE"], "B",
    r"1. The first milk (colostrum) is rich in IgA.\n2. These ready-made antibodies protect the infant's gut: this is naturally acquired passive immunity.\n3. IgG crosses the placenta before birth.")
mcq("bio-q039", N, B, "bio-08", "Microbes in human welfare: household food processing, industrial production, sewage treatment, energy generation, biocontrol agents and biofertilisers", 2,
    r"Which pair of bioactive molecule and source organism is correct?",
    [r"Statins: *Trichoderma polysporum*", r"Cyclosporin A: *Monascus purpureus*", r"Streptokinase: *Streptococcus*", r"Citric acid: *Lactobacillus*"], "C",
    r"1. Streptokinase (a clot buster) comes from *Streptococcus*.\n2. Statins come from the yeast *Monascus purpureus*; cyclosporin A from *Trichoderma polysporum*; citric acid from *Aspergillus niger*.")
num("bio-q040", N, B, "bio-09", "Principles and processes of biotechnology: genetic engineering (recombinant DNA technology)", 2,
    r"EcoRI recognises the 6-base-pair sequence GAATTC. In random DNA with equal base frequencies, on average once in how many base pairs would this site occur?",
    4096, r"1. Each position matches with probability $\tfrac14$.\n2. A specific 6-bp sequence: $(\tfrac14)^6 = \tfrac{1}{4096}$.\n3. Expected once every $4^6 = 4096$ bp.", 4 ** 6, unit_label="bp")
num("bio-q041", N, B, "bio-09", "Principles and processes of biotechnology: genetic engineering (recombinant DNA technology)", 1,
    r"Starting with one double-stranded DNA molecule, how many copies are present after $5$ ideal PCR cycles?",
    32, r"1. Each cycle (denaturation, annealing, extension) doubles the number of copies.\n2. After $n$ cycles: $2^n = 2^5 = 32$.", 2 ** 5)
mcq("bio-q042", N, B, "bio-09", "Application of biotechnology in health and agriculture: human insulin and vaccine production, gene therapy, genetically modified organisms, Bt crops, transgenic animals, biosafety issues, biopiracy and patents", 2,
    r"Bt toxin does not kill the *Bacillus thuringiensis* bacterium that produces it because",
    [r"the bacterium has toxin-specific antibodies", r"the toxin exists as an inactive protoxin that is activated only in an insect's alkaline gut", r"the toxin is secreted only after the bacterium dies", r"the bacterium lacks a cell membrane"], "B",
    r"1. Bt protein is made as an inactive crystal (protoxin).\n2. In the insect midgut, the alkaline pH solubilises it and it becomes active, binding gut epithelial cells and making pores.\n3. The cells swell and lyse, killing the larva.")
mcq("bio-q043", N, B, "bio-09", "Application of biotechnology in health and agriculture: human insulin and vaccine production, gene therapy, genetically modified organisms, Bt crops, transgenic animals, biosafety issues, biopiracy and patents", 2,
    r"In producing human insulin by recombinant DNA technology (Eli Lilly, 1983), the approach used was to",
    [r"express proinsulin and remove the C-peptide", r"make chains A and B separately in *E. coli* and join them by disulphide bonds", r"extract insulin from transgenic cattle", r"use RNA interference in pancreatic cells"], "B",
    r"1. DNA sequences for insulin's A and B chains were introduced into plasmids of *E. coli*.\n2. The chains were produced separately, extracted, and combined by creating disulphide bridges.\n3. This avoided processing proinsulin's C-peptide.")
num("bio-q044", N, B, "bio-10", "Ecosystem: patterns, components, productivity, decomposition, energy flow, pyramids of number, biomass and energy", 1,
    r"Producers in a food chain fix $10{,}000\ \text{J}$ of energy. Using the $10\%$ law, how much energy (in J) reaches tertiary consumers?",
    10, r"1. Producers $\to$ primary consumers: $1000$ J.\n2. $\to$ secondary consumers: $100$ J.\n3. $\to$ tertiary consumers: $10$ J.", 10000 * 0.1 ** 3, tol=1e-9, unit_label="J")
mcq("bio-q045", N, B, "bio-10", "Organisms and environment: population interactions (mutualism, competition, predation, parasitism), population ecology (growth, birth rate, death rate, age distribution)", 1,
    r"An orchid grows as an epiphyte on a mango branch without harming the tree. This interaction is",
    [r"mutualism", r"parasitism", r"commensalism", r"amensalism"], "C",
    r"1. The orchid benefits (support and access to light): $+$.\n2. The mango tree is neither harmed nor helped: $0$.\n3. A $(+, 0)$ interaction is commensalism.")
mcq("bio-q046", N, B, "bio-10", "Biodiversity and its conservation: concept, patterns, importance, loss, conservation, hotspots, endangered organisms, extinction, Red Data Book, biosphere reserves, national parks, sanctuaries, Ramsar sites", 1,
    r"Which of these regions is NOT a global biodiversity hotspot that covers part of India?",
    [r"Western Ghats and Sri Lanka", r"Indo-Burma", r"Himalaya", r"Thar Desert"], "D",
    r"1. Hotspots are regions of very high species richness and endemism under severe threat.\n2. India's ecologically rich areas fall within the Western Ghats-Sri Lanka, Indo-Burma and Himalaya hotspots.\n3. The Thar Desert is not a hotspot.")
mcq("bio-q047", N, B, "bio-10", "Biodiversity and its conservation: concept, patterns, importance, loss, conservation, hotspots, endangered organisms, extinction, Red Data Book, biosphere reserves, national parks, sanctuaries, Ramsar sites", 2,
    r"In Alexander von Humboldt's species-area relationship $\log S = \log C + Z\log A$, $Z$ for small regions typically lies between",
    [r"$0.1$ and $0.2$", r"$0.6$ and $1.2$", r"$1$ and $2$", r"$2$ and $5$"], "A",
    r"1. On a log-log plot, species richness rises linearly with area, and $Z$ is the slope.\n2. For smaller areas, $Z$ is generally $0.1$-$0.2$ regardless of taxon or region.\n3. For very large areas such as whole continents, the slope is steeper, about $0.6$-$1.2$.")
