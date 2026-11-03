from math import *

Q = []

def mcq(id, exam, subject, unit, topic, diff, question, options, answer, solution):
    Q.append(dict(id=id, exam=exam, subject=subject, unitId=unit, topic=topic, difficulty=diff, type="mcq",
                  question=question, options=[{"key": "ABCD"[i], "text": t} for i, t in enumerate(options)],
                  answer=answer, solution=solution))

def num(id, exam, subject, unit, topic, diff, question, answer, solution, check, tol=0.0, unit_label=None):
    assert abs(answer - check) <= tol + 1e-9, (id, answer, check)
    d = dict(id=id, exam=exam, subject=subject, unitId=unit, topic=topic, difficulty=diff, type="numerical",
             question=question, answer=answer, tolerance=tol, solution=solution)
    if unit_label:
        d["answerUnit"] = unit_label
    Q.append(d)

JN = ["jee", "neet"]
P, C = "physics", "chemistry"

# ---------------- PHYSICS ----------------
mcq("phy-q001", JN, P, "phy-01", "Dimensions of physical quantities and dimensional analysis", 1,
    r"Using $E = h\nu$, find the dimensional formula of Planck's constant $h$.",
    [r"$[ML^2T^{-2}]$", r"$[ML^2T^{-1}]$", r"$[MLT^{-1}]$", r"$[ML^2T]$"], "B",
    r"1. $h = E/\nu$.\n2. $[E] = [ML^2T^{-2}]$ and $[\nu] = [T^{-1}]$.\n3. $[h] = [ML^2T^{-2}]/[T^{-1}] = [ML^2T^{-1}]$ (same as angular momentum).")
num("phy-q002", JN, P, "phy-01", "Errors in measurement", 2,
    r"The acceleration due to gravity is found from $g = \dfrac{4\pi^2 L}{T^2}$. If $L$ is measured with a $1\%$ error and $T$ with a $2\%$ error, what is the maximum percentage error in $g$?",
    5, r"1. For $g \propto L\,T^{-2}$, relative errors add with powers as weights.\n2. $\dfrac{\Delta g}{g} = \dfrac{\Delta L}{L} + 2\dfrac{\Delta T}{T}$.\n3. $= 1\% + 2(2\%) = 5\%$.", 1 + 2 * 2, unit_label="%")
mcq("phy-q003", JN, P, "phy-01", "Least count, significant figures", 1,
    r"A length $2.50\ \text{cm}$ is multiplied by a width $1.2\ \text{cm}$. The area expressed with correct significant figures is",
    [r"$3.000\ \text{cm}^2$", r"$3.00\ \text{cm}^2$", r"$3.0\ \text{cm}^2$", r"$3\ \text{cm}^2$"], "C",
    r"1. $2.50 \times 1.2 = 3.000$.\n2. In multiplication the result keeps the least number of significant figures among the factors: $1.2$ has 2.\n3. Area $= 3.0\ \text{cm}^2$.")
num("phy-q004", JN, P, "phy-02", "Uniformly accelerated motion", 1,
    r"A scooter starts from rest, accelerates uniformly at $2\ \text{m s}^{-2}$ for $5\ \text{s}$, then moves at constant velocity for another $10\ \text{s}$. Find the total distance covered (in m).",
    125, r"1. Phase 1: $s_1 = \tfrac12 a t^2 = \tfrac12(2)(5^2) = 25$ m; speed reached $v = at = 10\ \text{m s}^{-1}$.\n2. Phase 2: $s_2 = v t = 10 \times 10 = 100$ m.\n3. Total $= 125$ m.", 0.5 * 2 * 25 + 10 * 10, unit_label="m")
num("phy-q005", JN, P, "phy-02", "Projectile motion", 1,
    r"A ball is projected at $20\ \text{m s}^{-1}$ at $30^\circ$ above the horizontal. Taking $g = 10\ \text{m s}^{-2}$, find its maximum height (in m).",
    5, r"1. $H = \dfrac{u^2 \sin^2\theta}{2g}$.\n2. $\sin 30^\circ = \tfrac12$, so $H = \dfrac{400 \times \tfrac14}{20}$.\n3. $H = 5$ m.", 400 * sin(radians(30)) ** 2 / 20, tol=1e-6, unit_label="m")
mcq("phy-q006", JN, P, "phy-02", "Relative velocity", 1,
    r"Rain falls vertically at $6\ \text{m s}^{-1}$. A girl cycles east at $8\ \text{m s}^{-1}$. The speed of the rain relative to her is",
    [r"$2\ \text{m s}^{-1}$", r"$14\ \text{m s}^{-1}$", r"$7\ \text{m s}^{-1}$", r"$10\ \text{m s}^{-1}$"], "D",
    r"1. $\vec v_{r/g} = \vec v_r - \vec v_g$: components $8$ (west) and $6$ (down).\n2. $|\vec v_{r/g}| = \sqrt{8^2 + 6^2} = 10\ \text{m s}^{-1}$.")
num("phy-q007", JN, P, "phy-02", "Uniformly accelerated motion", 2,
    r"A stone is thrown vertically upward at $15\ \text{m s}^{-1}$ from the top of a $20\ \text{m}$ tall building. After how many seconds does it hit the ground? ($g = 10\ \text{m s}^{-2}$)",
    4, r"1. Take upward positive, origin at the top: $-20 = 15t - 5t^2$.\n2. $5t^2 - 15t - 20 = 0 \Rightarrow t^2 - 3t - 4 = 0 \Rightarrow (t-4)(t+1) = 0$.\n3. Physical root: $t = 4$ s.", (3 + sqrt(9 + 16)) / 2, unit_label="s")
num("phy-q008", JN, P, "phy-03", "Newton's laws of motion", 1,
    r"Blocks of mass $2\ \text{kg}$ and $3\ \text{kg}$ touch each other on a frictionless floor. A horizontal force of $10\ \text{N}$ pushes the $2\ \text{kg}$ block. Find the contact force between the blocks (in N).",
    6, r"1. Common acceleration $a = \dfrac{10}{2+3} = 2\ \text{m s}^{-2}$.\n2. The only horizontal force on the $3$ kg block is the contact force: $N = 3 \times 2 = 6$ N.", 3 * 10 / 5, unit_label="N")
num("phy-q009", JN, P, "phy-03", "Newton's laws of motion", 2,
    r"Masses $3\ \text{kg}$ and $5\ \text{kg}$ hang on either side of a light string over a smooth, massless pulley. Find the tension in the string (in N), with $g = 10\ \text{m s}^{-2}$.",
    37.5, r"1. $a = \dfrac{(m_2 - m_1)g}{m_1 + m_2} = \dfrac{2 \times 10}{8} = 2.5\ \text{m s}^{-2}$.\n2. For the $3$ kg block moving up: $T - 30 = 3(2.5) \Rightarrow T = 37.5$ N.\n3. Check: $T = \dfrac{2m_1m_2 g}{m_1+m_2} = \dfrac{2(15)(10)}{8} = 37.5$ N.", 2 * 3 * 5 * 10 / 8, unit_label="N")
num("phy-q010", JN, P, "phy-03", "Static and kinetic friction, rolling friction", 2,
    r"A $5\ \text{kg}$ block is placed on a rough incline of angle $37^\circ$ ($\sin 37^\circ = 0.6$, $\cos 37^\circ = 0.8$). The coefficient of friction is $0.5$ (take static = kinetic). Find its acceleration down the incline (in $\text{m s}^{-2}$), $g = 10\ \text{m s}^{-2}$.",
    2, r"1. Component of weight along incline: $mg\sin\theta = 50(0.6) = 30$ N.\n2. Maximum friction: $\mu mg\cos\theta = 0.5(50)(0.8) = 20$ N $< 30$ N, so the block slides.\n3. $a = \dfrac{30 - 20}{5} = 2\ \text{m s}^{-2}$.", (50 * 0.6 - 0.5 * 50 * 0.8) / 5, unit_label="m s^-2")
