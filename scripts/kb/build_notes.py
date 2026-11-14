#!/usr/bin/env python3
"""Builds content/notes-*.json from scripts/kb/notes/src_*.py (original notes; numbers in worked examples are computed
in Python at build time) and prints the coverage matrix. Usage: python3 scripts/kb/build_notes.py"""
import json, os, sys, collections, importlib
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(HERE))
sys.path.insert(0, os.path.join(HERE, "notes"))
import common
for m in ["src_math", "src_phys", "src_chem", "src_bio", "src_eng", "src_pyq"]:
    importlib.import_module(m)
N = common.NOTES
ids = [x["id"] for x in N]
assert len(ids) == len(set(ids)), [i for i, c in collections.Counter(ids).items() if c > 1]
old = json.load(open(os.path.join(ROOT, "content/concepts.json"), encoding="utf-8"))["concepts"]
assert not set(ids) & {c["id"] for c in old}

# One extra teaching sentence for notes that came out short (inserted before the misconception line).
EXTRA = {
 "n-mat-exponents-logarithms": "Exponent laws go with them: $a^m a^n=a^{m+n}$, $(a^m)^n=a^{mn}$ and $a^{-n}=1/a^n$, and $\\log_b1=0$, $\\log_bb=1$. In exam problems, first bring every term to a common base, then compare exponents.",
 "n-mat-straight-line-geometry": "Lines can be written in slope-intercept form $y=mx+c$, intercept form $\\frac xa+\\frac yb=1$ or two-point form. A family of lines through the intersection of two lines $L_1=0$ and $L_2=0$ is $L_1+\\lambda L_2=0$, a quick way to find a line through a point.",
 "n-mat-differentiation-rules": "Remember the standard results too: $\\frac{d}{dx}\\sin x=\\cos x$, $\\frac{d}{dx}e^x=e^x$, $\\frac{d}{dx}\\ln x=\\frac1x$ and $\\frac{d}{dx}a^x=a^x\\ln a$. Differentiability implies continuity but not the other way round, as $|x|$ at 0 shows.",
 "n-mat-integration-techniques": "Another useful method is trigonometric substitution: $x=a\\sin\\theta$ for $\\sqrt{a^2-x^2}$, $x=a\\tan\\theta$ for $a^2+x^2$. For the property $\\int_0^af(x)dx=\\int_0^af(a-x)dx$, many definite integrals pair up and are solved by adding the two forms.",
 "n-mat-improper-integrals-gamma": "The Beta function $B(m,n)=\\int_0^1x^{m-1}(1-x)^{n-1}dx=\\frac{\\Gamma(m)\\Gamma(n)}{\\Gamma(m+n)}$ links to it and evaluates many trigonometric integrals. To test convergence when the integrand is hard, compare it with $x^{-p}$ near the troublesome point.",
 "n-mat-matrix-inverse-elimination": "A system $A\\vec x=\\vec b$ with $\\det A\\ne0$ has the unique solution $\\vec x=A^{-1}\\vec b$ (Cramer's rule gives each unknown as a ratio of determinants). If $\\det A=0$ the system is either inconsistent or has infinitely many solutions, which row reduction tells apart.",
 "n-mat-eigenvalues-diagonalisation": "Eigenvectors for different eigenvalues are linearly independent, so $n$ distinct eigenvalues always mean $A$ is diagonalisable. The Cayley-Hamilton theorem says $A$ satisfies its own characteristic equation, which gives $A^{-1}$ and high powers quickly.",
 "n-mat-random-variables-expectation": "A discrete random variable has a probability mass function that sums to 1; a continuous one has a density that integrates to 1 and probabilities are areas under it, so $P(X=x)=0$ for any single point. Chebyshev's inequality bounds how far $X$ can stray from its mean using only the variance.",
 "n-mat-binomial-poisson-distributions": "The binomial mean is $np$ and variance $np(1-p)$; the geometric distribution counts trials until the first success with mean $1/p$. When $n$ is large and $np(1-p)>10$, the binomial is also well approximated by a normal distribution.",
 "n-mat-regression-correlation": "The residual is the observed value minus the fitted value; the least-squares line makes the residuals sum to zero and minimises the sum of their squares. A residual plot with a visible pattern is a sign that a straight line is the wrong model.",
 "n-mat-joint-distributions-covariance": "The correlation coefficient is the covariance scaled by the standard deviations, $\\rho=\\frac{\\operatorname{Cov}(X,Y)}{\\sigma_X\\sigma_Y}$, always between $-1$ and $1$. The conditional expectation $E[Y\\mid X]$ is the best prediction of $Y$ from $X$, and the law of total expectation says $E[E[Y\\mid X]]=E[Y]$.",
 "n-mat-first-order-odes": "A linear equation $y'+Py=Q$ becomes exact after multiplying by its integrating factor. An equation $M\\,dx+N\\,dy=0$ is exact when $\\frac{\\partial M}{\\partial y}=\\frac{\\partial N}{\\partial x}$. Always state the interval of validity and the initial condition used.",
 "n-mat-laplace-transform": "Useful rules: the first shift $\\mathcal L\\{e^{at}f\\}=F(s-a)$, the transform of an integral is $F(s)/s$, and $\\mathcal L\\{t^n\\}=\\frac{n!}{s^{n+1}}$. The unit step and impulse (Dirac delta) have transforms $\\frac1s$ and $1$.",
 "n-mat-recurrence-relations": "For a non-homogeneous recurrence, the general solution is the homogeneous solution plus any particular solution; guess a particular solution of the same form as the forcing term. Closed forms like Binet's formula for Fibonacci numbers come straight from the characteristic roots $\\varphi$ and $\\psi$.",
}
for x in N:
    if x["id"] in EXTRA:
        b = x["body"]; i = b.index("Common misconception")
        x["body"] = b[:i] + EXTRA[x["id"]] + "\n\n" + b[i:]

