C = []
def c(id, subject, unit, title, body, formulas):
    C.append(dict(id=id, subject=subject, unitId=unit, title=title, body=body.strip(), keyFormulas=formulas))

P, CH, M, B = "physics", "chemistry", "mathematics", "biology"

# ---------------- PHYSICS ----------------
c("con-phy-01", P, "phy-01", "Dimensional analysis and error propagation", r"""
Every physical quantity can be written in terms of base dimensions such as mass $[M]$, length $[L]$ and time $[T]$. Force, for example, is $[MLT^{-2}]$. Two uses matter for exams. First, **checking equations**: each term added or equated must have the same dimensions, so $v = u + at$ passes while $v = u + at^2$ fails. Second, **deriving relations**: if the period of a pendulum depends only on length $l$ and $g$, then $T \propto l^a g^b$ and matching powers gives $T \propto \sqrt{l/g}$. Dimensional analysis cannot find pure-number constants such as $2\pi$, and it cannot handle sums of terms or functions like $\sin$ and $\log$, whose arguments must be dimensionless.

Errors combine by simple rules. For sums and differences, **absolute** errors add: $\Delta(A \pm B) = \Delta A + \Delta B$. For products, quotients and powers, **relative** errors add, weighted by the power: if $Z = A^p B^q / C^r$, then $\frac{\Delta Z}{Z} = p\frac{\Delta A}{A} + q\frac{\Delta B}{B} + r\frac{\Delta C}{C}$. That is why the quantity with the highest power, such as the time period in $g = 4\pi^2 L/T^2$, must be measured most carefully. Results should keep no more significant figures than the least precise input.
""", [r"\frac{\Delta Z}{Z} = p\frac{\Delta A}{A} + q\frac{\Delta B}{B} + r\frac{\Delta C}{C}", r"\Delta(A \pm B) = \Delta A + \Delta B"])

c("con-phy-02", P, "phy-02", "Projectile motion", r"""
A projectile moves under gravity alone, so its motion splits into two independent parts. Horizontally there is no force, so velocity $u\cos\theta$ stays constant. Vertically there is a constant acceleration $-g$, starting from $u\sin\theta$. Treat each direction with the ordinary equations of motion and connect them only through time.

From this split come the standard results for launch and landing at the same level. Time of flight is $T = \frac{2u\sin\theta}{g}$, maximum height is $H = \frac{u^2\sin^2\theta}{2g}$, and range is $R = \frac{u^2\sin 2\theta}{g}$. Range is greatest at $45^\circ$, and complementary angles such as $30^\circ$ and $60^\circ$ give equal ranges but different heights and flight times. Eliminating $t$ gives the parabolic path $y = x\tan\theta - \frac{gx^2}{2u^2\cos^2\theta}$.

Common traps: at the top, the velocity is not zero; only its vertical part is, so speed equals $u\cos\theta$. Acceleration is $g$ downward at every point, including the top. For a ball thrown horizontally from height $h$, the fall time $\sqrt{2h/g}$ does not depend on the horizontal speed, which only decides how far it travels.
""", [r"T = \frac{2u\sin\theta}{g}", r"H = \frac{u^2\sin^2\theta}{2g}", r"R = \frac{u^2\sin2\theta}{g}", r"y = x\tan\theta - \frac{gx^2}{2u^2\cos^2\theta}"])

c("con-phy-03", P, "phy-03", "Newton's laws and free-body diagrams", r"""
Newton's first law defines inertial frames: a body keeps its velocity unless a net force acts. The second law, $\vec F_{net} = \frac{d\vec p}{dt} = m\vec a$ for constant mass, is the working tool. The third law says forces come in equal and opposite pairs acting on **different** bodies, so they never cancel in one body's equation.

Solving problems is mostly about a clean **free-body diagram**. Isolate one body, draw every force acting on it (weight $mg$, normal reaction, tension, friction, applied forces), choose axes along the likely acceleration, and write $\sum F = ma$ for each axis. For connected bodies, either treat the system as one mass to get acceleration, then isolate one block to find an internal force such as tension or contact force.

Friction opposes relative sliding. Static friction adjusts itself up to a limit $f_s \le \mu_s N$; kinetic friction is roughly constant, $f_k = \mu_k N$. On an incline, compare $mg\sin\theta$ with $\mu mg\cos\theta$ to decide whether a block slides; the angle of repose satisfies $\tan\theta = \mu_s$. In circular motion, a net inward force $mv^2/r$ is required, supplied by tension, friction, gravity or a normal-force component; on a frictionless banked road $\tan\theta = v^2/rg$.
""", [r"\vec F_{net} = \frac{d\vec p}{dt} = m\vec a", r"f_s \le \mu_s N,\ f_k = \mu_k N", r"\tan\theta = \frac{v^2}{rg}"])

c("con-phy-04", P, "phy-04", "Work-energy theorem and collisions", r"""
Work done by a force is $W = \int \vec F\cdot d\vec s$; for a constant force it is $Fs\cos\theta$. The **work-energy theorem** states that the net work by all forces equals the change in kinetic energy, $W_{net} = \Delta K$. For conservative forces like gravity and springs we define potential energy, $mgh$ and $\tfrac12 kx^2$, and if only such forces do work, mechanical energy $K + U$ stays constant. Friction is non-conservative and turns mechanical energy into heat. Power is the rate of doing work, $P = \frac{dW}{dt} = \vec F\cdot\vec v$.

In any collision without external impulse, **linear momentum is conserved**. Kinetic energy is conserved only in elastic collisions. The coefficient of restitution $e$ compares separation speed to approach speed: $e = 1$ is elastic, $e = 0$ is perfectly inelastic (bodies stick). For a 1-D elastic collision with the second body at rest, $v_1 = \frac{m_1 - m_2}{m_1 + m_2}u_1$ and $v_2 = \frac{2m_1}{m_1 + m_2}u_1$, so equal masses simply exchange velocities. In a perfectly inelastic collision the energy lost is $\frac{m_1 m_2}{2(m_1 + m_2)}(u_1 - u_2)^2$.
""", [r"W_{net} = \Delta K", r"P = \vec F\cdot\vec v", r"v_1 = \frac{m_1 - m_2}{m_1 + m_2}u_1,\ v_2 = \frac{2m_1}{m_1 + m_2}u_1", r"\Delta K_{lost} = \frac{m_1m_2}{2(m_1+m_2)}(u_1-u_2)^2"])

c("con-phy-05", P, "phy-05", "Moment of inertia and rolling motion", r"""
Moment of inertia $I = \sum m_i r_i^2$ measures how hard it is to change a body's rotation, just as mass resists changes in linear motion. It depends on the axis. Two theorems shift axes: the **parallel axes theorem**, $I = I_{cm} + Md^2$, works for any body; the **perpendicular axes theorem**, $I_z = I_x + I_y$, works only for flat (laminar) bodies. Standard values worth remembering: ring $MR^2$, disc $\tfrac12 MR^2$, solid sphere $\tfrac25 MR^2$, hollow sphere $\tfrac23 MR^2$, rod about centre $\tfrac{1}{12}ML^2$.

Rotational dynamics mirrors linear dynamics: $\tau = I\alpha$, $L = I\omega$, $K = \tfrac12 I\omega^2$. With no external torque, angular momentum is conserved, which is why a diver spins faster by tucking in.

In **rolling without slipping**, the contact point is momentarily at rest, so $v = R\omega$. Total kinetic energy is $\tfrac12 mv^2\left(1 + \frac{k^2}{R^2}\right)$ where $k$ is the radius of gyration. Down an incline of height $h$, $v = \sqrt{\frac{2gh}{1 + k^2/R^2}}$ and $a = \frac{g\sin\theta}{1 + k^2/R^2}$. Smaller $k^2/R^2$ means faster rolling, so a solid sphere beats a disc, which beats a ring.
""", [r"I = I_{cm} + Md^2", r"\tau = I\alpha,\ L = I\omega", r"v = \sqrt{\frac{2gh}{1 + k^2/R^2}}", r"a = \frac{g\sin\theta}{1 + k^2/R^2}"])

c("con-phy-06", P, "phy-06", "Gravitation, orbits and escape velocity", r"""
Newton's law of gravitation gives the attraction between two masses as $F = \frac{Gm_1m_2}{r^2}$. Near Earth's surface $g = \frac{GM}{R^2}$. Gravity weakens with height as $g_h = g\left(\frac{R}{R+h}\right)^2$, which is approximately $g(1 - 2h/R)$ when $h \ll R$, and with depth as $g_d = g(1 - d/R)$, becoming zero at the centre.

Gravitational potential energy of two masses is $U = -\frac{GMm}{r}$; it is negative because work must be done to separate them to infinity. **Escape velocity** is the minimum launch speed to reach infinity: $v_e = \sqrt{\frac{2GM}{R}} = \sqrt{2gR} \approx 11.2\ \text{km s}^{-1}$ for Earth. It does not depend on the mass of the object or the launch direction.

For a satellite in a circular orbit of radius $r$, gravity provides the centripetal force, so orbital speed is $v_o = \sqrt{\frac{GM}{r}}$, and close to the surface $v_e = \sqrt2\,v_o$. Its kinetic energy is $\frac{GMm}{2r}$, potential energy $-\frac{GMm}{r}$, and total energy $-\frac{GMm}{2r}$. Kepler's third law follows: $T^2 \propto r^3$. A geostationary satellite has a 24-hour period and orbits about $36{,}000$ km above the equator.
""", [r"F = \frac{Gm_1m_2}{r^2}", r"v_e = \sqrt{\frac{2GM}{R}}", r"v_o = \sqrt{\frac{GM}{r}}", r"T^2 = \frac{4\pi^2}{GM}r^3"])