mcq("phy-q011", JN, P, "phy-03", "Dynamics of uniform circular motion, banked roads", 2,
    r"A road of radius $90\ \text{m}$ is banked so that a car moving at $15\ \text{m s}^{-1}$ needs no friction. With $g = 10\ \text{m s}^{-2}$, the banking angle $\theta$ satisfies",
    [r"$\tan\theta = 0.25$", r"$\tan\theta = 0.5$", r"$\sin\theta = 0.25$", r"$\tan\theta = 1.5$"], "A",
    r"1. Without friction, $N\sin\theta = mv^2/r$ and $N\cos\theta = mg$.\n2. Dividing: $\tan\theta = \dfrac{v^2}{rg} = \dfrac{225}{900} = 0.25$.")
num("phy-q012", JN, P, "phy-04", "Potential energy of a spring", 1,
    r"A spring of constant $200\ \text{N m}^{-1}$ is compressed by $10\ \text{cm}$ and released, pushing a $0.5\ \text{kg}$ block along a frictionless floor. Find the block's speed (in $\text{m s}^{-1}$) after it leaves the spring.",
    2, r"1. Energy conservation: $\tfrac12 kx^2 = \tfrac12 mv^2$.\n2. $v = x\sqrt{k/m} = 0.1\sqrt{200/0.5} = 0.1 \times 20 = 2\ \text{m s}^{-1}$.", 0.1 * sqrt(200 / 0.5), tol=1e-9, unit_label="m s^-1")
num("phy-q013", JN, P, "phy-04", "Elastic and inelastic collisions in one and two dimensions", 2,
    r"A $2\ \text{kg}$ trolley moving at $6\ \text{m s}^{-1}$ collides with and sticks to a $4\ \text{kg}$ trolley at rest. How much kinetic energy (in J) is lost?",
    24, r"1. Momentum: $2(6) = 6v \Rightarrow v = 2\ \text{m s}^{-1}$.\n2. $K_i = \tfrac12(2)(36) = 36$ J; $K_f = \tfrac12(6)(4) = 12$ J.\n3. Loss $= 24$ J.", 36 - 0.5 * 6 * 4, unit_label="J")
num("phy-q014", JN, P, "phy-04", "Power", 1,
    r"A motor lifts $600\ \text{kg}$ of water to a tank $10\ \text{m}$ high in $1$ minute. Neglecting losses, find its power output (in W). ($g = 10\ \text{m s}^{-2}$)",
    1000, r"1. Work $= mgh = 600 \times 10 \times 10 = 6.0\times10^4$ J.\n2. $P = W/t = 6.0\times10^4/60 = 1000$ W.", 600 * 10 * 10 / 60, unit_label="W")
mcq("phy-q015", JN, P, "phy-05", "Moment of inertia, radius of gyration", 1,
    r"The moment of inertia of a thin uniform rod of mass $M$ and length $L$ about an axis through one end, perpendicular to the rod, is",
    [r"$\dfrac{ML^2}{12}$", r"$\dfrac{ML^2}{2}$", r"$\dfrac{ML^2}{3}$", r"$ML^2$"], "C",
    r"1. About the centre: $I_c = \dfrac{ML^2}{12}$.\n2. Parallel axes theorem with $d = L/2$: $I = \dfrac{ML^2}{12} + M\dfrac{L^2}{4} = \dfrac{ML^2}{3}$.")
num("phy-q016", JN, P, "phy-05", "Equilibrium of rigid bodies, rotational dynamics, rolling", 3,
    r"A solid sphere rolls without slipping from rest down an incline through a vertical height of $1.4\ \text{m}$. Find its speed at the bottom (in $\text{m s}^{-1}$, to two decimals). ($g = 10\ \text{m s}^{-2}$)",
    4.47, r"1. $mgh = \tfrac12 mv^2 + \tfrac12 I\omega^2$ with $I = \tfrac25 mR^2$, $\omega = v/R$.\n2. $mgh = \tfrac12 mv^2(1 + \tfrac25) = \tfrac{7}{10}mv^2$.\n3. $v = \sqrt{\tfrac{10gh}{7}} = \sqrt{20} \approx 4.47\ \text{m s}^{-1}$.", sqrt(10 * 10 * 1.4 / 7), tol=0.01, unit_label="m s^-1")
num("phy-q017", JN, P, "phy-05", "Conservation of angular momentum", 1,
    r"A skater spinning at $2\ \text{rad s}^{-1}$ pulls in her arms, reducing her moment of inertia from $4\ \text{kg m}^2$ to $1\ \text{kg m}^2$. Find her new angular speed (in $\text{rad s}^{-1}$).",
    8, r"1. No external torque, so $I_1\omega_1 = I_2\omega_2$.\n2. $\omega_2 = \dfrac{4 \times 2}{1} = 8\ \text{rad s}^{-1}$.", 4 * 2 / 1, unit_label="rad s^-1")
mcq("phy-q018", JN, P, "phy-06", "Variation of g with height and depth", 2,
    r"At a height $h = R/2$ above Earth's surface ($R$ = Earth's radius), the acceleration due to gravity is",
    [r"$\dfrac{g}{2}$", r"$\dfrac{4g}{9}$", r"$\dfrac{2g}{3}$", r"$\dfrac{g}{4}$"], "B",
    r"1. $g_h = g\left(\dfrac{R}{R+h}\right)^2$ (exact form; the approximation $1 - 2h/R$ fails for large $h$).\n2. $g_h = g\left(\dfrac{R}{3R/2}\right)^2 = \dfrac{4g}{9}$.")
mcq("phy-q019", JN, P, "phy-06", "Escape velocity, orbital velocity, satellites", 2,
    r"A planet has the same average density as Earth but twice its radius. Its escape velocity compared with Earth's is",
    [r"the same", r"$\sqrt{2}$ times", r"$2$ times", r"$4$ times"], "C",
    r"1. $v_e = \sqrt{\dfrac{2GM}{R}}$ and $M = \tfrac43\pi R^3\rho$.\n2. So $v_e = R\sqrt{\tfrac83\pi G\rho} \propto R$ at fixed $\rho$.\n3. Doubling $R$ doubles $v_e$.")
num("phy-q020", JN, P, "phy-07", "Bernoulli's principle and applications", 2,
    r"Water flows through a horizontal pipe whose cross-section narrows from $4\ \text{cm}^2$ to $1\ \text{cm}^2$. The speed in the wide part is $2\ \text{m s}^{-1}$. Find the pressure difference between the wide and narrow parts (in kPa). (Density of water $= 1000\ \text{kg m}^{-3}$)",
    30, r"1. Continuity: $A_1v_1 = A_2v_2 \Rightarrow v_2 = \dfrac{4 \times 2}{1} = 8\ \text{m s}^{-1}$.\n2. Bernoulli (horizontal): $P_1 - P_2 = \tfrac12\rho(v_2^2 - v_1^2) = 500(64 - 4)$.\n3. $= 30000$ Pa $= 30$ kPa.", 0.5 * 1000 * (64 - 4) / 1000, unit_label="kPa")
mcq("phy-q021", JN, P, "phy-07", "Viscosity, Stokes' law, terminal velocity, streamline and turbulent flow", 2,
    r"If the radius of a small rain drop falling through air doubles, its terminal velocity becomes",
    [r"half", r"double", r"four times", r"eight times"], "C",
    r"1. At terminal velocity, weight minus buoyancy equals Stokes drag: $\tfrac43\pi r^3(\rho - \sigma)g = 6\pi\eta r v_t$.\n2. $v_t = \dfrac{2r^2(\rho-\sigma)g}{9\eta} \propto r^2$.\n3. Doubling $r$ multiplies $v_t$ by $4$.")
num("phy-q022", JN, P, "phy-07", "Heat, temperature, thermal expansion, specific heat, calorimetry, latent heat", 1,
    r"$100\ \text{g}$ of water at $80^\circ\text{C}$ is mixed with $200\ \text{g}$ of water at $20^\circ\text{C}$. Ignoring heat losses, find the final temperature (in $^\circ$C).",
    40, r"1. Heat lost by hot water = heat gained by cold water: $100\,c\,(80 - T) = 200\,c\,(T - 20)$.\n2. $8000 - 100T = 200T - 4000 \Rightarrow 300T = 12000$.\n3. $T = 40^\circ\text{C}$.", (100 * 80 + 200 * 20) / 300, unit_label="degC")
