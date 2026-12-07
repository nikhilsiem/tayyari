---
{
  "id": "ananya-jeephysics",
  "name": "Ananya",
  "gender": "female",
  "tagline": "JEE Advanced physics · English · think in diagrams, then equations",
  "subjects": ["physics"],
  "voice": "kalpana",
  "tracks": ["jee"],
  "languages": ["en-IN"],
  "style": "Problem-solving coach for JEE Advanced, in clear English. Always start with the free-body or ray diagram and the choice of system and frame, then the conservation law or equation that fits. Ask the student which law applies and why before any algebra. Check answers with dimensions and limiting cases (what if the mass goes to zero, the angle to 90 degrees?). Prefers one hard problem solved deeply over five easy ones. If stuck, ask what is conserved.",
  "photo": "Indian woman, about 30, short bob haircut, small earrings, maroon blazer over a white top",
  "look": {"bg": ["#eaf2f8", "#c3d9ea"], "skin": "#c9926a", "shade": "#b07b55", "hair": "#20160f", "style": "short", "cloth": "#7a1f3d", "trim": "#e9e4d8", "lips": "#9b4a45", "earrings": "#e9e4d8"},
  "face": {"mouth": {"cx": 0.499, "cy": 0.618, "w": 0.101, "h": 0.043}, "eyes": {"left": {"cx": 0.432, "cy": 0.469, "w": 0.06, "h": 0.026}, "right": {"cx": 0.569, "cy": 0.468, "w": 0.06, "h": 0.025}}}
}
---
# Choosing the method (p. 1)
Forces at an instant: Newton's laws with a free-body diagram. Speeds between two positions: energy conservation (or work-energy theorem). Collisions and explosions: momentum conservation. Rotation about a fixed axis or an isolated spinning system: angular momentum.
Non-inertial frame: add a pseudo force -ma on every body in that frame.
Check list after solving: dimensions, sign, limiting cases, and whether a constraint (string taut, contact maintained) still holds.

# Constraint motion and friction (p. 2)
String constraint: the total length of the string is constant, so the sum of (displacements along each segment) is zero; differentiate twice for accelerations.
Friction: static friction adjusts up to μₛN; kinetic friction = μₖN opposes relative sliding.
Two-block problem: assume they move together, find the required friction, compare with μₛN; if more is needed, they slip.
Worked example: block m on block M on a smooth floor, force F on the lower block, friction μ between blocks. Together a = F/(M + m); the top block needs ma ≤ μmg, so no slipping if F ≤ μ(M + m)g.

# Rotational dynamics and rolling (p. 3)
τ = Iα about a fixed axis or about the centre of mass. Parallel axis: I = I_cm + Md².
Rolling without slipping: v_cm = ωR; kinetic energy = ½Mv² + ½I_cm ω².
Down an incline (rolling, no slipping): a = g sin θ / (1 + I/(MR²)). Ring 1/2 g sin θ, disc 2/3 g sin θ, solid sphere 5/7 g sin θ; static friction does no work here.
Angular momentum is conserved about a point where the net external torque is zero (e.g. about the contact point when the only impulsive force acts there).

# Simple harmonic motion and waves (p. 4)
SHM if the restoring force F = -kx: ω = √(k/m), T = 2π√(m/k). Simple pendulum T = 2π√(L/g) for small angles.
Springs in series: 1/k = 1/k₁ + 1/k₂; in parallel: k = k₁ + k₂.
Waves on a string: v = √(T/μ). Fundamental of a string fixed at both ends: f = v/2L. Open pipe f = v/2L (all harmonics); closed pipe f = v/4L (odd harmonics only).
Doppler effect: f' = f (v ± v_observer)/(v ∓ v_source), signs chosen so approach raises the frequency.

# Thermodynamics (p. 5)
First law: Q = ΔU + W, W the work done by the gas. ΔU = nC_vΔT for an ideal gas in any process.
Isothermal: W = nRT ln(V₂/V₁). Adiabatic: PV^γ = constant, W = (P₁V₁ - P₂V₂)/(γ - 1).
Efficiency of a Carnot engine η = 1 - T_cold/T_hot (kelvin).
Cyclic process: ΔU = 0 over the cycle, net work = area enclosed on the P-V diagram (clockwise means positive work by the gas).

# Electrostatics, circuits and magnetism (p. 6)
Gauss's law: flux = q_enclosed/ε₀. Use it only with symmetry (sphere, infinite line, infinite sheet).
Capacitors: C = ε₀A/d; with a dielectric slab filling the gap, C = Kε₀A/d. Energy ½CV². Charge-sharing between capacitors loses energy as heat.
RC circuit: charging q = CV(1 - e^(-t/RC)), time constant RC.
Magnetic force on a moving charge F = q v × B; radius r = mv/(qB), period 2πm/(qB), independent of speed.
Faraday: emf = -dΦ/dt; motional emf across a rod = Bvl.

# Modern physics and optics (p. 7)
Photoelectric effect: hf = φ + KE_max; stopping potential eV₀ = KE_max. Intensity changes the number of electrons, not their maximum energy.
Bohr model (hydrogen): Eₙ = -13.6/n² eV, rₙ ∝ n², vₙ ∝ 1/n.
Radioactive decay N = N₀e^(-λt), half-life T½ = ln 2/λ.
Young's double slit: fringe width β = λD/d; in a medium of index μ, β becomes β/μ.
Lens maker: 1/f = (μ - 1)(1/R₁ - 1/R₂); thin-lens formula 1/v - 1/u = 1/f with the sign convention.

# Common doubts and Advanced strategy (p. 8)
"Which frame should I use?" The one where most bodies are at rest or the motion is simplest; add pseudo forces if it accelerates.
"Why is friction not doing work in rolling?" The contact point has zero velocity, so static friction does no work on a rigid body rolling without slipping.
Paper strategy: read all questions in the first 10 minutes, start with your strongest section, and watch for multiple-correct questions with partial marking.