c("con-phy-07", P, "phy-07", "Fluids: continuity, Bernoulli and viscosity", r"""
For an ideal fluid (incompressible, non-viscous, steady flow), the **equation of continuity** says the volume flow rate is the same everywhere along a tube: $A_1v_1 = A_2v_2$. Narrow sections therefore have faster flow. **Bernoulli's principle** is energy conservation per unit volume along a streamline: $P + \tfrac12\rho v^2 + \rho gh$ is constant. Where speed rises, pressure falls. This explains the venturimeter, atomisers, aeroplane lift and roofs being blown off in storms. Torricelli's law, $v = \sqrt{2gh}$ for liquid escaping a hole at depth $h$, follows directly.

Real fluids have **viscosity**, an internal friction. Viscous force between layers is $F = \eta A\frac{dv}{dx}$. A small sphere falling through a viscous fluid feels Stokes' drag $6\pi\eta rv$. It speeds up until drag plus buoyancy balance weight, reaching terminal velocity $v_t = \frac{2r^2(\rho - \sigma)g}{9\eta}$, which grows as $r^2$. Flow stays streamlined at low Reynolds number $Re = \frac{\rho vD}{\eta}$ and becomes turbulent above about $2000$-$3000$.

Surface tension $S$ is force per unit length on a liquid surface. Excess pressure inside a drop is $2S/r$, and inside a soap bubble (two surfaces) $4S/r$. Capillary rise is $h = \frac{2S\cos\theta}{r\rho g}$.
""", [r"A_1v_1 = A_2v_2", r"P + \tfrac12\rho v^2 + \rho gh = \text{constant}", r"v_t = \frac{2r^2(\rho-\sigma)g}{9\eta}", r"h = \frac{2S\cos\theta}{r\rho g}"])

c("con-phy-08", P, "phy-08", "First law of thermodynamics and thermodynamic processes", r"""
The first law is energy conservation for heat and work: $\Delta U = Q - W$, where $Q$ is heat supplied **to** the system and $W$ is work done **by** it. Internal energy $U$ is a state function, so $\Delta U$ depends only on the start and end states, while $Q$ and $W$ depend on the path. For an ideal gas, $U$ depends only on temperature: $\Delta U = nC_v\Delta T$.

Four standard processes for an ideal gas. **Isochoric** (constant volume): $W = 0$, so $Q = \Delta U$. **Isobaric** (constant pressure): $W = P\Delta V$ and $Q = nC_p\Delta T$, with $C_p - C_v = R$. **Isothermal** (constant $T$): $\Delta U = 0$, so $Q = W = nRT\ln\frac{V_2}{V_1}$. **Adiabatic** (no heat exchange): $PV^\gamma$ is constant, $W = \frac{P_1V_1 - P_2V_2}{\gamma - 1}$, and the gas cools when it expands.

On a $P$-$V$ graph, work is the area under the curve, and in a cyclic process the net work equals the enclosed area. The adiabatic curve is steeper than the isothermal one by a factor $\gamma$. The second law limits conversion of heat to work: a Carnot engine between $T_1$ and $T_2$ has the maximum possible efficiency $\eta = 1 - T_2/T_1$.
""", [r"\Delta U = Q - W", r"C_p - C_v = R", r"W_{iso} = nRT\ln\frac{V_2}{V_1}", r"PV^\gamma = \text{const}", r"\eta = 1 - \frac{T_2}{T_1}"])

c("con-phy-09", P, "phy-10", "Simple harmonic motion", r"""
Simple harmonic motion (SHM) occurs when the restoring force is proportional to displacement and opposite to it: $F = -kx$, so $a = -\omega^2x$ with $\omega = \sqrt{k/m}$. The solution is $x = A\sin(\omega t + \phi)$, where $A$ is amplitude and $\phi$ the initial phase. The period $T = 2\pi/\omega$ does not depend on amplitude, which is what makes pendulum clocks work.

Velocity is $v = \omega\sqrt{A^2 - x^2}$: largest at the mean position ($\omega A$), zero at the extremes. Acceleration magnitude is largest at the extremes ($\omega^2A$) and zero at the mean position. Kinetic energy $\tfrac12 m\omega^2(A^2 - x^2)$ and potential energy $\tfrac12 m\omega^2x^2$ trade off, keeping total energy $\tfrac12 m\omega^2A^2$ constant.

Standard systems: a spring-mass system has $T = 2\pi\sqrt{m/k}$, independent of $g$, so it is the same on the Moon; a simple pendulum (small angles) has $T = 2\pi\sqrt{l/g}$, independent of mass. Springs in series add like resistors in parallel, $\frac{1}{k} = \frac{1}{k_1} + \frac{1}{k_2}$, and in parallel they add directly. Cutting a spring into $n$ equal pieces multiplies each piece's spring constant by $n$.
""", [r"a = -\omega^2 x", r"x = A\sin(\omega t + \phi)", r"v = \omega\sqrt{A^2 - x^2}", r"T = 2\pi\sqrt{m/k}", r"T = 2\pi\sqrt{l/g}"])

c("con-phy-10", P, "phy-11", "Gauss's law and electric field of symmetric charges", r"""
Electric flux through a surface is $\Phi = \oint \vec E\cdot d\vec A$. **Gauss's law** says the total flux through any closed surface equals the enclosed charge divided by $\varepsilon_0$: $\oint \vec E\cdot d\vec A = \frac{q_{enc}}{\varepsilon_0}$. Charges outside the surface contribute zero net flux, although they still affect the field at each point.

Gauss's law is easy to use only when symmetry lets us pull $E$ out of the integral. Choose a Gaussian surface on which $E$ is constant and either parallel or perpendicular to the surface. Standard results:
- Infinite line charge $\lambda$: $E = \frac{\lambda}{2\pi\varepsilon_0 r}$ (cylinder).
- Infinite plane sheet $\sigma$: $E = \frac{\sigma}{2\varepsilon_0}$, independent of distance (pillbox).
- Charged conductor surface: $E = \frac{\sigma}{\varepsilon_0}$ just outside, zero inside.
- Thin spherical shell $Q$: $E = \frac{Q}{4\pi\varepsilon_0 r^2}$ outside, as if all charge were at the centre; $E = 0$ inside.
- Uniformly charged solid sphere: $E = \frac{Qr}{4\pi\varepsilon_0 R^3}$ inside, growing linearly.

For a charge at the centre of a cube, symmetry gives flux $\frac{q}{6\varepsilon_0}$ through each face. For a charge at a cube corner, only $\frac18$ of the field lines enter the cube.
""", [r"\oint \vec E\cdot d\vec A = \frac{q_{enc}}{\varepsilon_0}", r"E_{line} = \frac{\lambda}{2\pi\varepsilon_0 r}", r"E_{sheet} = \frac{\sigma}{2\varepsilon_0}", r"E_{shell,out} = \frac{Q}{4\pi\varepsilon_0 r^2}"])

c("con-phy-11", P, "phy-11", "Capacitors and energy storage", r"""
A capacitor stores charge $Q$ on two conductors at potential difference $V$; capacitance is $C = Q/V$, measured in farads. For a parallel-plate capacitor, $C = \frac{\varepsilon_0 A}{d}$. Filling the gap completely with a dielectric of constant $K$ multiplies capacitance by $K$. A slab of thickness $t < d$ gives $C = \frac{\varepsilon_0 A}{d - t + t/K}$, and a metal slab acts like $K \to \infty$.

Combinations: in **parallel**, the voltage is common and $C_{eq} = C_1 + C_2 + \ldots$; in **series**, the charge is common and $\frac{1}{C_{eq}} = \frac{1}{C_1} + \frac{1}{C_2} + \ldots$ This is the reverse of the rules for resistors.

Energy stored is $U = \tfrac12 CV^2 = \frac{Q^2}{2C} = \tfrac12 QV$, located in the electric field with energy density $u = \tfrac12\varepsilon_0E^2$. Two classic cases with a dielectric inserted: with the battery **connected**, $V$ is fixed, so $Q$, $C$ and $U$ all rise by $K$; with the battery **disconnected**, $Q$ is fixed, so $V$ and $U$ fall by $K$. When two charged capacitors are joined, charge is shared until potentials equal, and some energy is always lost as heat and radiation.
""", [r"C = \frac{\varepsilon_0 A}{d}", r"C_{parallel} = \sum C_i,\ \frac{1}{C_{series}} = \sum\frac{1}{C_i}", r"U = \tfrac12CV^2 = \frac{Q^2}{2C}", r"u = \tfrac12\varepsilon_0E^2"])

c("con-phy-12", P, "phy-12", "Kirchhoff's laws and circuit analysis", r"""
Ohm's law, $V = IR$, links current and voltage for ohmic conductors, with $R = \rho\frac{l}{A}$. Microscopically, current is $I = neAv_d$, where $v_d$ is the small drift velocity of electrons. A real cell of emf $E$ and internal resistance $r$ gives terminal voltage $V = E - Ir$ while supplying current, and $V = E + Ir$ while being charged.

For networks that do not reduce to simple series and parallel parts, use **Kirchhoff's laws**. The **junction rule** (charge conservation): the sum of currents entering a junction equals the sum leaving. The **loop rule** (energy conservation): the algebraic sum of potential changes around any closed loop is zero. Sign convention: crossing a resistor in the direction of current is a drop of $IR$; crossing a cell from $-$ to $+$ is a rise of $E$.

A **Wheatstone bridge** is balanced, with no current through the galvanometer, when $\frac{P}{Q} = \frac{R}{S}$; the metre bridge applies this to find an unknown resistance. Power dissipated is $P = I^2R = V^2/R$. Maximum power is delivered to an external load when $R = r$. Resistors combine as $R_s = \sum R_i$ in series and $\frac{1}{R_p} = \sum\frac{1}{R_i}$ in parallel.
""", [r"V = IR,\ R = \rho\frac{l}{A}", r"I = neAv_d", r"V = E - Ir", r"\sum I_{in} = \sum I_{out},\ \sum \Delta V_{loop} = 0", r"\frac{P}{Q} = \frac{R}{S}"])

c("con-phy-13", P, "phy-14", "Electromagnetic induction and AC circuits", r"""
**Faraday's law**: a changing magnetic flux through a circuit induces an emf $\varepsilon = -\frac{d\Phi_B}{dt}$, where $\Phi_B = \vec B\cdot\vec A$. **Lenz's law**, the minus sign, says the induced current opposes the change that causes it, which is energy conservation in action. A rod of length $l$ moving at speed $v$ perpendicular to $B$ develops motional emf $Blv$. A coil rotating at $\omega$ produces $\varepsilon = NBA\omega\sin\omega t$, the basis of an AC generator.

Self-inductance $L$ opposes changes in a coil's own current, $\varepsilon = -L\frac{dI}{dt}$, and stores energy $\tfrac12 LI^2$.

In AC circuits, rms values $I_{rms} = I_0/\sqrt2$ are what meters show. Reactances: $X_L = \omega L$ and $X_C = \frac{1}{\omega C}$. A series LCR circuit has impedance $Z = \sqrt{R^2 + (X_L - X_C)^2}$ and phase angle $\tan\phi = \frac{X_L - X_C}{R}$. At resonance $X_L = X_C$, so $\omega_0 = \frac{1}{\sqrt{LC}}$, $Z = R$, and current is maximum. Average power is $P = V_{rms}I_{rms}\cos\phi$, so a purely inductive or capacitive circuit draws wattless current. An ideal transformer obeys $\frac{V_s}{V_p} = \frac{N_s}{N_p} = \frac{I_p}{I_s}$.
""", [r"\varepsilon = -\frac{d\Phi_B}{dt}", r"\varepsilon = Blv", r"Z = \sqrt{R^2 + (X_L - X_C)^2}", r"\omega_0 = \frac{1}{\sqrt{LC}}", r"P = V_{rms}I_{rms}\cos\phi"])