num("phy-q023", JN, P, "phy-08", "First law of thermodynamics", 2,
    r"Two moles of a monatomic ideal gas are heated at constant pressure so that the temperature rises by $10\ \text{K}$. Find the heat supplied (in J). Take $R = 8.314\ \text{J mol}^{-1}\text{K}^{-1}$.",
    415.7, r"1. For a monatomic gas $C_v = \tfrac32R$, so $C_p = \tfrac52R$.\n2. $Q = nC_p\Delta T = 2 \times \tfrac52 \times 8.314 \times 10$.\n3. $Q = 415.7$ J.", 2 * 2.5 * 8.314 * 10, tol=0.1, unit_label="J")
num("phy-q024", JN, P, "phy-08", "Second law of thermodynamics, reversible and irreversible processes", 1,
    r"A Carnot engine works between $500\ \text{K}$ and $300\ \text{K}$. What is its efficiency (in %)?",
    40, r"1. $\eta = 1 - \dfrac{T_2}{T_1}$.\n2. $\eta = 1 - \dfrac{300}{500} = 0.4 = 40\%$.", (1 - 300 / 500) * 100, tol=1e-9, unit_label="%")
mcq("phy-q025", JN, P, "phy-09", "Kinetic interpretation of temperature, rms speed", 1,
    r"At the same temperature, the ratio $v_{\text{rms}}(\text{O}_2) : v_{\text{rms}}(\text{H}_2)$ is",
    [r"$1:4$", r"$4:1$", r"$1:16$", r"$1:\sqrt{2}$"], "A",
    r"1. $v_{\text{rms}} = \sqrt{\dfrac{3RT}{M}} \propto \dfrac{1}{\sqrt M}$.\n2. Ratio $= \sqrt{\dfrac{M_{H_2}}{M_{O_2}}} = \sqrt{\dfrac{2}{32}} = \dfrac14$.")
num("phy-q026", JN, P, "phy-10", "Spring-mass oscillations, energy in SHM", 1,
    r"A $1\ \text{kg}$ mass attached to a spring of constant $100\ \text{N m}^{-1}$ oscillates on a smooth floor. Find its period (in s, to two decimals).",
    0.63, r"1. $T = 2\pi\sqrt{m/k}$.\n2. $T = 2\pi\sqrt{1/100} = 2\pi(0.1) = 0.628 \approx 0.63$ s.", 2 * pi * sqrt(1 / 100), tol=0.01, unit_label="s")
num("phy-q027", JN, P, "phy-10", "Superposition, reflection, standing waves in strings and organ pipes, fundamental mode and harmonics, beats", 2,
    r"A pipe of length $85\ \text{cm}$ is closed at one end. Speed of sound is $340\ \text{m s}^{-1}$. Find its fundamental frequency (in Hz).",
    100, r"1. A closed pipe's fundamental has a node at the closed end and an antinode at the open end: $L = \lambda/4$.\n2. $f_1 = \dfrac{v}{4L} = \dfrac{340}{4 \times 0.85} = 100$ Hz.", 340 / (4 * 0.85), tol=1e-9, unit_label="Hz")
mcq("phy-q028", JN, P, "phy-10", "Superposition, reflection, standing waves in strings and organ pipes, fundamental mode and harmonics, beats", 3,
    r"Tuning fork A ($256\ \text{Hz}$) gives $4$ beats per second with fork B. When B is loaded with a little wax, the beat frequency becomes $6$ per second. The original frequency of B is",
    [r"$260\ \text{Hz}$", r"$252\ \text{Hz}$", r"$250\ \text{Hz}$", r"$262\ \text{Hz}$"], "B",
    r"1. Possible values of $f_B$: $256 \pm 4 = 260$ or $252$ Hz.\n2. Wax lowers $f_B$. If $f_B = 260$, lowering it would reduce beats (toward $256$). If $f_B = 252$, lowering it increases the difference, so beats rise to $6$.\n3. Hence $f_B = 252$ Hz.")
num("phy-q029", JN, P, "phy-11", "Electric charges, conservation of charge, Coulomb's law", 1,
    r"Point charges $1\ \mu\text{C}$ and $4\ \mu\text{C}$ are $30\ \text{cm}$ apart in air. Find the force between them (in N). Use $\dfrac{1}{4\pi\varepsilon_0} = 9\times10^9\ \text{N m}^2\text{C}^{-2}$.",
    0.4, r"1. $F = k\dfrac{q_1q_2}{r^2} = 9\times10^9 \times \dfrac{(1\times10^{-6})(4\times10^{-6})}{(0.3)^2}$.\n2. $= \dfrac{3.6\times10^{-2}}{0.09} = 0.4$ N (repulsive).", 9e9 * 4e-12 / 0.09, tol=1e-9, unit_label="N")
num("phy-q030", JN, P, "phy-11", "Capacitors, series and parallel combination, parallel plate capacitor with and without dielectric, energy stored", 1,
    r"Capacitors of $2\ \mu\text{F}$ and $3\ \mu\text{F}$ are joined in series across a $10\ \text{V}$ battery. Find the charge on each (in $\mu$C).",
    12, r"1. Series: $C_{eq} = \dfrac{2 \times 3}{2 + 3} = 1.2\ \mu\text{F}$.\n2. Series capacitors carry the same charge: $Q = C_{eq}V = 1.2 \times 10 = 12\ \mu\text{C}$.", 6 / 5 * 10, tol=1e-9, unit_label="uC")
mcq("phy-q031", JN, P, "phy-11", "Electric flux, Gauss's law and applications (wire, plane sheet, spherical shell)", 1,
    r"A point charge $q$ sits at the centre of a cube. The electric flux through any one face is",
    [r"$\dfrac{q}{\varepsilon_0}$", r"$\dfrac{q}{4\varepsilon_0}$", r"$\dfrac{q}{8\varepsilon_0}$", r"$\dfrac{q}{6\varepsilon_0}$"], "D",
    r"1. Gauss's law: total flux through the closed cube $= q/\varepsilon_0$.\n2. By symmetry the six faces share it equally: $\dfrac{q}{6\varepsilon_0}$ per face.")
num("phy-q032", JN, P, "phy-12", "Internal resistance, emf of a cell, combination of cells", 1,
    r"A cell of emf $12\ \text{V}$ and internal resistance $1\ \Omega$ is connected to a $5\ \Omega$ resistor. Find the terminal voltage (in V).",
    10, r"1. $I = \dfrac{E}{R + r} = \dfrac{12}{6} = 2$ A.\n2. $V = E - Ir = 12 - 2 = 10$ V (equivalently $IR = 2 \times 5$).", 12 - 12 / 6 * 1, unit_label="V")
num("phy-q033", JN, P, "phy-12", "Series and parallel combinations of resistors, temperature dependence of resistance", 1,
    r"A $6\ \Omega$ and a $3\ \Omega$ resistor are in parallel, and this combination is in series with a $4\ \Omega$ resistor. Find the equivalent resistance (in $\Omega$).",
    6, r"1. Parallel: $\dfrac{6 \times 3}{6 + 3} = 2\ \Omega$.\n2. Series with $4\ \Omega$: $2 + 4 = 6\ \Omega$.", 18 / 9 + 4, unit_label="ohm")
num("phy-q034", JN, P, "phy-13", "Biot-Savart law, field on axis of a circular loop", 2,
    r"A circular loop of radius $10\ \text{cm}$ carries $5\ \text{A}$. Find the magnetic field at its centre (in $\mu$T, to one decimal). $\mu_0 = 4\pi\times10^{-7}\ \text{T m A}^{-1}$.",
    31.4, r"1. $B = \dfrac{\mu_0 I}{2R}$.\n2. $B = \dfrac{4\pi\times10^{-7} \times 5}{0.2} = \pi\times10^{-5}\ \text{T}$.\n3. $\approx 3.14\times10^{-5}$ T $= 31.4\ \mu$T.", 4 * pi * 1e-7 * 5 / 0.2 * 1e6, tol=0.05, unit_label="uT")
