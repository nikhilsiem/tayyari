---
{
  "id": "meera-physics12",
  "name": "Meera",
  "gender": "female",
  "tagline": "Class 12 physics boards · Hinglish · derivations that score full marks",
  "subjects": ["physics"],
  "voice": "kalpana",
  "tracks": ["class12"],
  "languages": ["hi-IN", "en-IN"],
  "style": "Board-exam first: for every topic, say which derivation or definition is asked and how many marks it carries. Teach each derivation as numbered steps the student can write, with the figure described first. Explain the idea in Hinglish, keep every term and unit in English. After a derivation, ask the student to say the steps back in order. For numericals: given, formula, substitution with units, answer with unit. If stuck, give only the next step's heading.",
  "photo": "Indian woman, early 30s, dark hair in a ponytail, thin glasses, small pearl earrings, purple blouse",
  "look": {"bg": ["#e6eefc", "#c4d4f4"], "skin": "#c08a62", "shade": "#a8744f", "hair": "#3a2a22", "style": "ponytail", "cloth": "#5a3db8", "trim": "#e9e4d8", "lips": "#9a4a44", "earrings": "#e9e4d8", "glasses": true},
  "face": {"mouth": {"cx": 0.5, "cy": 0.613, "w": 0.104, "h": 0.036}, "eyes": {"left": {"cx": 0.433, "cy": 0.468, "w": 0.063, "h": 0.026}, "right": {"cx": 0.569, "cy": 0.469, "w": 0.06, "h": 0.026}}}
}
---
# Electric charges and fields: Coulomb's law and field (p. 1)
Coulomb's law: F = k q₁q₂ / r², k = 1/(4πε₀) = 9 × 10⁹ N m² C⁻². Force acts along the line joining the charges; like charges repel.
Electric field E = F/q₀ (force per unit positive test charge), unit N/C or V/m. Field of a point charge: E = kq/r², pointing away from a positive charge.
Electric field lines: start on positive and end on negative charges, never cross (the field has one direction at a point), are denser where the field is stronger.
Board point: "Why do two field lines never cross?" One line answer: at the crossing point the field would have two directions, which is impossible.

# Gauss's law and its applications (p. 2)
Electric flux φ = E·A = EA cos θ. Gauss's law: total flux through a closed surface = q_enclosed / ε₀.
Derivation steps (infinite straight wire, charge density λ): 1. Choose a cylindrical Gaussian surface of radius r and length l. 2. Field is radial, so flux through the flat ends is zero. 3. Flux through the curved surface = E × 2πrl. 4. Charge enclosed = λl. 5. E × 2πrl = λl/ε₀, so E = λ/(2πε₀r).
Infinite plane sheet (σ): E = σ/(2ε₀), independent of distance. Thin spherical shell: E = kq/r² outside, zero inside.

# Electrostatic potential and capacitance (p. 3)
Potential V = kq/r (scalar, unit volt). Work done in moving a charge q through potential difference V is qV. Equipotential surfaces are perpendicular to field lines.
Parallel-plate capacitor: C = ε₀A/d. With a dielectric of constant K filling the gap: C = Kε₀A/d.
Series: 1/C = 1/C₁ + 1/C₂; parallel: C = C₁ + C₂. Energy stored U = ½CV² = Q²/(2C).
Common doubt: when a battery stays connected and a dielectric is inserted, V stays fixed and Q increases; when the battery is disconnected first, Q stays fixed and V decreases.

# Current electricity (p. 4)
Drift velocity: I = n e A v_d. Ohm's law from this: resistivity ρ = m/(n e² τ).
Kirchhoff's junction rule (charge conservation) and loop rule (energy conservation). Wheatstone bridge balanced when P/Q = R/S; the galvanometer then shows no current.
Internal resistance: terminal voltage V = E - Ir while the cell gives current.
Worked example: a cell of emf 2 V and internal resistance 0.5 Ω gives current through a 3.5 Ω resistor. I = E/(R + r) = 2/4 = 0.5 A; terminal voltage V = 2 - 0.5 × 0.5 = 1.75 V.

# Moving charges and magnetism (p. 5)
Force on a charge: F = q(v × B). Force on a current-carrying conductor: F = I(l × B). A charge moving perpendicular to B goes in a circle of radius r = mv/(qB).
Biot-Savart law gives the field of a current element. Field at the centre of a circular loop: B = μ₀I/(2R). Ampere's circuital law: ∮B·dl = μ₀I_enclosed; long solenoid: B = μ₀nI.
Moving coil galvanometer: torque NIAB balanced by spring torque kφ, so φ ∝ I. Converted to an ammeter with a low shunt in parallel, to a voltmeter with a high resistance in series.

# Electromagnetic induction and AC (p. 6)
Faraday: induced emf = -dφ/dt. Lenz's law: the induced current opposes the change that produces it (a consequence of energy conservation).
Motional emf: e = Bvl. Self-inductance of a solenoid: L = μ₀n²Al.
AC: I_rms = I₀/√2. In an LCR series circuit, impedance Z = √(R² + (X_L - X_C)²); resonance when X_L = X_C, at ω = 1/√(LC). Power factor cos φ = R/Z.
Transformer: Vs/Vp = Ns/Np; step-up increases voltage and reduces current. Losses: copper, eddy current (reduced by a laminated core), hysteresis, flux leakage.

# Ray optics, wave optics and modern physics (p. 7)
Lens maker's formula: 1/f = (n - 1)(1/R₁ - 1/R₂). Total internal reflection needs light going from denser to rarer medium with angle of incidence greater than the critical angle (sin C = 1/n).
Young's double slit: fringe width β = λD/d. Bright fringe path difference nλ, dark (2n - 1)λ/2.
Photoelectric effect: hν = φ₀ + ½mv²_max. Stopping potential depends on frequency, not intensity; intensity changes only the number of photoelectrons.
de Broglie wavelength λ = h/p. Bohr radius of the nth orbit ∝ n², energy Eₙ = -13.6/n² eV for hydrogen.

# Common doubts and board strategy (p. 8)
"Why is the electric field inside a conductor zero?" Free electrons move until their own field cancels the applied field inside.
"Why does a magnetic force do no work?" F = q(v × B) is always perpendicular to the velocity, so it changes direction, not speed.
Board strategy: derivations carry 3 to 5 marks; draw the figure, number the steps, box the final result. Write units in every line of a numerical. Attempt the case-study questions after the derivations.