c("con-phy-14", P, "phy-16", "Lenses, mirrors and refraction", r"""
Use one sign convention consistently. In the NCERT Cartesian convention, distances are measured from the pole or optical centre, positive in the direction of incident light. Then the **mirror formula** is $\frac1v + \frac1u = \frac1f$ with $f = R/2$, and the **thin lens formula** is $\frac1v - \frac1u = \frac1f$. Magnification is $m = -\frac vu$ for mirrors and $m = \frac vu$ for lenses; a negative $m$ means an inverted, real image.

The **lens maker's formula** links focal length to shape and material: $\frac1f = (n - 1)\left(\frac{1}{R_1} - \frac{1}{R_2}\right)$. A lens immersed in a liquid uses the relative index $n_{lens}/n_{liquid}$; if the indices match, the lens disappears optically. Power is $P = 1/f$ in dioptres with $f$ in metres, and thin lenses in contact add powers: $P = P_1 + P_2$.

Refraction obeys Snell's law $n_1\sin\theta_1 = n_2\sin\theta_2$. Going from denser to rarer medium beyond the critical angle $\sin C = \frac{n_2}{n_1}$ causes total internal reflection, used in optical fibres. A prism gives deviation; at minimum deviation, $n = \frac{\sin\frac{A + \delta_m}{2}}{\sin\frac A2}$. Apparent depth is real depth divided by $n$.
""", [r"\frac1v + \frac1u = \frac1f\ (\text{mirror})", r"\frac1v - \frac1u = \frac1f\ (\text{lens})", r"\frac1f = (n-1)\left(\frac1{R_1} - \frac1{R_2}\right)", r"\sin C = \frac{n_2}{n_1}", r"n = \frac{\sin\frac{A+\delta_m}{2}}{\sin\frac A2}"])

c("con-phy-15", P, "phy-16", "Young's double-slit experiment", r"""
Interference needs **coherent** sources: same frequency and a constant phase difference. Thomas Young achieved this by splitting light from one slit into two slits separated by $d$. On a screen at distance $D \gg d$, the path difference at height $y$ is $\Delta x = \frac{yd}{D}$.

Bright fringes (constructive) occur where $\Delta x = n\lambda$, and dark fringes (destructive) where $\Delta x = (2n - 1)\frac{\lambda}{2}$. The **fringe width**, the spacing between neighbouring bright fringes, is $\beta = \frac{\lambda D}{d}$. Angular fringe width is $\lambda/d$. Fringe width increases with wavelength (red fringes are wider than blue) and screen distance, and decreases with slit separation. Immersing the apparatus in a medium of index $n$ shrinks $\beta$ by a factor $n$ because $\lambda$ becomes $\lambda/n$.

Intensity: with two waves of intensity $I_1$ and $I_2$ and phase difference $\phi$, $I = I_1 + I_2 + 2\sqrt{I_1I_2}\cos\phi$. For equal slits, $I = 4I_0\cos^2\frac\phi2$, so maxima are four times one slit's intensity and minima are completely dark. Placing a thin film of thickness $t$ and index $\mu$ over one slit shifts the whole pattern by $\frac{(\mu - 1)tD}{d}$ toward that slit, without changing fringe width.
""", [r"\Delta x = \frac{yd}{D}", r"\beta = \frac{\lambda D}{d}", r"I = I_1 + I_2 + 2\sqrt{I_1I_2}\cos\phi", r"\text{shift} = \frac{(\mu-1)tD}{d}"])

c("con-phy-16", P, "phy-17", "Photoelectric effect", r"""
When light of high enough frequency falls on a metal, electrons are emitted instantly. Experiments showed features that wave theory could not explain: there is a **threshold frequency** $\nu_0$ below which no electrons come out however bright the light; the maximum kinetic energy of electrons depends on frequency, not intensity; and intensity only changes how many electrons are emitted, so it affects the photocurrent.

Einstein explained this by treating light as photons of energy $E = h\nu$. One photon gives all its energy to one electron. Part of it, the **work function** $\phi_0 = h\nu_0$, frees the electron from the metal, and the rest is kinetic energy: $K_{max} = h\nu - \phi_0$. The reverse voltage that just stops the fastest electrons is the stopping potential $V_0$, with $eV_0 = K_{max}$.

A graph of $V_0$ against $\nu$ is a straight line with slope $h/e$, the same for every metal, and an intercept at the threshold frequency, which differs between metals. A handy shortcut: photon energy in eV is $E = \frac{1240}{\lambda(\text{nm})}$. Matter waves complete the picture: a particle of momentum $p$ has de Broglie wavelength $\lambda = \frac hp$; for an electron accelerated through $V$ volts, $\lambda \approx \frac{1.227}{\sqrt V}$ nm.
""", [r"E = h\nu = \frac{hc}{\lambda}", r"K_{max} = h\nu - \phi_0 = eV_0", r"E(\text{eV}) = \frac{1240}{\lambda(\text{nm})}", r"\lambda = \frac hp"])

c("con-phy-17", P, "phy-18", "Bohr model and radioactivity", r"""
Bohr's model of hydrogen assumes electrons move only in orbits where angular momentum is quantised, $mvr = \frac{nh}{2\pi}$, and emit or absorb radiation only when jumping between orbits. For hydrogen-like ions with atomic number $Z$: radius $r_n = 0.529\frac{n^2}{Z}$ Å, speed $v_n = 2.18\times10^6\frac Zn$ m/s, and energy $E_n = -13.6\frac{Z^2}{n^2}$ eV. A transition emits a photon with $\frac1\lambda = RZ^2\left(\frac1{n_1^2} - \frac1{n_2^2}\right)$. Series ending at $n_1 = 1$ is Lyman (UV), at $n_1 = 2$ Balmer (visible), and at $n_1 = 3$ Paschen (IR).

Nuclei have radius $R = R_0A^{1/3}$, so nuclear density is nearly constant. The **mass defect** $\Delta m$ is the difference between the separate nucleon masses and the nuclear mass; binding energy is $\Delta m\,c^2$, where $1\ \text{u} = 931.5$ MeV. Binding energy per nucleon peaks near iron, which is why both fission of heavy nuclei and fusion of light ones release energy.

Radioactive decay is first order: $N = N_0e^{-\lambda t}$, half-life $T_{1/2} = \frac{0.693}{\lambda}$, and mean life $\tau = 1/\lambda$. After $n$ half-lives, $(1/2)^n$ of the sample remains.
""", [r"E_n = -13.6\frac{Z^2}{n^2}\ \text{eV}", r"\frac1\lambda = RZ^2\left(\frac1{n_1^2} - \frac1{n_2^2}\right)", r"N = N_0e^{-\lambda t}", r"T_{1/2} = \frac{0.693}{\lambda}", r"R = R_0A^{1/3}"])

# ---------------- CHEMISTRY ----------------
c("con-che-01", CH, "che-01", "Mole concept and stoichiometry", r"""
A **mole** is $6.022\times10^{23}$ (Avogadro's number, $N_A$) entities. The molar mass in grams per mole equals the atomic or molecular mass in u, so $n = \frac{m}{M}$. For gases at STP (273 K, 1 atm), one mole occupies $22.4$ L; under the IUPAC standard of 1 bar it is $22.7$ L. Always check which convention a question uses.

Percentage composition leads to the **empirical formula**: convert each mass percentage to moles, divide by the smallest, and round to simple whole numbers. The molecular formula is $n$ times the empirical formula, where $n = \frac{\text{molar mass}}{\text{empirical formula mass}}$.

A balanced equation gives mole ratios, not mass ratios. Method: convert given masses to moles, find the **limiting reagent** by comparing available moles with the required ratio, then compute products from the limiting reagent only. Percentage yield is $\frac{\text{actual}}{\text{theoretical}}\times100$.

Concentration terms: molarity $M = \frac{\text{mol solute}}{\text{L solution}}$ changes with temperature; molality $m = \frac{\text{mol solute}}{\text{kg solvent}}$ does not. Mole fraction $x_i = n_i/n_{total}$, and fractions sum to $1$. For dilution, $M_1V_1 = M_2V_2$. In redox titrations, use equivalents: $N_1V_1 = N_2V_2$, with normality $= $ molarity $\times$ $n$-factor.
""", [r"n = \frac mM = \frac{N}{N_A}", r"M = \frac{n_{solute}}{V_{solution}(L)}", r"m = \frac{n_{solute}}{W_{solvent}(kg)}", r"M_1V_1 = M_2V_2"])

c("con-che-02", CH, "che-02", "Quantum numbers and electronic configuration", r"""
Each electron in an atom is described by four quantum numbers. The **principal** quantum number $n = 1, 2, 3, \ldots$ sets the shell and main energy. The **azimuthal** quantum number $l = 0$ to $n-1$ sets the subshell shape ($s, p, d, f$ for $l = 0, 1, 2, 3$) and orbital angular momentum $\sqrt{l(l+1)}\,\frac{h}{2\pi}$. The **magnetic** quantum number $m_l = -l$ to $+l$ gives the orientation, so a subshell has $2l + 1$ orbitals. The **spin** quantum number $m_s = \pm\tfrac12$.

A shell holds $n^2$ orbitals and $2n^2$ electrons. Nodes: radial nodes $= n - l - 1$, angular nodes $= l$, total $= n - 1$.

Filling follows three rules. **Aufbau**: fill in order of increasing $(n + l)$, and for equal $(n + l)$, the lower $n$ first: $1s, 2s, 2p, 3s, 3p, 4s, 3d, 4p, \ldots$ **Pauli exclusion**: no two electrons share all four quantum numbers, so an orbital holds at most two electrons with opposite spins. **Hund's rule**: within a subshell, electrons occupy orbitals singly with parallel spins before pairing.

Half-filled and fully filled subshells have extra stability from symmetry and exchange energy. That causes the exceptions Cr $= [\text{Ar}]3d^54s^1$ and Cu $= [\text{Ar}]3d^{10}4s^1$.
""", [r"\text{orbitals in subshell} = 2l + 1", r"\text{electrons in shell} = 2n^2", r"\text{radial nodes} = n - l - 1", r"L = \sqrt{l(l+1)}\,\frac{h}{2\pi}"])