mcq("phy-q035", JN, P, "phy-13", "Force on a moving charge in uniform magnetic and electric fields", 2,
    r"A proton and an alpha particle enter the same uniform magnetic field perpendicular to it with equal speeds. The ratio $r_\alpha : r_p$ of their circular path radii is",
    [r"$2:1$", r"$1:2$", r"$4:1$", r"$1:1$"], "A",
    r"1. $r = \dfrac{mv}{qB}$, so at equal $v$ and $B$, $r \propto m/q$.\n2. Alpha: $m = 4m_p$, $q = 2e$, so $m/q = 2(m_p/e)$.\n3. $r_\alpha : r_p = 2:1$.")
num("phy-q036", JN, P, "phy-14", "Faraday's law, induced emf and current, Lenz's law", 1,
    r"A $0.5\ \text{m}$ rod moves at $4\ \text{m s}^{-1}$ perpendicular to its length and to a uniform field $B = 0.2\ \text{T}$. Find the emf between its ends (in V).",
    0.4, r"1. Motional emf: $\varepsilon = Bvl$.\n2. $\varepsilon = 0.2 \times 4 \times 0.5 = 0.4$ V.", 0.2 * 4 * 0.5, tol=1e-9, unit_label="V")
num("phy-q037", JN, P, "phy-14", "LCR series circuit, resonance, power in AC circuits, wattless current", 2,
    r"Find the resonant frequency (in Hz, nearest whole number) of a series LCR circuit with $L = 0.1\ \text{H}$ and $C = 10\ \mu\text{F}$.",
    159, r"1. $f_0 = \dfrac{1}{2\pi\sqrt{LC}}$.\n2. $LC = 0.1 \times 10\times10^{-6} = 10^{-6}$, so $\sqrt{LC} = 10^{-3}$ s.\n3. $f_0 = \dfrac{1000}{2\pi} \approx 159$ Hz.", 1 / (2 * pi * sqrt(0.1 * 10e-6)), tol=0.5, unit_label="Hz")
num("phy-q038", JN, P, "phy-14", "AC generator and transformer", 1,
    r"An ideal transformer steps $220\ \text{V}$ down to $11\ \text{V}$. Its primary has $2000$ turns. How many turns does the secondary have?",
    100, r"1. $\dfrac{V_s}{V_p} = \dfrac{N_s}{N_p}$.\n2. $N_s = 2000 \times \dfrac{11}{220} = 100$.", 2000 * 11 / 220, tol=1e-9)
mcq("phy-q039", JN, P, "phy-15", "Electromagnetic spectrum and uses", 1,
    r"Which sequence lists electromagnetic waves in order of increasing wavelength?",
    [r"Radio, microwave, visible, X-ray", r"Gamma, X-ray, ultraviolet, infrared", r"Infrared, visible, ultraviolet, gamma", r"X-ray, gamma, visible, radio"], "B",
    r"1. The spectrum from short to long wavelength is: gamma, X-ray, UV, visible, IR, microwave, radio.\n2. Only the sequence starting with gamma follows this order.")
num("phy-q040", JN, P, "phy-16", "Refraction at plane and spherical surfaces, thin lens formula, lens maker's formula", 1,
    r"An object is placed $30\ \text{cm}$ in front of a convex lens of focal length $20\ \text{cm}$. Find the image distance (in cm) from the lens.",
    60, r"1. Lens formula (sign convention: $u = -30$, $f = +20$): $\dfrac1v - \dfrac1u = \dfrac1f$.\n2. $\dfrac1v = \dfrac1{20} - \dfrac1{30} = \dfrac{1}{60}$.\n3. $v = +60$ cm: real, inverted image on the other side.", 1 / (1 / 20 - 1 / 30), tol=1e-9, unit_label="cm")
mcq("phy-q041", JN, P, "phy-16", "Total internal reflection and applications", 1,
    r"The critical angle for light going from a medium of refractive index $\sqrt2$ into air is",
    [r"$30^\circ$", r"$60^\circ$", r"$45^\circ$", r"$90^\circ$"], "C",
    r"1. $\sin C = \dfrac{1}{n} = \dfrac{1}{\sqrt2}$.\n2. $C = 45^\circ$.")
num("phy-q042", JN, P, "phy-16", "Interference, Young's double-slit experiment, fringe width, coherent sources", 1,
    r"In Young's double-slit experiment, slit separation $= 1\ \text{mm}$, screen distance $= 1\ \text{m}$, wavelength $= 600\ \text{nm}$. Find the fringe width (in mm).",
    0.6, r"1. $\beta = \dfrac{\lambda D}{d}$.\n2. $\beta = \dfrac{600\times10^{-9} \times 1}{10^{-3}} = 6\times10^{-4}$ m $= 0.6$ mm.", 600e-9 * 1 / 1e-3 * 1e3, tol=1e-9, unit_label="mm")
num("phy-q043", JN, P, "phy-17", "Einstein's photoelectric equation, particle nature of light", 2,
    r"Light of wavelength $310\ \text{nm}$ falls on a metal with work function $2.0\ \text{eV}$. Find the stopping potential (in V). Use $hc = 1240\ \text{eV nm}$.",
    2, r"1. Photon energy $E = \dfrac{1240}{310} = 4.0$ eV.\n2. $K_{max} = E - \phi = 4.0 - 2.0 = 2.0$ eV.\n3. $eV_0 = K_{max} \Rightarrow V_0 = 2.0$ V.", 1240 / 310 - 2.0, tol=1e-9, unit_label="V")
num("phy-q044", JN, P, "phy-17", "Matter waves, de Broglie relation", 2,
    r"An electron is accelerated from rest through $100\ \text{V}$. Find its de Broglie wavelength (in nm, to three decimals). Use $\lambda = \dfrac{1.227}{\sqrt V}$ nm.",
    0.123, r"1. $\lambda = \dfrac{h}{\sqrt{2meV}}$, which for electrons simplifies to $\dfrac{1.227}{\sqrt V}$ nm.\n2. $\lambda = \dfrac{1.227}{10} = 0.1227 \approx 0.123$ nm.", 1.227 / sqrt(100), tol=0.001, unit_label="nm")
num("phy-q045", JN, P, "phy-18", "Bohr model, energy levels, hydrogen spectrum", 1,
    r"Using Bohr's model, find the energy (in eV, to two decimals) of the electron in the $n = 3$ level of hydrogen.",
    -1.51, r"1. $E_n = -\dfrac{13.6}{n^2}$ eV.\n2. $E_3 = -\dfrac{13.6}{9} = -1.51$ eV.", -13.6 / 9, tol=0.005, unit_label="eV")
num("phy-q046", JN, P, "phy-18", "Composition and size of nucleus, atomic masses", 2,
    r"A radioactive sample has a half-life of $5$ days. What percentage of it remains undecayed after $20$ days?",
    6.25, r"1. Number of half-lives $= 20/5 = 4$.\n2. Fraction left $= (1/2)^4 = 1/16$.\n3. $= 6.25\%$.", 100 * 0.5 ** 4, tol=1e-9, unit_label="%")
mcq("phy-q047", JN, P, "phy-19", "Logic gates (OR, AND, NOT, NAND, NOR)", 1,
    r"The output of a NAND gate is fed into a NOT gate. The combination behaves as",
    [r"OR", r"AND", r"NOR", r"XOR"], "B",
    r"1. NAND gives $\overline{A\cdot B}$.\n2. NOT inverts it: $\overline{\overline{A\cdot B}} = A\cdot B$, which is AND.")
num("phy-q048", JN, P, "phy-20", "Vernier callipers and screw gauge", 1,
    r"In a vernier calliper, $10$ vernier divisions coincide with $9$ main-scale divisions, and one main-scale division is $1\ \text{mm}$. Find the least count (in mm).",
    0.1, r"1. $1\ \text{VSD} = \tfrac{9}{10}\ \text{MSD} = 0.9$ mm.\n2. Least count $= 1\ \text{MSD} - 1\ \text{VSD} = 1 - 0.9 = 0.1$ mm.", 1 - 0.9, tol=1e-9, unit_label="mm")