bad = []
for x in N:
    words = len((x["body"] + " " + " ".join(x["keyFormulas"])).split())
    x["wordCount"] = len(x["body"].split())
    if not 120 <= words <= 250: bad.append((x["id"], words))
    assert x["level"] in ("school", "JEE-NEET", "UG"), x["id"]
    assert "Example:" in x["body"] and "misconception" in x["body"].lower(), x["id"]
    assert "<<" not in x["body"], x["id"]
print("notes:", len(N), "| outside 120-250 words:", bad)
GROUPS = {"math-1": ["mathematics"], "phy-1": ["physics"], "che-1": ["chemistry"], "bio-1": ["biology"], "eng-1": ["engineering", "computer-science"]}
for g, subs in GROUPS.items():
    part = [x for x in N if x["subject"] in subs]
    json.dump({"version": "2026-11-13", "license": "Original content written for this project (source: original). Unreviewed by a subject expert.", "count": len(part), "concepts": part},
              open(os.path.join(ROOT, f"content/notes-{g}.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
# coverage matrix: subject x level, plus clusters, existing notes counted as JEE-NEET
rows = collections.defaultdict(lambda: collections.Counter())
sub = lambda s: {"maths": "mathematics"}.get(s, s)
for c in old: rows[(sub(c["subject"]), "JEE-NEET")]["existing"] += 1
for x in N: rows[(x["subject"], x["level"])]["new"] += 1
subjects = ["mathematics", "physics", "chemistry", "biology", "engineering", "computer-science"]
lines = ["| subject | school | JEE-NEET | UG | total |", "|---|---|---|---|---|"]
for s in subjects:
    cells = [sum(rows[(s, l)].values()) for l in ("school", "JEE-NEET", "UG")]
    lines.append(f"| {s} | " + " | ".join(map(str, cells)) + f" | {sum(cells)} |")
tot = len(old) + len(N)
lines.append(f"\nExisting notes counted as JEE-NEET: {len(old)}. New: {len(N)}. Total: {tot}.\n")
cl = collections.Counter(x["unitId"] for x in N)
lines.append("New notes per topic cluster: " + ", ".join(f"{k}={v}" for k, v in sorted(cl.items())))
open(os.path.join(HERE, "COVERAGE.md"), "w").write("# Coverage matrix (notes per subject x level)\n\n" + "\n".join(lines) + "\n")
print("\n".join(lines))