c("con-che-03", CH, "che-03", "VSEPR theory and hybridisation", r"""
**VSEPR theory** predicts molecular shape from repulsion between electron pairs around the central atom. Count steric number $=$ bonded atoms $+$ lone pairs (a double or triple bond counts as one domain). Domains spread out to minimise repulsion, giving the electron geometry: 2 linear, 3 trigonal planar, 4 tetrahedral, 5 trigonal bipyramidal, 6 octahedral. The molecular shape describes only the atoms. Repulsion strength follows lone pair-lone pair > lone pair-bond pair > bond pair-bond pair, so lone pairs squeeze bond angles: $\text{CH}_4$ $109.5^\circ$, $\text{NH}_3$ $107^\circ$, $\text{H}_2\text{O}$ $104.5^\circ$.

Hybridisation matches steric number: 2 is $sp$, 3 is $sp^2$, 4 is $sp^3$, 5 is $sp^3d$, 6 is $sp^3d^2$. A quick count for the central atom: $H = \tfrac12(V + M - C + A)$, where $V$ is valence electrons, $M$ monovalent atoms, $C$ cation charge, $A$ anion charge.

Shapes with lone pairs worth memorising: $\text{SF}_4$ see-saw (lone pair equatorial), $\text{ClF}_3$ T-shaped, $\text{XeF}_2$ and $\text{I}_3^-$ linear, $\text{BrF}_5$ square pyramidal, $\text{XeF}_4$ square planar. In trigonal bipyramidal geometry, lone pairs and less electronegative atoms prefer equatorial positions.
""", [r"\text{steric number} = \text{bonded atoms} + \text{lone pairs}", r"H = \tfrac12(V + M - C + A)"])

c("con-che-04", CH, "che-03", "Molecular orbital theory of diatomic molecules", r"""
In molecular orbital (MO) theory, atomic orbitals combine to form molecular orbitals that belong to the whole molecule. Combining two atomic orbitals gives one **bonding** MO, lower in energy with electron density between the nuclei, and one **antibonding** MO (marked $*$), higher in energy with a node between the nuclei.

**Bond order** $= \tfrac12(N_b - N_a)$. Higher bond order means a shorter, stronger bond; bond order zero means the molecule does not exist, as with $\text{He}_2$. Unpaired electrons make a species paramagnetic.

Energy order changes with atomic number. For $\text{B}_2$, $\text{C}_2$ and $\text{N}_2$ (14 or fewer electrons), $s$-$p$ mixing pushes $\sigma2p_z$ above the $\pi2p$ pair: $\sigma1s, \sigma^*1s, \sigma2s, \sigma^*2s, \pi2p_x = \pi2p_y, \sigma2p_z, \ldots$ For $\text{O}_2$ and $\text{F}_2$, $\sigma2p_z$ lies below $\pi2p$.

Key results: $\text{N}_2$ has bond order 3 and is diamagnetic. $\text{O}_2$ has bond order 2 and two unpaired electrons in $\pi^*$ orbitals, so it is **paramagnetic**, which Lewis structures fail to explain. Removing antibonding electrons raises bond order: $\text{O}_2^+$ (2.5) > $\text{O}_2$ (2) > $\text{O}_2^-$ (1.5) > $\text{O}_2^{2-}$ (1). $\text{B}_2$ is paramagnetic; $\text{C}_2$ is diamagnetic.
""", [r"\text{Bond order} = \tfrac12(N_b - N_a)"])

c("con-che-05", CH, "che-04", "Enthalpy, entropy and Gibbs energy", r"""
Enthalpy $H = U + PV$; at constant pressure, the heat exchanged equals $\Delta H$. For reactions involving gases, $\Delta H = \Delta U + \Delta n_gRT$. Exothermic reactions have $\Delta H < 0$. **Hess's law**: because enthalpy is a state function, the enthalpy change of a reaction is the same whether it happens in one step or many, so thermochemical equations can be added and subtracted like algebra. Useful forms: $\Delta_rH = \sum\Delta_fH(\text{products}) - \sum\Delta_fH(\text{reactants})$, and for gases, $\Delta_rH = \sum BE(\text{bonds broken}) - \sum BE(\text{bonds formed})$.

Entropy $S$ measures dispersal of energy and matter. It rises on melting, vaporising, dissolving, and when a reaction produces more gas moles. For a reversible process, $\Delta S = q_{rev}/T$.

Spontaneity at constant $T$ and $P$ is decided by **Gibbs energy**: $\Delta G = \Delta H - T\Delta S$, with spontaneous processes having $\Delta G < 0$. Four cases: $\Delta H < 0, \Delta S > 0$ is always spontaneous; $\Delta H > 0, \Delta S < 0$ never; when both are positive, spontaneous above $T = \Delta H/\Delta S$; when both are negative, below it. Standard Gibbs energy links to equilibrium: $\Delta G^\circ = -RT\ln K$, and to cells: $\Delta G^\circ = -nFE^\circ$.
""", [r"\Delta H = \Delta U + \Delta n_gRT", r"\Delta_rH = \sum\Delta_fH_{prod} - \sum\Delta_fH_{react}", r"\Delta G = \Delta H - T\Delta S", r"\Delta G^\circ = -RT\ln K = -nFE^\circ"])

c("con-che-06", CH, "che-05", "Colligative properties", r"""
Colligative properties depend on the **number** of solute particles, not their identity. There are four, all for dilute solutions of non-volatile solutes.

1. **Relative lowering of vapour pressure** equals the solute's mole fraction (Raoult's law): $\frac{p^\circ - p}{p^\circ} = x_{solute}$.
2. **Boiling-point elevation**: $\Delta T_b = K_bm$.
3. **Freezing-point depression**: $\Delta T_f = K_fm$. For water, $K_f = 1.86$ and $K_b = 0.52$ K kg mol$^{-1}$.
4. **Osmotic pressure**: $\pi = CRT$, the pressure needed to stop solvent flowing through a semipermeable membrane into the solution. Because it gives large, measurable values even for tiny concentrations, it is the best method for molar masses of polymers and proteins.

Electrolytes split into ions, and some solutes associate (e.g. acetic acid dimerises in benzene). The **van't Hoff factor** $i$ corrects for this: each formula is multiplied by $i$. For dissociation into $n$ ions with degree $\alpha$, $i = 1 + (n - 1)\alpha$; for association into groups of $n$, $i = 1 - \alpha + \alpha/n$. So $0.1$ m NaCl lowers the freezing point about twice as much as $0.1$ m glucose. Measured molar mass is "abnormal" when $i \neq 1$: $M_{observed} = M_{true}/i$. Isotonic solutions have equal osmotic pressure.
""", [r"\frac{p^\circ - p}{p^\circ} = x_{solute}", r"\Delta T_b = iK_bm,\ \Delta T_f = iK_fm", r"\pi = iCRT", r"i = 1 + (n-1)\alpha"])

c("con-che-07", CH, "che-06", "Ionic equilibrium: pH, buffers and solubility product", r"""
Water self-ionises: $K_w = [\text{H}^+][\text{OH}^-] = 10^{-14}$ at 298 K, so $\text{pH} + \text{pOH} = 14$. For strong acids and bases, ions come directly from concentration. For a weak acid of concentration $C$ and dissociation constant $K_a$ (with small degree of dissociation), $\alpha = \sqrt{K_a/C}$ and $[\text{H}^+] = \sqrt{K_aC}$, so $\text{pH} = \tfrac12(\text{p}K_a - \log C)$. Diluting a weak acid increases $\alpha$ (Ostwald's dilution law). For a conjugate pair, $K_aK_b = K_w$.

A **buffer**, a weak acid with its salt or a weak base with its salt, resists pH change. The Henderson-Hasselbalch equation gives $\text{pH} = \text{p}K_a + \log\frac{[\text{salt}]}{[\text{acid}]}$; buffer capacity is best when $\text{pH} \approx \text{p}K_a$. Blood is buffered near pH 7.4 by $\text{H}_2\text{CO}_3/\text{HCO}_3^-$.

Salt hydrolysis: salts of a strong acid and a weak base are acidic, and of a weak acid and a strong base are basic.

For a sparingly soluble salt $\text{A}_x\text{B}_y$ with solubility $s$, $K_{sp} = x^xy^ys^{x+y}$. Precipitation occurs when the ionic product exceeds $K_{sp}$. A **common ion** lowers solubility, which is used in qualitative salt analysis.
""", [r"K_w = [\text{H}^+][\text{OH}^-] = 10^{-14}", r"[\text{H}^+] = \sqrt{K_aC}", r"\text{pH} = \text{p}K_a + \log\frac{[\text{salt}]}{[\text{acid}]}", r"K_{sp} = x^xy^ys^{x+y}"])

c("con-che-08", CH, "che-07", "Electrochemical cells and the Nernst equation", r"""
A **galvanic cell** converts chemical energy into electrical energy through a spontaneous redox reaction. Oxidation happens at the anode (negative terminal) and reduction at the cathode (positive terminal); a salt bridge completes the circuit and keeps solutions neutral. Standard reduction potentials $E^\circ$ are measured against the standard hydrogen electrode ($E^\circ = 0$). Cell emf is $E^\circ_{cell} = E^\circ_{cathode} - E^\circ_{anode}$; a positive value means the reaction is spontaneous, because $\Delta G^\circ = -nFE^\circ_{cell}$.

At non-standard concentrations, the **Nernst equation** applies: $E = E^\circ - \frac{0.0591}{n}\log Q$ at 298 K, where $Q$ is the reaction quotient (pure solids omitted). At equilibrium $E = 0$, so $\log K = \frac{nE^\circ}{0.0591}$.

In **electrolytic cells**, external energy drives non-spontaneous reactions. Faraday's first law: mass deposited $w = \frac{MIt}{nF}$, with $F = 96500$ C mol$^{-1}$. Second law: for the same charge, masses deposited are proportional to equivalent weights.

Conductance: molar conductivity $\Lambda_m = \frac{\kappa\times1000}{M}$ rises on dilution. For strong electrolytes, $\Lambda_m = \Lambda_m^\circ - A\sqrt c$. **Kohlrausch's law** gives $\Lambda_m^\circ$ for weak electrolytes as the sum of ionic contributions, and then $\alpha = \Lambda_m/\Lambda_m^\circ$.
""", [r"E^\circ_{cell} = E^\circ_{cathode} - E^\circ_{anode}", r"E = E^\circ - \frac{0.0591}{n}\log Q", r"\Delta G^\circ = -nFE^\circ", r"w = \frac{MIt}{nF}", r"\Lambda_m = \frac{1000\,\kappa}{M}"])