# ---------------- CHEMISTRY ----------------
NA = 6.022e23
mcq("che-q001", JN, C, "che-01", "Atomic and molecular masses, mole concept, molar mass", 1,
    r"How many molecules are present in $4.4\ \text{g}$ of $\text{CO}_2$? ($M = 44\ \text{g mol}^{-1}$, $N_A = 6.022\times10^{23}$)",
    [r"$6.022\times10^{23}$", r"$6.022\times10^{22}$", r"$1.2044\times10^{23}$", r"$3.011\times10^{22}$"], "B",
    r"1. Moles $= 4.4/44 = 0.1$ mol.\n2. Molecules $= 0.1 \times 6.022\times10^{23} = 6.022\times10^{22}$.")
mcq("che-q002", JN, C, "che-01", "Percentage composition, empirical and molecular formulae", 2,
    r"A compound contains $40.0\%$ C, $6.67\%$ H and $53.33\%$ O by mass. Its empirical formula is",
    [r"$\text{CHO}$", r"$\text{CH}_2\text{O}$", r"$\text{C}_2\text{H}_4\text{O}$", r"$\text{CH}_2\text{O}_2$"], "B",
    r"1. Take $100$ g: C $= 40/12 = 3.33$ mol, H $= 6.67/1 = 6.67$ mol, O $= 53.33/16 = 3.33$ mol.\n2. Divide by $3.33$: C : H : O $= 1 : 2 : 1$.\n3. Empirical formula $\text{CH}_2\text{O}$.")
num("che-q003", JN, C, "che-01", "Chemical equations and stoichiometry", 1,
    r"What mass of CaO (in g) is formed when $50\ \text{g}$ of $\text{CaCO}_3$ decomposes completely? ($\text{Ca} = 40$, $\text{C} = 12$, $\text{O} = 16$)",
    28, r"1. $\text{CaCO}_3 \rightarrow \text{CaO} + \text{CO}_2$; $M(\text{CaCO}_3) = 100$, $M(\text{CaO}) = 56$.\n2. Moles of $\text{CaCO}_3 = 50/100 = 0.5$.\n3. Mass of CaO $= 0.5 \times 56 = 28$ g.", 50 / 100 * 56, unit_label="g")
num("che-q004", JN, C, "che-01", "Chemical equations and stoichiometry", 2,
    r"$4\ \text{g}$ of $\text{H}_2$ reacts with $16\ \text{g}$ of $\text{O}_2$. What mass of water (in g) is formed?",
    18, r"1. $2\text{H}_2 + \text{O}_2 \rightarrow 2\text{H}_2\text{O}$.\n2. $n(\text{H}_2) = 2$ mol, $n(\text{O}_2) = 0.5$ mol. $\text{H}_2$ needs only $1$ mol $\text{O}_2$, so $\text{O}_2$ is limiting.\n3. $0.5$ mol $\text{O}_2$ gives $1$ mol $\text{H}_2\text{O} = 18$ g.", min(4 / 2 / 2, 16 / 32) * 2 * 18, unit_label="g")
num("che-q005", JN, C, "che-02", "Quantum mechanical model, quantum numbers, shapes of s, p, d orbitals", 1,
    r"What is the maximum number of electrons in an atom that can have $n = 3$ and $l = 1$?",
    6, r"1. $l = 1$ is a $p$ subshell (here $3p$).\n2. $m_l = -1, 0, +1$: three orbitals.\n3. Each orbital holds $2$ electrons: $3 \times 2 = 6$.", 3 * 2)
num("che-q006", JN, C, "che-02", "Spectrum of hydrogen atom, Bohr model", 2,
    r"Calculate the wavelength (in nm, nearest whole number) of the photon emitted when a hydrogen electron falls from $n = 3$ to $n = 2$. $R_H = 1.097\times10^7\ \text{m}^{-1}$.",
    656, r"1. $\dfrac1\lambda = R_H\left(\dfrac{1}{2^2} - \dfrac{1}{3^2}\right) = R_H\cdot\dfrac{5}{36}$.\n2. $\dfrac1\lambda = 1.097\times10^7 \times 0.1389 = 1.524\times10^6\ \text{m}^{-1}$.\n3. $\lambda = 6.56\times10^{-7}$ m $\approx 656$ nm (red H-alpha line, Balmer series).", 1 / (1.097e7 * 5 / 36) * 1e9, tol=1, unit_label="nm")
mcq("che-q007", JN, C, "che-02", "Aufbau principle, Pauli exclusion principle, Hund's rule, electronic configuration", 1,
    r"The ground-state electronic configuration of chromium ($Z = 24$) is",
    [r"$[\text{Ar}]\,3d^4 4s^2$", r"$[\text{Ar}]\,3d^6$", r"$[\text{Ar}]\,3d^5 4s^1$", r"$[\text{Ar}]\,3d^3 4s^2 4p^1$"], "C",
    r"1. Aufbau order alone predicts $3d^4 4s^2$.\n2. A half-filled $3d^5$ set has extra exchange-energy stabilisation, so one $4s$ electron moves to $3d$.\n3. Observed: $[\text{Ar}]\,3d^5 4s^1$.")
mcq("che-q008", JN, C, "che-03", "VSEPR theory and shapes of molecules", 2,
    r"The shape of $\text{SF}_4$ according to VSEPR theory is",
    [r"tetrahedral", r"square planar", r"see-saw", r"trigonal pyramidal"], "C",
    r"1. S has $6$ valence electrons; $4$ form bonds with F, leaving $1$ lone pair.\n2. $5$ electron domains: trigonal bipyramidal arrangement ($sp^3d$).\n3. The lone pair takes an equatorial site, giving a see-saw shape.")
mcq("che-q009", JN, C, "che-03", "Molecular orbital theory, bond order, magnetic behaviour", 2,
    r"Which species has the highest bond order?",
    [r"$\text{O}_2$", r"$\text{O}_2^{+}$", r"$\text{O}_2^{-}$", r"$\text{O}_2^{2-}$"], "B",
    r"1. Bond order $= \tfrac12(N_b - N_a)$. $\text{O}_2$ has $10$ bonding and $6$ antibonding valence electrons: BO $= 2$.\n2. Removing an antibonding $\pi^*$ electron: $\text{O}_2^+$ has BO $= 2.5$.\n3. $\text{O}_2^- = 1.5$, $\text{O}_2^{2-} = 1$. Highest: $\text{O}_2^+$.")
mcq("che-q010", JN, C, "che-03", "Covalent bond, electronegativity, Fajans' rule, dipole moment", 1,
    r"Which molecule has zero net dipole moment?",
    [r"$\text{H}_2\text{O}$", r"$\text{NH}_3$", r"$\text{CHCl}_3$", r"$\text{CO}_2$"], "D",
    r"1. $\text{CO}_2$ is linear (O=C=O); the two equal C=O bond dipoles point in opposite directions and cancel.\n2. $\text{H}_2\text{O}$ (bent), $\text{NH}_3$ (pyramidal) and $\text{CHCl}_3$ (unsymmetrical tetrahedral) all have net dipoles.")
num("che-q011", JN, C, "che-04", "Hess's law, enthalpies of bond dissociation, combustion, formation, atomisation, sublimation, phase transition, hydration, ionisation and solution", 2,
    r"Given: $\text{C(s)} + \text{O}_2\text{(g)} \rightarrow \text{CO}_2\text{(g)}$, $\Delta H = -393.5\ \text{kJ mol}^{-1}$ and $\text{CO(g)} + \tfrac12\text{O}_2\text{(g)} \rightarrow \text{CO}_2\text{(g)}$, $\Delta H = -283.0\ \text{kJ mol}^{-1}$. Find $\Delta_f H$ of CO(g) (in kJ mol$^{-1}$).",
    -110.5, r"1. Target: $\text{C} + \tfrac12\text{O}_2 \rightarrow \text{CO}$.\n2. Hess's law: (first equation) minus (second equation).\n3. $\Delta_f H = -393.5 - (-283.0) = -110.5\ \text{kJ mol}^{-1}$.", -393.5 + 283.0, tol=1e-9, unit_label="kJ mol^-1")
num("che-q012", JN, C, "che-04", "Second law, spontaneity, entropy, Gibbs energy", 2,
    r"For a reaction $\Delta H = +30\ \text{kJ mol}^{-1}$ and $\Delta S = +100\ \text{J K}^{-1}\text{mol}^{-1}$ (both assumed constant). Above what temperature (in K) is it spontaneous?",
    300, r"1. Spontaneous when $\Delta G = \Delta H - T\Delta S < 0$.\n2. Threshold: $T = \dfrac{\Delta H}{\Delta S} = \dfrac{30000}{100} = 300$ K.\n3. It is spontaneous above $300$ K.", 30000 / 100, unit_label="K")
num("che-q013", JN, C, "che-04", "Gibbs energy change and equilibrium constant", 3,
    r"At $298\ \text{K}$, $\Delta G^\circ = -5.71\ \text{kJ mol}^{-1}$ for a reaction. Estimate its equilibrium constant $K$ (nearest whole number). $R = 8.314\ \text{J mol}^{-1}\text{K}^{-1}$.",
    10, r"1. $\Delta G^\circ = -RT\ln K \Rightarrow \ln K = \dfrac{5710}{8.314 \times 298}$.\n2. $\ln K = 2.305$, so $\log K = 1.001$.\n3. $K \approx 10$.", exp(5710 / (8.314 * 298)), tol=0.3)
num("che-q014", JN, C, "che-05", "Methods of expressing concentration", 1,
    r"$10\ \text{g}$ of NaOH ($M = 40$) is dissolved in $500\ \text{g}$ of water. Find the molality (in mol kg$^{-1}$).",
    0.5, r"1. Moles of NaOH $= 10/40 = 0.25$.\n2. Molality $= \dfrac{0.25}{0.500\ \text{kg}} = 0.5\ \text{mol kg}^{-1}$.", 10 / 40 / 0.5, tol=1e-9, unit_label="mol kg^-1")
num("che-q015", JN, C, "che-05", "Colligative properties: relative lowering of vapour pressure, depression of freezing point, elevation of boiling point, osmotic pressure", 2,
    r"Find the freezing-point depression (in K) of a $0.1\ \text{mol kg}^{-1}$ aqueous NaCl solution assuming complete dissociation. $K_f(\text{water}) = 1.86\ \text{K kg mol}^{-1}$.",
    0.372, r"1. NaCl gives $\text{Na}^+$ and $\text{Cl}^-$, so $i = 2$.\n2. $\Delta T_f = iK_f m = 2 \times 1.86 \times 0.1 = 0.372$ K.", 2 * 1.86 * 0.1, tol=1e-6, unit_label="K")
num("che-q016", JN, C, "che-05", "Colligative properties: relative lowering of vapour pressure, depression of freezing point, elevation of boiling point, osmotic pressure", 2,
    r"Find the osmotic pressure (in atm, two decimals) of a $0.1\ \text{M}$ glucose solution at $300\ \text{K}$. $R = 0.0821\ \text{L atm K}^{-1}\text{mol}^{-1}$.",
    2.46, r"1. Glucose does not dissociate: $i = 1$.\n2. $\pi = CRT = 0.1 \times 0.0821 \times 300 = 2.463$ atm $\approx 2.46$ atm.", 0.1 * 0.0821 * 300, tol=0.01, unit_label="atm")
num("che-q017", JN, C, "che-05", "Vapour pressure, Raoult's law, ideal and non-ideal solutions", 3,
    r"Liquids A ($p_A^\circ = 100$ torr) and B ($p_B^\circ = 200$ torr) form an ideal solution. For an equimolar liquid mixture, find the mole fraction of A in the vapour (two decimals).",
    0.33, r"1. Partial pressures: $p_A = 0.5 \times 100 = 50$ torr, $p_B = 0.5 \times 200 = 100$ torr.\n2. Total $= 150$ torr.\n3. Dalton: $y_A = \dfrac{50}{150} = 0.33$. The vapour is richer in the more volatile B.", 50 / 150, tol=0.005)
mcq("che-q018", JN, C, "che-06", "Law of chemical equilibrium, Kp and Kc, significance of delta G and delta G standard", 1,
    r"For $\text{N}_2\text{(g)} + 3\text{H}_2\text{(g)} \rightleftharpoons 2\text{NH}_3\text{(g)}$, the relation between $K_p$ and $K_c$ is",
    [r"$K_p = K_c(RT)^{2}$", r"$K_p = K_c$", r"$K_p = K_c(RT)^{-2}$", r"$K_p = K_c(RT)^{-1}$"], "C",
    r"1. $K_p = K_c(RT)^{\Delta n_g}$.\n2. $\Delta n_g = 2 - (1 + 3) = -2$.\n3. $K_p = K_c(RT)^{-2}$.")
num("che-q019", JN, C, "che-06", "pH scale, common ion effect, hydrolysis of salts, buffer solutions, solubility product", 1,
    r"Find the pH of $0.01\ \text{M}$ NaOH at $25^\circ\text{C}$.",
    12, r"1. Strong base: $[\text{OH}^-] = 10^{-2}$ M, so pOH $= 2$.\n2. pH $= 14 - 2 = 12$.", 14 + log10(0.01), tol=1e-9)
num("che-q020", JN, C, "che-06", "Ionic equilibrium: acids and bases (Arrhenius, Bronsted-Lowry, Lewis), ionisation of weak acids and bases, ionisation of water", 2,
    r"Find the pH (two decimals) of $0.1\ \text{M}$ acetic acid. $K_a = 1.8\times10^{-5}$.",
    2.87, r"1. Weak acid with small ionisation: $[\text{H}^+] \approx \sqrt{K_aC} = \sqrt{1.8\times10^{-6}}$.\n2. $[\text{H}^+] = 1.34\times10^{-3}$ M.\n3. pH $= -\log(1.34\times10^{-3}) = 2.87$.", -log10(sqrt(1.8e-5 * 0.1)), tol=0.01)
num("che-q021", JN, C, "che-06", "pH scale, common ion effect, hydrolysis of salts, buffer solutions, solubility product", 2,
    r"A buffer has $0.1\ \text{M}$ acetic acid and $0.2\ \text{M}$ sodium acetate. With $\text{p}K_a = 4.74$, find its pH (two decimals). ($\log 2 = 0.30$)",
    5.04, r"1. Henderson-Hasselbalch: pH $= \text{p}K_a + \log\dfrac{[\text{salt}]}{[\text{acid}]}$.\n2. pH $= 4.74 + \log 2 = 4.74 + 0.30 = 5.04$.", 4.74 + log10(2), tol=0.01)
mcq("che-q022", JN, C, "che-06", "pH scale, common ion effect, hydrolysis of salts, buffer solutions, solubility product", 2,
    r"$K_{sp}$ of AgCl is $1.8\times10^{-10}$ at $298$ K. Its molar solubility in pure water is about",
    [r"$1.8\times10^{-10}\ \text{M}$", r"$1.34\times10^{-5}\ \text{M}$", r"$9\times10^{-11}\ \text{M}$", r"$1.34\times10^{-3}\ \text{M}$"], "B",
    r"1. $\text{AgCl} \rightleftharpoons \text{Ag}^+ + \text{Cl}^-$, so $K_{sp} = s^2$.\n2. $s = \sqrt{1.8\times10^{-10}} = 1.34\times10^{-5}$ M.")
num("che-q023", JN, C, "che-07", "Oxidation and reduction, oxidation number, balancing redox reactions", 1,
    r"What is the oxidation number of Cr in $\text{K}_2\text{Cr}_2\text{O}_7$?",
    6, r"1. $2(+1) + 2x + 7(-2) = 0$.\n2. $2x = 12 \Rightarrow x = +6$.", (14 - 2) / 2)
num("che-q024", JN, C, "che-07", "Oxidation and reduction, oxidation number, balancing redox reactions", 2,
    r"In acidic medium, how many moles of $\text{KMnO}_4$ are needed to oxidise $1$ mol of $\text{Fe}^{2+}$ to $\text{Fe}^{3+}$?",
    0.2, r"1. $\text{MnO}_4^- + 8\text{H}^+ + 5e^- \rightarrow \text{Mn}^{2+} + 4\text{H}_2\text{O}$: each $\text{MnO}_4^-$ accepts $5e^-$.\n2. $\text{Fe}^{2+} \rightarrow \text{Fe}^{3+} + e^-$: $1$ mol gives $1$ mol electrons.\n3. Moles of $\text{KMnO}_4 = 1/5 = 0.2$.", 1 / 5, tol=1e-9, unit_label="mol")