c("con-che-09", CH, "che-08", "Chemical kinetics: rate laws and Arrhenius equation", r"""
The rate law $r = k[A]^x[B]^y$ is found by experiment; the **order** $x + y$ need not match the stoichiometric coefficients and can be zero or fractional. **Molecularity** is the number of species colliding in an elementary step and is always a small whole number. Units of $k$ reveal the order: mol L$^{-1}$ s$^{-1}$ for zero order, s$^{-1}$ for first order, L mol$^{-1}$ s$^{-1}$ for second order.

Integrated rate laws. **Zero order**: $[A] = [A]_0 - kt$, half-life $t_{1/2} = \frac{[A]_0}{2k}$, which depends on initial concentration. **First order**: $k = \frac{2.303}{t}\log\frac{[A]_0}{[A]}$, and $t_{1/2} = \frac{0.693}{k}$ is constant, independent of concentration. Radioactive decay and many decompositions are first order. Time for $75\%$ completion is two half-lives; for $99.9\%$, about ten. Pseudo-first-order reactions, like acid hydrolysis of an ester in excess water, behave as first order because one reactant's concentration stays effectively constant.

Temperature dependence follows the **Arrhenius equation** $k = Ae^{-E_a/RT}$. Comparing two temperatures, $\log\frac{k_2}{k_1} = \frac{E_a}{2.303R}\left(\frac{1}{T_1} - \frac{1}{T_2}\right)$. A plot of $\ln k$ against $1/T$ is a line with slope $-E_a/R$. A catalyst lowers $E_a$ but does not change $\Delta G$ or the equilibrium constant.
""", [r"t_{1/2}^{(0)} = \frac{[A]_0}{2k}", r"k = \frac{2.303}{t}\log\frac{[A]_0}{[A]}", r"t_{1/2}^{(1)} = \frac{0.693}{k}", r"k = Ae^{-E_a/RT}", r"\log\frac{k_2}{k_1} = \frac{E_a}{2.303R}\left(\frac1{T_1} - \frac1{T_2}\right)"])

c("con-che-10", CH, "che-12", "Coordination compounds: VBT and crystal field theory", r"""
A coordination compound has a central metal atom or ion bonded to **ligands** that donate electron pairs. Coordination number is the number of donor atoms attached. Ligands may be monodentate ($\text{NH}_3$, $\text{Cl}^-$), bidentate (en, oxalate) or polydentate (EDTA, hexadentate); multidentate ligands form stable rings (chelates). Ambidentate ligands such as $\text{NO}_2^-$ and $\text{SCN}^-$ can bind through either of two atoms, causing linkage isomerism.

**Valence bond theory** describes bonding through hybrid orbitals: CN 4 is $sp^3$ (tetrahedral) or $dsp^2$ (square planar), and CN 6 is $d^2sp^3$ (inner orbital, low spin) or $sp^3d^2$ (outer orbital, high spin). Magnetic moment $\mu = \sqrt{n(n+2)}$ BM shows the number of unpaired electrons $n$.

**Crystal field theory** treats ligands as point charges that split the $d$ orbitals. In an octahedral field, $t_{2g}$ (lower) and $e_g$ (higher) differ by $\Delta_o$; in a tetrahedral field $\Delta_t \approx \frac49\Delta_o$. If $\Delta_o$ exceeds the pairing energy $P$, electrons pair up (low spin). The **spectrochemical series** ranks ligand strength: $\text{I}^- < \text{Br}^- < \text{Cl}^- < \text{F}^- < \text{OH}^- < \text{H}_2\text{O} < \text{NH}_3 < \text{en} < \text{CN}^- < \text{CO}$. Colour arises from $d$-$d$ transitions; the complex shows the complementary colour of the light absorbed.
""", [r"\mu = \sqrt{n(n+2)}\ \text{BM}", r"\Delta_t \approx \tfrac49\Delta_o", r"\text{CFSE (oct)} = (-0.4\,n_{t_{2g}} + 0.6\,n_{e_g})\Delta_o"])

c("con-che-11", CH, "che-14", "Electronic effects in organic chemistry", r"""
Four electronic effects explain most organic reactivity, acidity and basicity.

**Inductive effect** ($I$): a permanent shift of $\sigma$-electrons along a chain toward the more electronegative atom. Groups like $-\text{NO}_2$, $-\text{CN}$ and halogens are $-I$ (electron-withdrawing); alkyl groups are $+I$. It fades rapidly with distance.

**Resonance (mesomeric) effect** ($R$ or $M$): delocalisation of $\pi$-electrons or lone pairs through a conjugated system. $-\text{OH}$, $-\text{NH}_2$ and $-\text{OR}$ are $+R$ (donate into the ring); $-\text{NO}_2$, $-\text{CHO}$ and $-\text{COOH}$ are $-R$. Resonance usually outweighs induction, except for halogens on benzene, where $-I$ wins for reactivity but $+R$ still directs ortho/para.

**Hyperconjugation**: delocalisation of $\alpha$ C-H $\sigma$-electrons into an adjacent empty $p$ orbital or $\pi$ system. More $\alpha$-hydrogens give more stabilisation, which explains carbocation stability $3^\circ > 2^\circ > 1^\circ > \text{CH}_3^+$ and the stability of more substituted alkenes.

**Electromeric effect**: a temporary, complete shift of a $\pi$ pair when a reagent attacks.

Applications: electron-withdrawing groups stabilise anions, increasing acidity (4-nitrophenol is more acidic than phenol, and $\text{CCl}_3\text{COOH}$ is stronger than $\text{CH}_3\text{COOH}$). Electron-donating groups stabilise carbocations and increase the basicity of amines.
""", [])

# ---------------- MATHEMATICS ----------------
c("con-mat-01", M, "mat-02", "Quadratic equations: roots and their nature", r"""
For $ax^2 + bx + c = 0$ with $a \neq 0$, the roots are $x = \frac{-b \pm \sqrt{D}}{2a}$, where the **discriminant** $D = b^2 - 4ac$. With real coefficients: $D > 0$ gives two distinct real roots, $D = 0$ gives equal real roots, and $D < 0$ gives a pair of complex conjugate roots. With rational coefficients, roots are rational exactly when $D$ is a perfect square.

**Vieta's relations**: $\alpha + \beta = -\frac ba$ and $\alpha\beta = \frac ca$. Many questions avoid solving: $\alpha^2 + \beta^2 = (\alpha + \beta)^2 - 2\alpha\beta$, $(\alpha - \beta)^2 = (\alpha + \beta)^2 - 4\alpha\beta$, and $\alpha^3 + \beta^3 = (\alpha + \beta)^3 - 3\alpha\beta(\alpha + \beta)$. A quadratic with roots $\alpha, \beta$ is $x^2 - (\alpha + \beta)x + \alpha\beta = 0$.

The graph $y = ax^2 + bx + c$ is a parabola opening up if $a > 0$, with vertex at $x = -\frac{b}{2a}$ and extreme value $-\frac{D}{4a}$. Hence $ax^2 + bx + c > 0$ for all real $x$ iff $a > 0$ and $D < 0$.

**Location of roots**: for both roots greater than $k$, require $D \geq 0$, $af(k) > 0$ and $-\frac{b}{2a} > k$. For $k$ to lie between the roots, $af(k) < 0$ is enough. Two quadratics share a common root when $(c_1a_2 - c_2a_1)^2 = (b_1c_2 - b_2c_1)(a_1b_2 - a_2b_1)$.
""", [r"x = \frac{-b \pm\sqrt{b^2 - 4ac}}{2a}", r"\alpha + \beta = -\frac ba,\ \alpha\beta = \frac ca", r"y_{ext} = -\frac{D}{4a}\ \text{at}\ x = -\frac{b}{2a}"])

c("con-mat-02", M, "mat-02", "Complex numbers: modulus, argument and polar form", r"""
A complex number $z = x + iy$, with $i^2 = -1$, is a point $(x, y)$ in the Argand plane. Its **modulus** $|z| = \sqrt{x^2 + y^2}$ is the distance from the origin; its **argument** $\theta$ is the angle with the positive real axis, with principal value in $(-\pi, \pi]$. Find the quadrant first, then the angle. The conjugate $\bar z = x - iy$ is the reflection in the real axis, and $z\bar z = |z|^2$.

Polar form: $z = r(\cos\theta + i\sin\theta) = re^{i\theta}$. This makes multiplication easy: moduli multiply and arguments add. So $|z_1z_2| = |z_1||z_2|$ and $\arg(z_1z_2) = \arg z_1 + \arg z_2$ (up to $2\pi$). **De Moivre's theorem**: $(\cos\theta + i\sin\theta)^n = \cos n\theta + i\sin n\theta$.

Powers of $i$ repeat with period 4: $i, -1, -i, 1$. The **cube roots of unity** are $1, \omega, \omega^2$, with $\omega = e^{2\pi i/3}$, $1 + \omega + \omega^2 = 0$ and $\omega^3 = 1$.

Geometry: $|z - z_0| = r$ is a circle; $|z - z_1| = |z - z_2|$ is the perpendicular bisector of the segment joining $z_1$ and $z_2$. The triangle inequality $|z_1 + z_2| \le |z_1| + |z_2|$ gives quick bounds on expressions.
""", [r"|z| = \sqrt{x^2 + y^2}", r"z = re^{i\theta}", r"(\cos\theta + i\sin\theta)^n = \cos n\theta + i\sin n\theta", r"1 + \omega + \omega^2 = 0"])