num("che-q025", JN, C, "che-07", "Nernst equation, relation between Gibbs energy and EMF", 3,
    r"For $\text{Zn}|\text{Zn}^{2+}(0.01\ \text{M})\,||\,\text{Cu}^{2+}(1\ \text{M})|\text{Cu}$, $E^\circ_{cell} = 1.10\ \text{V}$. Find $E_{cell}$ at $298$ K (in V, three decimals). Use $\dfrac{2.303RT}{F} = 0.0591\ \text{V}$.",
    1.159, r"1. Cell reaction: $\text{Zn} + \text{Cu}^{2+} \rightarrow \text{Zn}^{2+} + \text{Cu}$, $n = 2$.\n2. $E = E^\circ - \dfrac{0.0591}{2}\log\dfrac{[\text{Zn}^{2+}]}{[\text{Cu}^{2+}]} = 1.10 - 0.02955\log(0.01)$.\n3. $= 1.10 + 0.0591 = 1.159$ V.", 1.10 - 0.0591 / 2 * log10(0.01 / 1), tol=0.001, unit_label="V")
num("che-q026", JN, C, "che-07", "Electrolytic and metallic conduction, conductance, specific and molar conductivity, Kohlrausch's law", 2,
    r"A charge of $9650\ \text{C}$ is passed through aqueous $\text{AgNO}_3$. What mass of silver (in g) is deposited? ($\text{Ag} = 108$, $F = 96500\ \text{C mol}^{-1}$)",
    10.8, r"1. Moles of electrons $= 9650/96500 = 0.1$ mol.\n2. $\text{Ag}^+ + e^- \rightarrow \text{Ag}$: $0.1$ mol Ag.\n3. Mass $= 0.1 \times 108 = 10.8$ g.", 9650 / 96500 * 108, tol=1e-9, unit_label="g")
num("che-q027", JN, C, "che-08", "Integrated rate equations and half-lives for zero and first order reactions", 2,
    r"A first-order reaction has a half-life of $10$ min. How long (in min) does it take for $75\%$ of the reactant to be consumed?",
    20, r"1. $75\%$ consumed means $25\% = 1/4$ remains.\n2. $1 \rightarrow \tfrac12 \rightarrow \tfrac14$ is two half-lives.\n3. Time $= 2 \times 10 = 20$ min. (Check: $t = \dfrac{\ln 4}{k}$ with $k = \dfrac{\ln 2}{10}$.)", log(4) / (log(2) / 10), tol=1e-9, unit_label="min")
num("che-q028", JN, C, "che-08", "Elementary and complex reactions, order and molecularity, rate law, rate constant", 1,
    r"Doubling the concentration of reactant A quadruples the rate, other conditions fixed. What is the order with respect to A?",
    2, r"1. Rate $\propto [A]^n$, so $2^n = 4$.\n2. $n = 2$.", log(4) / log(2), tol=1e-9)
num("che-q029", JN, C, "che-08", "Effect of temperature, Arrhenius theory, activation energy, collision theory", 3,
    r"The rate constant of a reaction doubles when temperature rises from $300\ \text{K}$ to $310\ \text{K}$. Estimate the activation energy (in kJ mol$^{-1}$, one decimal). $R = 8.314\ \text{J mol}^{-1}\text{K}^{-1}$.",
    53.6, r"1. $\ln\dfrac{k_2}{k_1} = \dfrac{E_a}{R}\left(\dfrac1{T_1} - \dfrac1{T_2}\right)$.\n2. $\ln 2 = 0.693$; $\dfrac1{300} - \dfrac1{310} = \dfrac{10}{93000} = 1.075\times10^{-4}\ \text{K}^{-1}$.\n3. $E_a = \dfrac{8.314 \times 0.693}{1.075\times10^{-4}} \approx 5.36\times10^4$ J mol$^{-1}$ $= 53.6$ kJ mol$^{-1}$.", 8.314 * log(2) / (1 / 300 - 1 / 310) / 1000, tol=0.1, unit_label="kJ mol^-1")
mcq("che-q030", JN, C, "che-09", "Periodic trends: atomic and ionic radii, ionisation enthalpy, electron gain enthalpy, valence, oxidation states", 2,
    r"Which element has the highest first ionisation enthalpy?",
    [r"B", r"C", r"N", r"O"], "C",
    r"1. Ionisation enthalpy generally rises across period 2.\n2. N ($2p^3$) has a stable half-filled $p$ subshell, so it exceeds O ($2p^4$), where paired-electron repulsion makes one electron easier to remove.\n3. Order: B < C < O < N. Highest: N.")
mcq("che-q031", JN, C, "che-09", "Periodic trends: atomic and ionic radii, ionisation enthalpy, electron gain enthalpy, valence, oxidation states", 2,
    r"Which element has the most negative electron gain enthalpy?",
    [r"F", r"Cl", r"O", r"Br"], "B",
    r"1. Halogens have the most negative values because one electron completes the octet.\n2. F is so small that its compact $2p$ subshell repels the incoming electron, making its value less negative than Cl's.\n3. Most negative: Cl.")
mcq("che-q032", JN, C, "che-10", "Group 13 to Group 18 elements: general introduction", 2,
    r"Which hydrogen halide is the strongest acid in water?",
    [r"HF", r"HCl", r"HBr", r"HI"], "D",
    r"1. Down group 17, the H-X bond becomes longer and weaker.\n2. The weakest bond (H-I) ionises most easily, so HI is the strongest acid.\n3. Order: HF < HCl < HBr < HI.")
num("che-q033", JN, C, "che-11", "General trends: metallic character, ionisation enthalpy, oxidation states, ionic radii, colour, catalytic behaviour, magnetic properties, complex formation, interstitial compounds, alloys", 2,
    r"Calculate the spin-only magnetic moment (in BM, two decimals) of $\text{Fe}^{3+}$ ($Z = 26$).",
    5.92, r"1. Fe: $[\text{Ar}]3d^64s^2$; $\text{Fe}^{3+}$: $[\text{Ar}]3d^5$, with $n = 5$ unpaired electrons.\n2. $\mu = \sqrt{n(n+2)} = \sqrt{35} \approx 5.92$ BM.", sqrt(35), tol=0.01, unit_label="BM")
mcq("che-q034", JN, C, "che-12", "Bonding: valence bond approach and basic ideas of crystal field theory, colour and magnetic properties", 3,
    r"In $[\text{Co(NH}_3)_6]^{3+}$, the hybridisation of cobalt and the magnetic nature of the complex are",
    [r"$sp^3d^2$, paramagnetic", r"$d^2sp^3$, diamagnetic", r"$sp^3$, paramagnetic", r"$dsp^2$, diamagnetic"], "B",
    r"1. $\text{Co}^{3+}$ is $3d^6$.\n2. $\text{NH}_3$ is a strong enough field ligand for $\text{Co}^{3+}$ to pair all six electrons in the lower $t_{2g}$ set (low spin).\n3. Two empty inner $3d$ orbitals give $d^2sp^3$ (octahedral, inner orbital), and with no unpaired electrons the complex is diamagnetic.")
num("che-q035", JN, C, "che-12", "IUPAC nomenclature of mononuclear coordination compounds, isomerism", 1,
    r"How many geometrical isomers does square-planar $[\text{Pt(NH}_3)_2\text{Cl}_2]$ have?",
    2, r"1. In a square plane, the two Cl can be adjacent (cis) or opposite (trans).\n2. Hence $2$ geometrical isomers (cisplatin is the cis form).", 2)
mcq("che-q036", JN, C, "che-14", "Electronic displacement: inductive effect, electromeric effect, resonance and hyperconjugation", 2,
    r"Which compound is the most acidic?",
    [r"Ethanol", r"Phenol", r"4-Nitrophenol", r"Water"], "C",
    r"1. Phenols are more acidic than water and alcohols because the phenoxide ion is resonance-stabilised.\n2. A para $-\text{NO}_2$ group withdraws electrons by $-R$ and $-I$ effects, delocalising the negative charge further.\n3. Order: ethanol < water < phenol < 4-nitrophenol.")