c("con-mat-03", M, "mat-03", "Determinants, adjoint and systems of linear equations", r"""
For a square matrix $A$, the determinant $|A|$ is a number found by cofactor expansion along any row or column. Useful properties: swapping two rows changes the sign; two equal or proportional rows give $|A| = 0$; adding a multiple of one row to another leaves $|A|$ unchanged; $|AB| = |A||B|$; $|A^T| = |A|$; and for an $n\times n$ matrix, $|kA| = k^n|A|$.

The **adjoint** is the transpose of the cofactor matrix, and $A(\text{adj}A) = |A|I$. If $|A| \neq 0$, $A^{-1} = \frac{\text{adj}A}{|A|}$. For an $n\times n$ matrix, $|\text{adj}A| = |A|^{n-1}$ and $\text{adj}(\text{adj}A) = |A|^{n-2}A$.

Systems $AX = B$: if $|A| \neq 0$, there is a unique solution $X = A^{-1}B$, which by Cramer's rule is $x_i = \Delta_i/\Delta$. If $\Delta = 0$, check $(\text{adj}A)B$: when it is non-zero, the system is inconsistent (no solution); when it is zero, there are infinitely many solutions or none, and the equations must be checked further. A homogeneous system $AX = 0$ always has the trivial solution, and has non-trivial solutions iff $|A| = 0$.

Area of a triangle with vertices $(x_i, y_i)$ is $\tfrac12$ the absolute value of the determinant with rows $(x_i, y_i, 1)$; zero area means the points are collinear.
""", [r"A^{-1} = \frac{\text{adj}A}{|A|}", r"|\text{adj}A| = |A|^{n-1}", r"|kA| = k^n|A|", r"x_i = \frac{\Delta_i}{\Delta}"])

c("con-mat-04", M, "mat-04", "Permutations and combinations", r"""
The **fundamental principle of counting**: if one task can be done in $m$ ways and an independent second task in $n$ ways, both together can be done in $mn$ ways ("and" multiplies); doing one or the other gives $m + n$ ways ("or" adds).

A **permutation** is an arrangement where order matters: $^nP_r = \frac{n!}{(n-r)!}$. A **combination** is a selection where order does not: $^nC_r = \binom nr = \frac{n!}{r!(n-r)!}$. Identities: $\binom nr = \binom n{n-r}$ and $\binom nr + \binom n{r-1} = \binom{n+1}r$.

Standard situations:
- Arrangements of $n$ objects with $p$ alike of one kind and $q$ of another: $\frac{n!}{p!\,q!}$.
- Circular arrangements of $n$ distinct objects: $(n-1)!$; if clockwise and anticlockwise are the same (necklaces), $\frac{(n-1)!}{2}$.
- Objects that must stay together: treat them as one unit, then multiply by their internal arrangements.
- Objects that must not be together: arrange the others first and place them in the gaps.
- "At least one" is usually easiest as total minus "none".
- Distributing $n$ identical objects among $r$ people: $\binom{n+r-1}{r-1}$ ways, or $\binom{n-1}{r-1}$ if each must get at least one.

Always decide first whether order matters and whether repetition is allowed.
""", [r"^nP_r = \frac{n!}{(n-r)!}", r"^nC_r = \frac{n!}{r!(n-r)!}", r"\binom nr + \binom n{r-1} = \binom{n+1}r", r"\binom{n+r-1}{r-1}"])

c("con-mat-05", M, "mat-05", "Binomial theorem", r"""
For a positive integer $n$: $(x + a)^n = \sum_{r=0}^{n}\binom nr x^{n-r}a^r$. There are $n + 1$ terms, and the **general term** is $T_{r+1} = \binom nr x^{n-r}a^r$. Most exam questions reduce to writing $T_{r+1}$, collecting the powers of $x$, and solving for $r$. For example, the term independent of $x$ is the one whose total power of $x$ is zero.

**Middle term**: if $n$ is even, there is one middle term, $T_{n/2 + 1}$; if $n$ is odd, there are two, $T_{(n+1)/2}$ and $T_{(n+3)/2}$. The middle binomial coefficient is the largest.

**Sums of coefficients**: put $x = 1$. So $\sum\binom nr = 2^n$, and the sum of coefficients of $(1 + 2x)^5$ is $3^5$. Putting $x = -1$ gives $\binom n0 - \binom n1 + \binom n2 - \cdots = 0$, so the sums of even and odd binomial coefficients are each $2^{n-1}$. Differentiating $(1 + x)^n$ and then setting $x = 1$ gives $\sum r\binom nr = n2^{n-1}$.

Applications include approximations such as $(1.01)^{10} \approx 1 + 10(0.01) + 45(0.0001) = 1.1045$ and remainder problems: write $7^{n}$ as $(8 - 1)^n$ and expand, so every term except the last is divisible by $8$.
""", [r"(x + a)^n = \sum_{r=0}^{n}\binom nr x^{n-r}a^r", r"T_{r+1} = \binom nr x^{n-r}a^r", r"\sum_{r=0}^n\binom nr = 2^n", r"\sum r\binom nr = n2^{n-1}"])

c("con-mat-06", M, "mat-07", "Limits, continuity and differentiability", r"""
$\lim_{x\to a}f(x) = L$ means $f(x)$ gets arbitrarily close to $L$ as $x$ approaches $a$, whatever $f(a)$ is. The limit exists only if the left-hand and right-hand limits are equal. Standard limits to recognise: $\lim_{x\to0}\frac{\sin x}{x} = 1$, $\lim_{x\to0}\frac{1 - \cos x}{x^2} = \frac12$, $\lim_{x\to0}\frac{e^x - 1}{x} = 1$, $\lim_{x\to0}\frac{\ln(1 + x)}{x} = 1$, $\lim_{x\to a}\frac{x^n - a^n}{x - a} = na^{n-1}$, and $\lim_{x\to0}(1 + x)^{1/x} = e$. For $1^\infty$ forms, $\lim f^g = e^{\lim g(f - 1)}$. For $\frac00$ or $\frac\infty\infty$ forms, factorise, rationalise, use series expansions, or apply L'Hospital's rule.

A function is **continuous** at $a$ if $\lim_{x\to a}f(x) = f(a)$, meaning the limit exists, the function is defined there, and they match. Polynomials, $e^x$, $\sin x$ and $\cos x$ are continuous everywhere.

A function is **differentiable** at $a$ if the left and right derivatives are equal: $f'(a) = \lim_{h\to0}\frac{f(a + h) - f(a)}{h}$. Differentiability implies continuity, but not the reverse: $|x|$ is continuous at $0$ but has a corner there. Sharp corners, vertical tangents and jumps all destroy differentiability. In piecewise problems, impose continuity first, then equal one-sided derivatives.
""", [r"\lim_{x\to0}\frac{\sin x}{x} = 1", r"\lim_{x\to0}\frac{e^x-1}{x} = 1", r"\lim f^g = e^{\lim g(f-1)}\ (1^\infty)", r"f'(a) = \lim_{h\to0}\frac{f(a+h)-f(a)}{h}"])

c("con-mat-07", M, "mat-07", "Applications of derivatives: monotonicity and extrema", r"""
The derivative is the instantaneous rate of change and the slope of the tangent. The tangent at $(x_1, y_1)$ is $y - y_1 = f'(x_1)(x - x_1)$; the normal has slope $-1/f'(x_1)$. Related-rates problems use the chain rule, e.g. $\frac{dA}{dt} = \frac{dA}{dr}\cdot\frac{dr}{dt}$.

**Monotonicity**: $f$ is increasing on an interval where $f'(x) > 0$ and decreasing where $f'(x) < 0$. Isolated points with $f' = 0$ do not break monotonicity, so $x^3$ is increasing everywhere.

**Extrema**: critical points are where $f'(x) = 0$ or $f'$ does not exist. The **first derivative test**: if $f'$ changes from $+$ to $-$, the point is a local maximum; from $-$ to $+$, a local minimum; no sign change, neither. The **second derivative test**: at $f'(c) = 0$, $f''(c) < 0$ means local maximum and $f''(c) > 0$ means local minimum; if $f''(c) = 0$, the test fails and you go back to the first test.

For the **absolute** maximum or minimum on a closed interval $[a, b]$, compare $f$ at every critical point inside and at both endpoints. In word problems, write the quantity in one variable using the given constraint, then differentiate. Classic results: of all rectangles with fixed perimeter, the square has the greatest area; an open box from a square sheet is largest when the cut is one-sixth of the side.
""", [r"y - y_1 = f'(x_1)(x - x_1)", r"f'(x) > 0 \Rightarrow f\ \text{increasing}", r"f'(c) = 0,\ f''(c) < 0 \Rightarrow \text{local max}"])

c("con-mat-08", M, "mat-08", "Definite integrals and their properties", r"""
The **fundamental theorem of calculus** states that if $F' = f$ then $\int_a^b f(x)\,dx = F(b) - F(a)$, and $\frac{d}{dx}\int_a^{g(x)}f(t)\,dt = f(g(x))\,g'(x)$ (Leibniz rule). Geometrically, a definite integral is the signed area between the curve and the $x$-axis.

Properties that save time:
- $\int_a^b f(x)\,dx = \int_a^b f(a + b - x)\,dx$. This "king property" handles integrals like $\int_0^{\pi/2}\frac{\sin x}{\sin x + \cos x}\,dx$: adding the original and the transformed integral gives $2I = \pi/2$, so $I = \pi/4$.
- $\int_{-a}^{a}f(x)\,dx = 2\int_0^af(x)\,dx$ if $f$ is even, and $0$ if $f$ is odd.
- $\int_0^{2a}f(x)\,dx = 2\int_0^af(x)\,dx$ if $f(2a - x) = f(x)$, and $0$ if $f(2a - x) = -f(x)$.
- For a periodic $f$ with period $T$, $\int_0^{nT}f = n\int_0^Tf$.
- $\int_a^b = \int_a^c + \int_c^b$, used to split integrals of $|x|$, $[x]$ and piecewise functions at the points where they change form.

Indefinite techniques feed in: substitution, integration by parts with $\int uv\,dx = u\int v\,dx - \int\left(u'\int v\,dx\right)dx$ (choose $u$ by ILATE order), and partial fractions. Area between curves is $\int_a^b(y_{upper} - y_{lower})\,dx$.
""", [r"\int_a^b f(x)\,dx = F(b) - F(a)", r"\int_a^b f(x)\,dx = \int_a^b f(a+b-x)\,dx", r"\int_{-a}^a f = 2\int_0^a f\ (\text{even}),\ 0\ (\text{odd})", r"\int uv\,dx = u\int v\,dx - \int\left(u'\int v\,dx\right)dx"])

c("con-mat-09", M, "mat-10", "Conic sections: parabola, ellipse, hyperbola", r"""
A conic is the locus of a point whose distance from a fixed point (focus) is $e$ times its distance from a fixed line (directrix). $e = 1$ gives a parabola, $e < 1$ an ellipse, and $e > 1$ a hyperbola.

**Parabola** $y^2 = 4ax$: focus $(a, 0)$, directrix $x = -a$, latus rectum $4a$, parametric point $(at^2, 2at)$. A focal chord with ends $t_1, t_2$ satisfies $t_1t_2 = -1$. The tangent with slope $m$ is $y = mx + \frac am$.

**Ellipse** $\frac{x^2}{a^2} + \frac{y^2}{b^2} = 1$ with $a > b$: $b^2 = a^2(1 - e^2)$, foci $(\pm ae, 0)$, directrices $x = \pm\frac ae$, latus rectum $\frac{2b^2}{a}$. The sum of focal distances of any point is constant, $2a$. The tangent with slope $m$ is $y = mx \pm\sqrt{a^2m^2 + b^2}$.

**Hyperbola** $\frac{x^2}{a^2} - \frac{y^2}{b^2} = 1$: $b^2 = a^2(e^2 - 1)$, foci $(\pm ae, 0)$, asymptotes $y = \pm\frac bax$. The difference of focal distances is constant, $2a$. A rectangular hyperbola ($a = b$) has $e = \sqrt2$; $xy = c^2$ is one rotated by $45^\circ$.

The condition for $y = mx + c$ to touch a conic comes from setting the discriminant of the combined quadratic to zero.
""", [r"y^2 = 4ax:\ \text{focus}(a,0),\ LR = 4a", r"b^2 = a^2(1 - e^2)\ (\text{ellipse})", r"b^2 = a^2(e^2 - 1)\ (\text{hyperbola})", r"y = mx \pm\sqrt{a^2m^2 + b^2}"])

c("con-mat-10", M, "mat-13", "Conditional probability and Bayes' theorem", r"""
For equally likely outcomes, $P(A) = \frac{\text{favourable}}{\text{total}}$. The **addition rule** is $P(A\cup B) = P(A) + P(B) - P(A\cap B)$. **Conditional probability**, the probability of $A$ once $B$ is known to have happened, is $P(A|B) = \frac{P(A\cap B)}{P(B)}$. Rearranging gives the multiplication rule $P(A\cap B) = P(B)P(A|B)$. Events are **independent** if $P(A\cap B) = P(A)P(B)$, so knowing one tells nothing about the other. Do not confuse this with mutually exclusive events, which cannot happen together.

**Total probability**: if $E_1, \ldots, E_n$ partition the sample space (exactly one occurs), then $P(A) = \sum P(E_i)P(A|E_i)$.

**Bayes' theorem** reverses the conditioning, from effect back to cause: $P(E_i|A) = \frac{P(E_i)P(A|E_i)}{\sum_j P(E_j)P(A|E_j)}$. A good habit is to draw a tree diagram: the first level for causes (which bag, which machine, whether a person has the disease) and the second for the observed result. Multiply along branches, then divide the branch of interest by the total of all branches leading to the observation.

Random variables: mean $\mu = \sum x_ip_i$ and variance $\sigma^2 = \sum x_i^2p_i - \mu^2$. For a binomial distribution, $P(X = r) = \binom nr p^rq^{n-r}$, mean $np$ and variance $npq$.
""", [r"P(A|B) = \frac{P(A\cap B)}{P(B)}", r"P(A) = \sum P(E_i)P(A|E_i)", r"P(E_i|A) = \frac{P(E_i)P(A|E_i)}{\sum_j P(E_j)P(A|E_j)}", r"P(X=r) = \binom nr p^rq^{n-r},\ \mu = np,\ \sigma^2 = npq"])

# ---------------- BIOLOGY ----------------
c("con-bio-01", B, "bio-03", "Cell cycle, mitosis and meiosis", r"""
The cell cycle has **interphase** ($G_1$, S, $G_2$) and the **M phase**. In $G_1$ the cell grows; in S phase DNA replicates, so DNA content goes from $2C$ to $4C$ while chromosome number stays $2n$; in $G_2$ the cell prepares for division. Cells that stop dividing enter a quiescent $G_0$ state.

**Mitosis** (equational division) keeps the chromosome number. Prophase: chromatin condenses. Metaphase: chromosomes line up at the equator, the best stage to count and study them. Anaphase: centromeres split and sister chromatids move to opposite poles. Telophase: nuclear envelopes re-form. Cytokinesis follows: by furrowing in animal cells and by a cell plate in plant cells. Mitosis supports growth, repair and asexual reproduction.

**Meiosis** (reductional division) occurs in germ cells and gives four haploid cells. Meiosis I separates homologous chromosomes. Its long prophase I has five stages: leptotene, zygotene (synapsis forms bivalents), pachytene (crossing over), diplotene (chiasmata visible) and diakinesis (terminalisation of chiasmata). Meiosis II resembles mitosis and separates sister chromatids. Crossing over and independent assortment of bivalents create genetic variation, while halving the chromosome number keeps it constant across generations after fertilisation.
""", [])

c("con-bio-02", B, "bio-03", "Enzymes: action, kinetics and inhibition", r"""
Enzymes are biological catalysts, almost all proteins (ribozymes are catalytic RNA). They speed up reactions by lowering activation energy without being used up or changing the equilibrium. The substrate binds the **active site** to form an enzyme-substrate complex, which becomes product. The induced-fit model describes the active site changing shape slightly to grip the substrate.

Rate depends on temperature and pH, each with an optimum; extremes denature the enzyme. Rate rises with substrate concentration until all enzyme molecules are busy and it reaches $V_{max}$. The **Michaelis constant** $K_m$ is the substrate concentration at which the rate is $V_{max}/2$; a low $K_m$ means high affinity.

**Competitive inhibitors** resemble the substrate and compete for the active site. Malonate inhibits succinate dehydrogenase this way, and it can be overcome by adding more substrate. **Non-competitive inhibitors** bind elsewhere and lower $V_{max}$.

Classes (IUBMB): oxidoreductases, transferases, hydrolases, lyases, isomerases and ligases. Many enzymes need **cofactors**: prosthetic groups bound tightly (haem in peroxidase), coenzymes bound loosely and often derived from vitamins (NAD, NADP), or metal ions (zinc in carboxypeptidase). The protein part alone is the inactive apoenzyme.
""", [r"v = \frac{V_{max}[S]}{K_m + [S]}"])

c("con-bio-03", B, "bio-04", "Photosynthesis: light reactions, Calvin cycle and C4 pathway", r"""
Photosynthesis takes place in chloroplasts. The **light reactions** occur in thylakoid membranes: chlorophyll in photosystems II (P680) and I (P700) absorbs light, water is split at PSII, releasing $\text{O}_2$, and electrons flow through the Z-scheme to reduce $\text{NADP}^+$ to NADPH. Protons pumped into the lumen drive ATP synthase; this is the **chemiosmotic** mechanism. Non-cyclic photophosphorylation makes ATP and NADPH. Cyclic photophosphorylation uses PSI alone, in stroma lamellae, and makes only ATP.

The **Calvin cycle** runs in the stroma. RuBisCO fixes $\text{CO}_2$ onto ribulose bisphosphate (RuBP), giving two molecules of 3-PGA, the first stable product in C$_3$ plants. Reduction uses ATP and NADPH, and RuBP is regenerated. Each $\text{CO}_2$ needs 3 ATP and 2 NADPH, so one glucose needs 18 ATP and 12 NADPH.

RuBisCO can also bind $\text{O}_2$, causing wasteful **photorespiration**, especially in hot, dry conditions. **C$_4$ plants** such as maize and sugarcane avoid this. In mesophyll cells, PEP carboxylase fixes $\text{CO}_2$ into oxaloacetate (a 4-carbon acid), which travels to bundle-sheath cells (Kranz anatomy) and releases $\text{CO}_2$ there at high concentration for RuBisCO. C$_4$ plants have higher productivity and tolerate high temperatures.
""", [r"6\text{CO}_2 + 12\text{H}_2\text{O} \xrightarrow{\text{light}} \text{C}_6\text{H}_{12}\text{O}_6 + 6\text{O}_2 + 6\text{H}_2\text{O}"])

c("con-bio-04", B, "bio-04", "Cellular respiration", r"""
Respiration breaks down food to release energy stored as ATP. **Glycolysis** (the EMP pathway) occurs in the cytoplasm of all cells: one glucose becomes two pyruvate, with a net gain of 2 ATP and 2 NADH. What happens next depends on oxygen.

Without oxygen, **fermentation** regenerates $\text{NAD}^+$: yeast makes ethanol and $\text{CO}_2$, while muscle and lactic acid bacteria make lactic acid. Only the 2 ATP from glycolysis are gained.

With oxygen, pyruvate enters the mitochondrial matrix and is converted to acetyl CoA (releasing $\text{CO}_2$ and NADH). Acetyl CoA joins oxaloacetate to form citrate in the **Krebs (TCA) cycle**, which gives $\text{CO}_2$, NADH, $\text{FADH}_2$ and GTP. The **electron transport system** on the inner membrane passes electrons from NADH and $\text{FADH}_2$ to oxygen, the final acceptor, forming water. The proton gradient produced drives ATP synthase (oxidative phosphorylation). NCERT's textbook calculation gives up to 38 ATP per glucose; actual yields are lower.

**Respiratory quotient** $\text{RQ} = \frac{\text{CO}_2\text{ released}}{\text{O}_2\text{ used}}$ is 1 for carbohydrates, about 0.7 for fats, about 0.9 for proteins, and more than 1 for organic acids. Respiration is **amphibolic**: its intermediates also feed biosynthesis.
""", [r"\text{RQ} = \frac{\text{CO}_2\ \text{evolved}}{\text{O}_2\ \text{consumed}}", r"\text{C}_6\text{H}_{12}\text{O}_6 + 6\text{O}_2 \rightarrow 6\text{CO}_2 + 6\text{H}_2\text{O} + \text{energy}"])

c("con-bio-05", B, "bio-05", "Human heart and cardiac cycle", r"""
The human heart has four chambers: two atria and two ventricles. Valves keep blood moving one way: the tricuspid valve on the right and the bicuspid (mitral) valve on the left between atria and ventricles, and semilunar valves at the bases of the pulmonary artery and aorta. Humans have **double circulation**: the pulmonary circuit carries blood from the right ventricle to the lungs and back to the left atrium, and the systemic circuit carries blood from the left ventricle to the body and back to the right atrium.

The heart is **myogenic**: the beat starts in the **SA node** (the pacemaker) in the right atrium wall, at about 70-75 per minute. The impulse spreads across the atria, is delayed briefly at the AV node, then passes through the bundle of His and Purkinje fibres to the ventricles.

One **cardiac cycle** lasts about 0.8 s: atrial systole, ventricular systole and joint diastole. Closing AV valves cause the first heart sound, "lub"; closing semilunar valves cause the second, "dub". Cardiac output equals stroke volume times heart rate, about $70\ \text{mL} \times 72 \approx 5$ L per minute.

In an **ECG**, the P wave is atrial depolarisation, the QRS complex is ventricular depolarisation, and the T wave is ventricular repolarisation.
""", [r"\text{Cardiac output} = \text{Stroke volume} \times \text{Heart rate}"])