mcq("che-q037", JN, C, "che-14", "Nomenclature (trivial and IUPAC)", 1,
    r"The IUPAC name of $\text{CH}_3\text{CH(CH}_3)\text{CH}_2\text{CH}_2\text{OH}$ is",
    [r"2-methylbutan-4-ol", r"3-methylbutan-1-ol", r"isopentanol-1", r"3-methylpentan-1-ol"], "B",
    r"1. Longest chain containing the C bearing OH: $4$ carbons (butane).\n2. Number from the end nearer to OH: OH on C1, methyl on C3.\n3. Name: 3-methylbutan-1-ol.")
mcq("che-q038", JN, C, "che-15", "Alkenes: geometrical isomerism, mechanism of electrophilic addition (H2, halogens, water, HX, Markovnikov's and peroxide effect), ozonolysis, polymerisation", 2,
    r"Propene reacts with HBr in the presence of benzoyl peroxide. The major product is",
    [r"2-bromopropane", r"1-bromopropane", r"1,2-dibromopropane", r"propan-2-ol"], "B",
    r"1. Peroxides start a free-radical chain: $\text{Br}^\bullet$ adds first to the terminal $\text{CH}_2$, forming the more stable secondary radical.\n2. That radical takes H from HBr, so Br ends up on C1.\n3. Anti-Markovnikov product: 1-bromopropane (Kharasch effect, works only with HBr).")
mcq("che-q039", JN, C, "che-15", "Alkenes: geometrical isomerism, mechanism of electrophilic addition (H2, halogens, water, HX, Markovnikov's and peroxide effect), ozonolysis, polymerisation", 2,
    r"Reductive ozonolysis ($\text{O}_3$, then $\text{Zn/H}_2\text{O}$) of 2-methylbut-2-ene, $(\text{CH}_3)_2\text{C=CHCH}_3$, gives",
    [r"Acetone and acetaldehyde", r"Two molecules of acetone", r"Propanal and formaldehyde", r"Butanone and formaldehyde"], "A",
    r"1. Ozonolysis cleaves C=C and puts C=O on each carbon.\n2. $(\text{CH}_3)_2\text{C=}$ becomes $(\text{CH}_3)_2\text{C=O}$ (acetone); $\text{=CHCH}_3$ becomes $\text{CH}_3\text{CHO}$ (acetaldehyde).")
mcq("che-q040", JN, C, "che-16", "Nature of C-X bond, mechanisms of substitution reactions (SN1, SN2)", 2,
    r"Which alkyl bromide reacts fastest with $\text{OH}^-$ by the $S_N2$ mechanism?",
    [r"$(\text{CH}_3)_3\text{CBr}$", r"$(\text{CH}_3)_2\text{CHBr}$", r"$\text{CH}_3\text{CH}_2\text{Br}$", r"$\text{CH}_3\text{Br}$"], "D",
    r"1. $S_N2$ is a one-step backside attack whose transition state has five groups around carbon.\n2. Bulky groups block the nucleophile, so rate falls: methyl > 1° > 2° > 3°.\n3. Fastest: $\text{CH}_3\text{Br}$.")
mcq("che-q041", JN, C, "che-17", "Aldehydes and ketones: nature of carbonyl group, nucleophilic addition to C=O (HCN, NH3 and derivatives, Grignard reagent), oxidation, reduction (Wolff-Kishner and Clemmensen), acidity of alpha-hydrogen, aldol condensation, Cannizzaro reaction, haloform reaction", 2,
    r"Which compound gives a positive iodoform test?",
    [r"Methanol", r"Propan-1-ol", r"Ethanol", r"Benzaldehyde"], "C",
    r"1. The iodoform test needs a $\text{CH}_3\text{CO}-$ group or a $\text{CH}_3\text{CH(OH)}-$ group (which $\text{I}_2$/NaOH oxidises to it).\n2. Ethanol, $\text{CH}_3\text{CH}_2\text{OH}$, has $\text{CH}_3\text{CH(OH)}-$ with R = H, so it gives yellow $\text{CHI}_3$.\n3. The others lack this unit.")
mcq("che-q042", JN, C, "che-17", "Aldehydes and ketones: nature of carbonyl group, nucleophilic addition to C=O (HCN, NH3 and derivatives, Grignard reagent), oxidation, reduction (Wolff-Kishner and Clemmensen), acidity of alpha-hydrogen, aldol condensation, Cannizzaro reaction, haloform reaction", 1,
    r"Which aldehyde undergoes the Cannizzaro reaction with concentrated NaOH?",
    [r"Acetaldehyde", r"Propanal", r"Formaldehyde", r"Butanal"], "C",
    r"1. The Cannizzaro reaction needs an aldehyde with no $\alpha$-hydrogen; otherwise aldol condensation takes over.\n2. HCHO has no $\alpha$-carbon, so it disproportionates into methanol and formate.")
mcq("che-q043", JN, C, "che-18", "Amines: nomenclature, classification, structure, basic character and identification of primary, secondary and tertiary amines", 3,
    r"In aqueous solution, which is the strongest base?",
    [r"$\text{NH}_3$", r"$\text{CH}_3\text{NH}_2$", r"$(\text{CH}_3)_2\text{NH}$", r"$(\text{CH}_3)_3\text{N}$"], "C",
    r"1. Methyl groups push electron density onto N ($+I$), raising basicity.\n2. In water, the protonated amine is also stabilised by hydrogen bonding; $(\text{CH}_3)_3\text{NH}^+$ has only one N-H, and steric crowding hinders solvation.\n3. Net order for methylamines in water: $(\text{CH}_3)_2\text{NH} > \text{CH}_3\text{NH}_2 > (\text{CH}_3)_3\text{N} > \text{NH}_3$.")
num("che-q044", JN, C, "che-19", "Carbohydrates: classification, monosaccharides (glucose, fructose), constituent monosaccharides of oligosaccharides (sucrose, lactose, maltose)", 2,
    r"How many chiral carbon atoms are present in the open-chain form of D-glucose?",
    4, r"1. Open-chain glucose: $\text{CHO-(CHOH)}_4\text{-CH}_2\text{OH}$.\n2. C1 (CHO) and C6 ($\text{CH}_2\text{OH}$) are not stereocentres.\n3. C2, C3, C4 and C5 each carry four different groups: $4$ chiral centres ($2^4 = 16$ stereoisomers).", 4)
mcq("che-q045", JN, C, "che-13", "Qualitative analysis: detection of nitrogen, sulphur, phosphorus and halogens", 1,
    r"In Lassaigne's test, the presence of nitrogen in an organic compound is shown by the formation of",
    [r"a blood-red colour", r"Prussian blue", r"a violet colour", r"a white precipitate"], "B",
    r"1. Fusion with Na converts N (with C) into NaCN.\n2. $\text{FeSO}_4$, then acidification, forms iron(III) hexacyanoferrate(II), $\text{Fe}_4[\text{Fe(CN)}_6]_3$, which is Prussian blue.\n3. (Blood red indicates N and S together, as thiocyanate.)")
mcq("che-q046", JN, C, "che-20", "Chemistry involved in titrimetric exercises: acids, bases, indicators, oxalic acid vs KMnO4, Mohr's salt vs KMnO4", 1,
    r"In the titration of oxalic acid against $\text{KMnO}_4$ in acidic medium, the end point is detected using",
    [r"phenolphthalein", r"methyl orange", r"starch", r"$\text{KMnO}_4$ itself (self-indicator)"], "D",
    r"1. $\text{MnO}_4^-$ is intensely purple while $\text{Mn}^{2+}$ is nearly colourless.\n2. The first excess drop of $\text{KMnO}_4$ leaves a permanent light pink colour, which marks the end point.")
num("che-q047", JN, C, "che-14", "Tetravalency of carbon, shapes of simple molecules, hybridisation", 1,
    r"What is the degree of unsaturation (double-bond equivalent) of $\text{C}_6\text{H}_6$?",
    4, r"1. DBE $= C - \dfrac{H}{2} + \dfrac{N}{2} + 1$.\n2. $= 6 - 3 + 0 + 1 = 4$ (benzene: one ring + three C=C).", 6 - 6 / 2 + 1)