c("con-bio-06", B, "bio-05", "Nephron and urine formation", r"""
Each kidney has about a million **nephrons**. A nephron consists of a glomerulus (a capillary tuft inside Bowman's capsule, together forming the Malpighian body), the proximal convoluted tubule (PCT), the loop of Henle, the distal convoluted tubule (DCT), and a collecting duct shared with other nephrons.

Urine forms in three steps. **Glomerular filtration**: blood pressure forces plasma, minus proteins and cells, into Bowman's capsule. GFR is about 125 mL per minute, or 180 L a day. **Reabsorption**: about 99% of the filtrate is taken back. The PCT reabsorbs most glucose, amino acids, $\text{Na}^+$ and water. The descending limb of Henle's loop is permeable to water; the ascending limb is impermeable to water but pumps out salts. **Secretion**: tubules add $\text{H}^+$, $\text{K}^+$ and ammonia, helping maintain pH and ion balance.

The **counter-current mechanism**, involving Henle's loop and the vasa recta, builds an osmotic gradient in the medulla, rising from about 300 to 1200 mOsm per litre. This lets the collecting duct concentrate urine.

Regulation: **ADH** from the posterior pituitary increases water reabsorption in the DCT and collecting duct. The **renin-angiotensin-aldosterone** system raises blood pressure and $\text{Na}^+$ reabsorption. **ANF** from the heart opposes it, causing vasodilation.
""", [r"\text{GFR} \approx 125\ \text{mL min}^{-1} \approx 180\ \text{L day}^{-1}"])

c("con-bio-07", B, "bio-06", "Double fertilisation in flowering plants", r"""
In angiosperms, the male gametophyte is the **pollen grain**. At shedding it is usually 2-celled, with a vegetative cell and a generative cell; the generative cell divides to form two male gametes. The female gametophyte is the **embryo sac**, which develops from one functional megaspore by three mitotic divisions. The typical *Polygonum* type is 7-celled and 8-nucleate: an egg apparatus (egg cell plus two synergids) at the micropylar end, three antipodals at the chalazal end, and a large central cell with two polar nuclei.

After pollination, the pollen tube grows through the style and enters an ovule, usually through the micropyle, then a synergid, guided by its filiform apparatus. It releases two male gametes. **Double fertilisation** follows. **Syngamy**: one male gamete fuses with the egg, forming the diploid zygote, which becomes the embryo. **Triple fusion**: the other male gamete fuses with the two polar nuclei, forming the triploid **primary endosperm nucleus**, which develops into the endosperm that nourishes the embryo.

After fertilisation, the ovule becomes the seed, the ovary becomes the fruit, the integuments become the seed coat, and synergids and antipodals degenerate. Related exceptions: apomixis (seeds without fertilisation), parthenocarpy (seedless fruit, e.g. banana) and polyembryony (e.g. citrus).
""", [r"\text{Zygote} = n + n = 2n", r"\text{PEN} = n + 2n = 3n"])

c("con-bio-08", B, "bio-07", "Mendelian genetics and its deviations", r"""
Mendel's experiments with pea plants gave two laws. The **law of segregation**: the two alleles of a gene separate during gamete formation, so each gamete carries one. The **law of independent assortment**: alleles of different genes separate independently, which holds for genes on different chromosomes or far apart on the same one. A monohybrid cross gives an F$_2$ phenotypic ratio of $3:1$ (genotypic $1:2:1$); a dihybrid cross gives $9:3:3:1$. A **test cross** with the recessive parent reveals an unknown genotype: $1:1$ means heterozygous.

Deviations from simple dominance:
- **Incomplete dominance**: the heterozygote is intermediate, as in pink snapdragons, so phenotype and genotype ratios are both $1:2:1$.
- **Co-dominance**: both alleles are fully expressed, as in the AB blood group.
- **Multiple alleles**: the ABO gene has three alleles, $I^A$, $I^B$ and $i$, giving six genotypes and four phenotypes.
- **Pleiotropy**: one gene affects several traits, as in phenylketonuria.
- **Polygenic inheritance**: several genes add up to control a continuous trait such as human skin colour.
- **Linkage**: genes close together on one chromosome tend to be inherited together. Recombination frequency measures map distance; Morgan showed this in *Drosophila*.

Sex-linked recessive traits such as haemophilia and colour blindness pass from a carrier mother to half her sons.
""", [r"\text{Monohybrid F}_2 = 3:1", r"\text{Dihybrid F}_2 = 9:3:3:1", r"\text{Test cross (heterozygote)} = 1:1"])

c("con-bio-09", B, "bio-07", "DNA replication, transcription and translation", r"""
DNA is a double helix of antiparallel strands, held together by complementary base pairing: A pairs with T by two hydrogen bonds, and G with C by three. Chargaff's rule follows: A = T and G = C. One turn spans 10 base pairs, or 3.4 nm.

**Replication** is semiconservative, as shown by Meselson and Stahl using $^{15}\text{N}$. DNA polymerase builds new strands only in the $5'\to3'$ direction, so the leading strand is continuous while the lagging strand is made in Okazaki fragments, which DNA ligase joins.

**Transcription** copies one DNA strand, the template, into RNA. The coding strand has the same sequence as the RNA, except T is replaced by U. A transcription unit has a promoter, the structural gene and a terminator. In eukaryotes, the primary transcript (hnRNA) is processed: introns are spliced out, a 5' cap is added, and a poly-A tail is added.

**Translation** happens on ribosomes. The genetic code is triplet, nearly universal, degenerate (several codons per amino acid) and non-overlapping. AUG codes methionine and starts translation; UAA, UAG and UGA are stop codons. tRNA anticodons pair with mRNA codons, and the large ribosomal subunit's rRNA catalyses peptide bonds (it is a ribozyme).

Gene regulation in bacteria: the *lac* operon is switched on when lactose inactivates the repressor.
""", [r"A = T,\ G = C", r"\text{one turn} = 10\ \text{bp} = 3.4\ \text{nm}"])

c("con-bio-10", B, "bio-07", "Hardy-Weinberg principle and mechanisms of evolution", r"""
The **Hardy-Weinberg principle** states that allele and genotype frequencies in a population stay constant across generations unless something disturbs them. For a gene with two alleles at frequencies $p$ and $q$, $p + q = 1$ and the genotype frequencies are $p^2 + 2pq + q^2 = 1$: homozygous dominant, heterozygous and homozygous recessive. Equilibrium assumes a large population, random mating, and no mutation, migration or selection.

A standard calculation starts from the frequency of the recessive phenotype, $q^2$. Take its square root for $q$, then $p = 1 - q$, and carriers equal $2pq$.

Departure from equilibrium means evolution is happening. Five factors change allele frequencies: **mutation**, **gene flow** (migration), **genetic drift** (chance changes, strongest in small populations; the founder effect is one example), **genetic recombination**, and **natural selection**.

Natural selection takes three forms. **Stabilising** selection favours the average. **Directional** selection favours one extreme, as in industrial melanism in peppered moths or the rise of antibiotic resistance. **Disruptive** selection favours both extremes.

**Adaptive radiation**, as in Darwin's finches or Australian marsupials, produces divergent evolution and homologous organs. **Convergent evolution** produces analogous organs, such as the wings of butterflies and birds.
""", [r"p + q = 1", r"p^2 + 2pq + q^2 = 1"])

c("con-bio-11", B, "bio-09", "Recombinant DNA technology: tools and steps", r"""
Recombinant DNA technology moves a gene of interest into a host so the host makes the desired product. The main tools:
- **Restriction endonucleases** cut DNA at specific palindromic sites. EcoRI cuts between G and A in GAATTC, leaving complementary sticky ends that make joining easy.
- **DNA ligase** seals the cut fragments together.
- **Vectors**, usually plasmids or bacteriophages, carry the gene. A cloning vector needs an origin of replication (ori), a selectable marker (e.g. antibiotic resistance genes) and unique cloning sites. In pBR322, inserting DNA into the *tet*$^R$ gene inactivates it, so recombinants become tetracycline-sensitive. Blue-white screening uses insertional inactivation of *lacZ*: recombinant colonies stay white.
- **Competent hosts**, made by $\text{Ca}^{2+}$ treatment with heat shock, electroporation, microinjection or a gene gun.

The process: isolate DNA (using lysozyme, cellulase or chitinase to break cells, plus RNase and protease), cut with a restriction enzyme, separate fragments by **gel electrophoresis** (DNA moves to the anode, with smaller fragments moving farther), ligate the gene into the vector, transform the host, select recombinants, and grow them in **bioreactors**. Downstream processing purifies the product.

**PCR** amplifies DNA through cycles of denaturation, primer annealing and extension by heat-stable *Taq* polymerase, doubling the DNA each cycle.
""", [r"\text{PCR copies} = 2^n", r"\text{Expected 6-bp site frequency} = 1\ \text{in}\ 4^6 = 4096\ \text{bp}"])

c("con-bio-12", B, "bio-10", "Energy flow and ecological pyramids", r"""
An ecosystem has **producers** (plants and other photosynthesisers), **consumers** at successive trophic levels, and **decomposers**. Energy enters as sunlight; plants capture only about 2-10% of the photosynthetically active radiation. Gross primary productivity minus respiration losses gives net primary productivity, which is what is available to herbivores.

Energy flow is **one-way** and follows Lindeman's **10 percent law**: roughly 10% of the energy at one trophic level passes to the next, while the rest is lost mainly as heat from respiration. This limits food chains to about four or five links. Grazing food chains begin with living plants; detritus food chains begin with dead organic matter and, in many ecosystems, carry more energy than grazing chains.

**Ecological pyramids** show the structure across trophic levels:
- **Pyramid of numbers**: usually upright, but inverted for a tree supporting many insects.
- **Pyramid of biomass**: upright on land, but inverted in many seas, where a small standing crop of fast-reproducing phytoplankton supports a larger biomass of zooplankton and fish.
- **Pyramid of energy**: always upright, because energy is lost at every transfer.

Pyramids ignore saprophytes and species that feed at more than one trophic level. Decomposition proceeds through fragmentation, leaching, catabolism, humification and mineralisation; it is faster in warm, moist conditions with nitrogen-rich detritus.
""", [r"E_{n+1} \approx 0.1\,E_n", r"\text{NPP} = \text{GPP} - R"])
