from common import n
S = "physics"
def P(cl, *a): n(cl, *a, subject=S)
g = 9.8

c = "kb-phy-mechanics"
P(c,"kinematics-1d","school","Equations of motion in a straight line",["kinematics","uniform acceleration","suvat","गति के समीकरण","वेग-समय ग्राफ"],
 [r"$v=u+at$",r"$s=ut+\tfrac12at^2$",r"$v^2=u^2+2as$",r"$s_n=u+\tfrac a2(2n-1)$"],
 r"""These equations hold only when acceleration is **constant**. $u$ is the initial velocity, $v$ the final, $a$ the acceleration, $s$ the displacement and $t$ the time. Choose a positive direction first and give every vector (including $g$) a sign. In a velocity-time graph, the slope is acceleration and the area under the curve is displacement. Distance is the total path length and displacement is the straight-line change in position, so they differ whenever the motion reverses.

Common misconception: using the equations for motion with changing acceleration, and mixing speed with velocity.

Example: a car going 20 m/s brakes uniformly to rest in 50 m. From $v^2=u^2+2as$: $0=400+2a(50)$, so $a=<<-400/100:.0f>>$ m/s$^2$ and the stopping time is $t=\frac{0-20}{-4}=<<20/4:.0f>>$ s. A stone dropped from rest falls $\frac12(9.8)(2)^2=<<0.5*9.8*4:.1f>>$ m in 2 s.""")
P(c,"relative-motion-vectors","JEE-NEET","Relative motion and vectors in mechanics",["relative velocity","river boat problem","rain and umbrella","आपेक्षिक वेग"],
 [r"$\vec v_{AB}=\vec v_A-\vec v_B$",r"river crossing: shortest time at $\theta=90^\circ$, $t=\frac{d}{v_b}$",r"zero drift: $\sin\theta=\frac{v_r}{v_b}$"],
 r"""Velocity is always measured relative to some observer. The velocity of $A$ relative to $B$ is $\vec v_A-\vec v_B$ as vectors. In river problems, the boat's velocity relative to the ground is the vector sum of its velocity relative to the water and the water's velocity relative to the ground. Heading straight across gives the minimum crossing time but a downstream drift; to land directly opposite, aim upstream at angle $\theta$ with $\sin\theta=v_r/v_b$ (possible only if $v_b>v_r$). Rain seems to fall at an angle to a moving person for the same reason.

Common misconception: adding speeds as numbers instead of adding velocity vectors with directions.

Example: boat speed 5 m/s in still water, river 3 m/s, width 100 m. Minimum time $=<<100/5:.0f>>$ s with drift $3\times20=<<3*20:.0f>>$ m. To go straight across: $\sin\theta=\frac35$, $\theta=<<math.degrees(math.asin(0.6)):.1f>>^\circ$ upstream, effective speed $\sqrt{25-9}=<<(25-9)**0.5:.0f>>$ m/s, time $<<100/4:.0f>>$ s.""")
P(c,"circular-motion","JEE-NEET","Uniform circular motion and centripetal force",["centripetal acceleration","banking of roads","conical pendulum","वृत्तीय गति","अभिकेन्द्र बल"],
 [r"$a_c=\frac{v^2}{r}=\omega^2r$",r"$F_c=\frac{mv^2}{r}$",r"$\tan\theta=\frac{v^2}{rg}$ (frictionless banking)",r"$v=\omega r$"],
 r"""A body moving in a circle at constant speed still accelerates, because its velocity direction changes; the acceleration points to the centre with magnitude $v^2/r$. The "centripetal force" is not a new force: it is the net inward force from tension, gravity, friction or the normal force. In a rotating frame, an apparent outward "centrifugal force" appears, but an inertial observer sees only the inward net force. On a banked road, the horizontal component of the normal force provides the centripetal force, so no friction is needed at the design speed.

Common misconception: drawing "centripetal force" as an extra arrow on a free-body diagram in addition to the real forces.

Example: a 0.5 kg stone on a 1 m string whirls at 4 m/s: $T=\frac{mv^2}{r}=\frac{0.5\times16}{1}=<<0.5*16/1:.1f>>$ N. A road banked for 20 m/s at radius 100 m has $\tan\theta=\frac{400}{100\times9.8}$, giving $\theta=<<math.degrees(math.atan(400/(100*9.8))):.1f>>^\circ$.""")
P(c,"friction-laws","school","Friction: static and kinetic",["static friction","kinetic friction","angle of repose","coefficient of friction","घर्षण बल"],
 [r"$f_s\le\mu_sN$",r"$f_k=\mu_kN$",r"$\tan\theta_{\text{repose}}=\mu_s$",r"block on incline sliding: $a=g(\sin\theta-\mu_k\cos\theta)$"],
 r"""Friction opposes relative motion (or the tendency to move) between surfaces. Static friction adjusts itself to balance the applied force up to a maximum $\mu_sN$; once the object slides, kinetic friction takes a roughly constant value $\mu_kN$, usually smaller. Friction depends on the normal force $N$, not on the contact area (at this level of approximation). On an incline the normal force is $mg\cos\theta$, not $mg$. The angle of repose is the angle at which an object just starts to slide.

Common misconception: assuming friction always equals $\mu N$; static friction is whatever is needed, up to its limit.

Example: a block on a $30^\circ$ incline with $\mu_k=0.3$ and $g=9.8$: $a=9.8(\sin30^\circ-0.3\cos30^\circ)=9.8(0.5-<<0.3*math.cos(math.radians(30)):.4f>>)=<<9.8*(0.5-0.3*math.cos(math.radians(30))):.3f>>$ m/s$^2$ down the slope. If $\mu_s=0.6$ the angle of repose is $<<math.degrees(math.atan(0.6)):.1f>>^\circ$.""")
P(c,"impulse-momentum","school","Momentum, impulse and conservation of momentum",["Newton's third law","impulse","recoil","संवेग संरक्षण","आवेग"],
 [r"$\vec p=m\vec v$",r"$\vec J=\int\vec F\,dt=\Delta\vec p$",r"$\sum\vec p_{\text{before}}=\sum\vec p_{\text{after}}$ (no external force)"],
 r"""Momentum is mass times velocity. Newton's second law in its general form is $\vec F=\frac{d\vec p}{dt}$. Impulse, the force integrated over time, equals the change in momentum; that is why a cricketer pulls the hands back to catch a ball, lengthening the contact time and reducing the force. In a collision or explosion with no external force, total momentum is conserved. Newton's third law says forces between two bodies are equal and opposite and act on *different* bodies, so they never cancel on a single body.

Common misconception: "the truck exerts a larger force on the car in a collision". The two forces are always equal in magnitude; the car suffers more because its mass is smaller.

Example: a 0.15 kg ball arrives at 20 m/s and is stopped in 0.01 s: average force $=\frac{0.15\times20}{0.01}=<<0.15*20/0.01:.0f>>$ N. A 50 kg skater throws a 2 kg object at 5 m/s, recoiling at $\frac{2\times5}{50}=<<2*5/50:.2f>>$ m/s.""")
P(c,"centre-of-mass","JEE-NEET","Centre of mass",["COM","centre of gravity","system of particles","द्रव्यमान केंद्र"],
 [r"$\vec r_{cm}=\frac{\sum m_i\vec r_i}{\sum m_i}$",r"$M\vec a_{cm}=\vec F_{ext}$",r"$\vec v_{cm}=\frac{\sum m_i\vec v_i}{M}$"],
 r"""The centre of mass is the mass-weighted average position of a system. Its motion is governed only by the *external* force, whatever happens inside: a firework shell exploding in mid-air has its fragments spread symmetrically around the unchanged parabolic path of the centre of mass (until something hits the ground). For symmetric uniform bodies it lies at the geometric centre; a uniform semicircular disc's is $\frac{4R}{3\pi}$ from its centre. Where there is no external force the centre of mass moves at constant velocity, which is the base of conservation of momentum.

Common misconception: the centre of mass need not lie inside the body, as for a ring or an L-shaped lamina.

Example: masses 2 kg at $x=0$ and 3 kg at $x=5$ m: $x_{cm}=\frac{0+3\times5}{5}=<<15/5:.0f>>$ m. A man of 60 kg walking 4 m along a 120 kg boat on still water moves the boat back by $\frac{60\times4}{180}=<<60*4/180:.3f>>$ m relative to the water.""")
P(c,"torque-angular-momentum","JEE-NEET","Torque and angular momentum",["rotational dynamics","conservation of angular momentum","torque","बल आघूर्ण","कोणीय संवेग"],
 [r"$\vec\tau=\vec r\times\vec F$",r"$\tau=I\alpha$",r"$\vec L=\vec r\times\vec p=I\vec\omega$",r"$\vec\tau=\frac{d\vec L}{dt}$"],
 r"""Torque is the turning effect of a force, equal to force times the perpendicular distance from the axis. For a rigid body about a fixed axis, $\tau=I\alpha$, the rotational equivalent of $F=ma$. Angular momentum $L=I\omega$ is conserved when the net external torque is zero: a spinning skater who pulls her arms in reduces $I$ and so spins faster, $I_1\omega_1=I_2\omega_2$. Equilibrium needs both zero net force and zero net torque.

Common misconception: torque depends on the chosen axis and on the direction of the force relative to the lever arm; a force along the line through the axis gives zero torque.

Example: a 10 N force at 0.5 m perpendicular to a door gives $\tau=<<10*0.5:.1f>>$ N m. If a skater with $I=4$ kg m$^2$ spinning at 2 rad/s reduces $I$ to 1.6, then $\omega=\frac{4\times2}{1.6}=<<4*2/1.6:.1f>>$ rad/s.""")
P(c,"lagrangian-mechanics","UG","Lagrangian mechanics",["Euler-Lagrange equation","generalised coordinates","Hamiltonian","principle of least action","लाग्रांज यांत्रिकी"],
 [r"$L=T-V$",r"$\frac{d}{dt}\frac{\partial L}{\partial\dot q}-\frac{\partial L}{\partial q}=0$",r"$p=\frac{\partial L}{\partial\dot q}$",r"$H=\sum p\dot q-L$"],
 r"""Lagrangian mechanics restates Newton's laws using energies. Choose independent generalised coordinates $q$ that match the constraints (an angle for a pendulum, no tension needed), write $L=T-V$, and apply the Euler-Lagrange equation to each coordinate to get the equations of motion. The principle of least action says the true path makes the action $\int L\,dt$ stationary. It handles constraints elegantly, and conserved quantities follow from symmetries: if $L$ does not depend on a coordinate, its conjugate momentum is conserved (Noether's theorem).

Common misconception: $L=T-V$ (difference), not the sum; the sum is the energy.

Example: a simple pendulum has $L=\frac12ml^2\dot\theta^2+mgl\cos\theta$, and the Euler-Lagrange equation gives $\ddot\theta=-\frac gl\sin\theta$. For small angles the period is $2\pi\sqrt{l/g}=2\pi\sqrt{1/9.8}=<<2*math.pi*(1/9.8)**0.5:.3f>>$ s for $l=1$ m.""")
P(c,"kepler-orbits","JEE-NEET","Kepler's laws and orbital motion",["planetary motion","orbital period","satellite","कैप्लर के नियम","उपग्रह"],
 [r"$T^2\propto a^3$",r"$T=2\pi\sqrt{\frac{r^3}{GM}}$",r"$v_{orb}=\sqrt{\frac{GM}{r}}$",r"$\frac{dA}{dt}=\frac{L}{2m}$ (constant)"],
 r"""Kepler's three laws: planets move in ellipses with the Sun at one focus; a line from the Sun sweeps equal areas in equal times (angular momentum conservation, so a planet moves faster near the Sun); and the square of the period is proportional to the cube of the semi-major axis. For a circular orbit, gravity supplies the centripetal force, giving $v=\sqrt{GM/r}$. Bigger orbits are slower: speed falls as $r^{-1/2}$ while period grows as $r^{3/2}$. The total energy of a bound orbit is negative, $E=-\frac{GMm}{2r}$.

Common misconception: an astronaut in orbit is not outside gravity; she is in continuous free fall, so she feels weightless.

Example: a satellite at four times the radius of another has period $4^{3/2}=<<4**1.5:.0f>>$ times longer. For a satellite at $r=7.0\times10^{6}$ m around Earth ($GM=3.986\times10^{14}$): $T=2\pi\sqrt{r^3/GM}=<<2*math.pi*math.sqrt((7.0e6)**3/3.986e14):.0f>>$ s, about 97 minutes.""")
P(c,"elasticity-stress-strain","JEE-NEET","Elasticity: stress, strain and Young's modulus",["Hooke's law","Young's modulus","bulk modulus","shear modulus","प्रत्यास्थता","प्रतिबल"],
 [r"$\text{stress}=\frac FA$",r"$\text{strain}=\frac{\Delta L}{L}$",r"$Y=\frac{FL}{A\,\Delta L}$",r"$U=\tfrac12\times\text{stress}\times\text{strain}\times\text{volume}$"],
 r"""Stress is force per unit area and strain is the fractional deformation. In the elastic region they are proportional (Hooke's law), and the constant is a modulus: Young's modulus for stretching, bulk modulus for volume change, shear modulus for twisting. Beyond the elastic limit the material deforms permanently. A stretched wire stores elastic energy $\frac12 F\Delta L$ per wire, i.e. $\frac12\times$ stress $\times$ strain per unit volume. The work needed to stretch a wire is stored as potential energy, not lost.

Common misconception: a thicker wire does not have a different Young's modulus; $Y$ is a property of the material, but a thicker wire stretches less for the same force because $A$ is larger.

Example: a steel wire 2 m long, area $1\,\text{mm}^2$, $Y=2\times10^{11}$ Pa, loaded with 100 N: $\Delta L=\frac{100\times2}{10^{-6}\times2\times10^{11}}=<<100*2/(1e-6*2e11)*1000:.1f>>$ mm.""")
P(c,"fluid-statics-surface-tension","JEE-NEET","Fluid pressure, buoyancy and surface tension",["Pascal's law","Archimedes' principle","capillary rise","pressure","दाब","उत्प्लावन","पृष्ठ तनाव"],
 [r"$P=P_0+\rho gh$",r"$F_B=\rho_{fluid}V_{disp}g$",r"$h=\frac{2T\cos\theta}{\rho gr}$",r"$\Delta P=\frac{2T}{r}$ (bubble: $\frac{4T}r$)"],
 r"""Pressure in a fluid at rest increases with depth, $P=P_0+\rho gh$, and acts equally in all directions. Pascal's law: pressure applied to a confined fluid is transmitted undiminished, which is how a hydraulic press multiplies force. Archimedes' principle: the upthrust equals the weight of the fluid displaced; a body floats when its average density is less than the fluid's. Surface tension is the energy per unit area of a free surface and explains capillary rise and the spherical shape of drops.

Common misconception: pressure at a depth depends only on depth and fluid density, not on the shape or width of the container.

Example: the gauge pressure 10 m below water is $1000\times9.8\times10=<<1000*9.8*10:.0f>>$ Pa, about one atmosphere. A 100 g piece of ice (density 917 kg/m$^3$) floats with $\frac{917}{1000}=<<917/1000:.3f>>$ of its volume submerged. Water rises $h=\frac{2(0.072)}{1000\times9.8\times0.5\times10^{-3}}=<<2*0.072/(1000*9.8*0.5e-3)*100:.2f>>$ cm in a 0.5 mm radius tube.""")
P(c,"work-energy-power","school","Work, energy and power",["kinetic energy","potential energy","conservation of energy","कार्य","ऊर्जा","शक्ति"],
 [r"$W=Fs\cos\theta$",r"$KE=\tfrac12mv^2$",r"$PE=mgh$",r"$P=\frac Wt=Fv$"],
 r"""Work is done when a force moves its point of application; it is a scalar and is zero when the force is perpendicular to the displacement (the Moon's circular orbit, a coolie carrying a load horizontally). The work-energy theorem says net work equals the change in kinetic energy. Energy converts between forms but the total is conserved; mechanical energy alone is conserved only if no dissipative force (friction) acts. Power is the rate of doing work, and 1 horsepower is about 746 W.

Common misconception: "holding a heavy object does work". In physics, no displacement means no work, though your muscles still use chemical energy.

Example: dropping a 2 kg ball from 5 m: $PE=2\times9.8\times5=<<2*9.8*5:.0f>>$ J, speed at the ground $\sqrt{2\times9.8\times5}=<<(2*9.8*5)**0.5:.2f>>$ m/s. A motor lifting 100 kg through 10 m in 20 s needs $P=\frac{100\times9.8\times10}{20}=<<100*9.8*10/20:.0f>>$ W.""")

c = "kb-phy-waves-thermo"
P(c,"wave-superposition-standing","JEE-NEET","Waves, superposition and standing waves",["wave equation","standing waves","harmonics","string vibrations","तरंग","अनुप्रस्थ तरंग","अप्रगामी तरंग"],
 [r"$v=f\lambda$",r"$v=\sqrt{T/\mu}$ (string)",r"$f_n=\frac{nv}{2L}$ (string fixed both ends)",r"$y=A\sin(kx-\omega t)$, $k=\frac{2\pi}\lambda$"],
 r"""A wave transfers energy without transferring matter. Its speed equals frequency times wavelength and is set by the medium (tension and mass per length for a string). When two waves meet, displacements add (superposition): equal phases give constructive interference, opposite phases destructive. A string fixed at both ends supports standing waves with nodes at the ends; the allowed frequencies are integer multiples of the fundamental $\frac{v}{2L}$. Transverse waves have vibrations perpendicular to the direction of travel, longitudinal waves parallel to it.

Common misconception: changing frequency does not change wave speed in a given medium; the wavelength changes.

Example: a guitar string of length 0.65 m with wave speed 260 m/s has fundamental $\frac{260}{2\times0.65}=<<260/(2*0.65):.0f>>$ Hz; the third harmonic is $<<3*260/(2*0.65):.0f>>$ Hz. A 440 Hz sound in air at 340 m/s has wavelength $<<340/440:.3f>>$ m.""")
P(c,"sound-doppler-beats","JEE-NEET","Sound: intensity, beats and the Doppler effect",["Doppler effect","beats","sound intensity","decibel","ध्वनि","डॉप्लर प्रभाव","विस्पंद"],
 [r"$f'=f\frac{v\pm v_o}{v\mp v_s}$",r"beat frequency $=|f_1-f_2|$",r"$\beta=10\log_{10}\frac{I}{I_0}$",r"$v_{air}\approx331+0.6T_C$ m/s"],
 r"""Sound is a longitudinal pressure wave and needs a medium; it cannot travel in a vacuum. When a source and an observer move relative to each other, the observed frequency changes (Doppler effect): approaching raises it, receding lowers it. In the formula use the upper signs when the observer moves towards the source and the lower signs when the source moves towards the observer, with the sign convention stated carefully. Two close frequencies give beats at their difference. Sound level in decibels is logarithmic, so 10 dB more means ten times the intensity.

Common misconception: the Doppler shift does not change the source's actual pitch; the *received* frequency changes, and speed of sound stays fixed.

Example: a 500 Hz siren approaching at 20 m/s with $v=340$: $f'=500\cdot\frac{340}{340-20}=<<500*340/(340-20):.1f>>$ Hz. Two tuning forks of 256 and 260 Hz give $<<260-256>>$ beats per second. A 60 dB sound has intensity $10^{-6}$ W/m$^2$.""")
P(c,"kinetic-theory","JEE-NEET","Kinetic theory of gases",["rms speed","equipartition of energy","degrees of freedom","mean free path","गैसों का अणुगति सिद्धांत"],
 [r"$P=\tfrac13\rho v_{rms}^2$",r"$v_{rms}=\sqrt{\frac{3RT}{M}}$",r"$\bar{KE}=\tfrac32k_BT$",r"$U=\frac f2nRT$",r"$C_V=\frac f2R,\ \gamma=1+\frac2f$"],
 r"""The kinetic theory explains gas pressure as the result of countless molecular collisions with the walls, and temperature as a measure of the average translational kinetic energy per molecule, $\frac32k_BT$. The rms speed depends on temperature and molar mass, so lighter molecules move faster at the same temperature. The equipartition theorem assigns $\frac12k_BT$ to each quadratic degree of freedom: 3 for a monatomic gas, 5 for a diatomic gas at room temperature. This gives the molar heat capacities and $\gamma=\frac{C_P}{C_V}$.

Common misconception: temperature is not the total kinetic energy; it is the average per particle, so a lake can hold more internal energy than a hot cup of tea at lower temperature.

Example: $v_{rms}$ of nitrogen ($M=0.028$ kg/mol) at 300 K is $\sqrt{\frac{3\times8.314\times300}{0.028}}=<<(3*8.314*300/0.028)**0.5:.0f>>$ m/s. For a diatomic gas $\gamma=1+\frac25=<<1+2/5:.1f>>$.""")
P(c,"heat-transfer-calorimetry","school","Heat transfer and calorimetry",["specific heat","latent heat","conduction convection radiation","calorimeter","ऊष्मा","विशिष्ट ऊष्मा","गुप्त ऊष्मा"],
 [r"$Q=mc\Delta T$",r"$Q=mL$",r"$\frac{Q}{t}=\frac{kA\Delta T}{d}$",r"$P=\sigma AT^4$"],
 r"""Heat is energy in transit because of a temperature difference; temperature is a measure of hotness. Heating a substance changes its temperature by $Q=mc\Delta T$; during a change of state (melting, boiling) heat is absorbed at constant temperature as latent heat. In calorimetry, heat lost by the hot body equals heat gained by the cold body when the system is isolated. Heat moves by conduction (through matter), convection (bulk flow) and radiation (electromagnetic waves, needing no medium). Radiated power rises as the fourth power of absolute temperature.

Common misconception: heat and temperature are different. Two bodies at the same temperature can hold different amounts of heat.

Example: 0.5 kg of water at 80 degrees C is mixed with 1 kg at 20 degrees C: final temperature $T=\frac{0.5\times80+1\times20}{1.5}=<<(0.5*80+20)/1.5:.1f>>$ degrees C. Melting 100 g of ice needs $0.1\times334000=<<0.1*334000:.0f>>$ J. Doubling absolute temperature raises radiated power by $2^4=<<2**4>>$ times.""")
P(c,"entropy-second-law-carnot","UG","Entropy, the second law and the Carnot engine",["second law of thermodynamics","entropy","Carnot efficiency","heat engine","refrigerator","एन्ट्रॉपी","ऊष्मागतिकी का दूसरा नियम"],
 [r"$dS=\frac{\delta Q_{rev}}{T}$",r"$\Delta S_{universe}\ge0$",r"$\eta_{Carnot}=1-\frac{T_c}{T_h}$",r"$COP_{fridge}=\frac{T_c}{T_h-T_c}$"],
 r"""The first law says energy is conserved; the second law says which processes actually happen. Clausius: heat does not flow spontaneously from cold to hot. Kelvin-Planck: no engine can convert heat entirely into work in a cycle. Equivalently, the total entropy of an isolated system never decreases. The Carnot engine, reversible and operating between two reservoirs, has the maximum possible efficiency $1-\frac{T_c}{T_h}$ with temperatures in kelvin; no real engine exceeds it. Entropy has a statistical meaning, $S=k_B\ln W$, the logarithm of the number of microstates.

Common misconception: entropy can decrease locally (a freezer, a living cell) provided total entropy including surroundings rises.

Example: an engine between 500 K and 300 K has maximum efficiency $1-\frac{300}{500}=<<1-300/500:.1f>>$. Melting 1 kg of ice at 273 K absorbs 334 kJ, so $\Delta S=\frac{334000}{273}=<<334000/273:.0f>>$ J/K.""")
P(c,"statistical-mechanics","UG","Boltzmann distribution and statistical mechanics",["Boltzmann factor","partition function","microstates","Maxwell-Boltzmann distribution","सांख्यिकीय यांत्रिकी"],
 [r"$P_i=\frac{e^{-E_i/k_BT}}{Z}$",r"$Z=\sum_ie^{-E_i/k_BT}$",r"$S=k_B\ln\Omega$",r"$\langle E\rangle=-\frac{\partial\ln Z}{\partial\beta}$"],
 r"""Statistical mechanics derives bulk properties from the behaviour of many particles. For a system in thermal contact with a reservoir at temperature $T$, the probability of a microstate of energy $E$ is proportional to the Boltzmann factor $e^{-E/k_BT}$. The sum over states is the partition function $Z$, from which energy, entropy and heat capacity follow by differentiation. Higher energy levels are populated significantly only when $k_BT$ is comparable to the level spacing. The Maxwell-Boltzmann speed distribution for a gas follows from the same factor.

Common misconception: at any finite temperature, higher-energy states are *less likely individually*, but there can be many more of them, which is why the most probable energy is not the lowest.

Example: two levels separated by $\Delta E=0.025$ eV at $T=300$ K ($k_BT=0.02585$ eV): the population ratio is $e^{-0.025/0.02585}=<<math.exp(-0.025/0.02585):.3f>>$.""")

c = "kb-phy-em"
P(c,"coulomb-field-potential","school","Electric charge, Coulomb's law, field and potential",["Coulomb's law","electric field","electric potential","विद्युत क्षेत्र","विद्युत विभव","कूलॉम का नियम"],
 [r"$F=\frac{kq_1q_2}{r^2},\ k=9\times10^9$",r"$E=\frac Fq=\frac{kQ}{r^2}$",r"$V=\frac{kQ}{r}$",r"$\vec E=-\nabla V$"],
 r"""Like charges repel and unlike charges attract with a force that falls as the square of the distance. The electric field is the force per unit positive test charge; the potential is the energy per unit charge, a scalar, so potentials from several charges simply add while fields add as vectors. Field lines start on positive charges and end on negative, never cross, and are closer where the field is stronger. Charge is conserved and quantised in units of $e=1.6\times10^{-19}$ C.

Common misconception: a charged body at zero potential does not necessarily have zero field, and zero field does not imply zero potential (for example the centre of a charged ring, field zero, potential not).

Example: charges 2 microC and 3 microC placed 0.3 m apart repel with $F=\frac{9\times10^9\times2\times10^{-6}\times3\times10^{-6}}{0.09}=<<9e9*2e-6*3e-6/0.09:.2f>>$ N. The potential 0.3 m from the 2 microC charge is $\frac{9\times10^9\times2\times10^{-6}}{0.3}=<<9e9*2e-6/0.3:.0f>>$ V.""")
P(c,"electric-dipole","JEE-NEET","Electric dipole",["dipole moment","torque on a dipole","field of a dipole","विद्युत द्विध्रुव"],
 [r"$\vec p=q\vec d$",r"$E_{axial}=\frac{2kp}{r^3}$",r"$E_{equatorial}=\frac{kp}{r^3}$",r"$\vec\tau=\vec p\times\vec E$",r"$U=-\vec p\cdot\vec E$"],
 r"""An electric dipole is a pair of equal and opposite charges a small distance apart; its dipole moment points from the negative to the positive charge. Far from the dipole its field falls as $1/r^3$, faster than a point charge's $1/r^2$, because the two fields almost cancel. On the axis the field is twice that at the same distance on the equatorial line, and points in opposite directions on the two lines. In a uniform field the net force is zero but there is a torque that aligns the dipole with the field; the stable orientation has the lowest energy.

Common misconception: a dipole in a *uniform* field does not accelerate; it only rotates.

Example: $q=1\times10^{-9}$ C, separation $2\times10^{-3}$ m gives $p=<<1e-9*2e-3:.1e>>$ C m. In a field of $10^4$ N/C at $90^\circ$, $\tau=pE\sin\theta=<<1e-9*2e-3*1e4:.1e>>$ N m.""")
P(c,"ohm-resistivity-power","school","Ohm's law, resistivity and electric power",["current electricity","resistance","resistivity","series and parallel","ओम का नियम","प्रतिरोध"],
 [r"$V=IR$",r"$R=\rho\frac LA$",r"$R_{series}=R_1+R_2$",r"$\frac1{R_{par}}=\frac1{R_1}+\frac1{R_2}$",r"$P=VI=I^2R=\frac{V^2}R$"],
 r"""Current is the rate of flow of charge, in amperes. Ohm's law says that for a metallic conductor at constant temperature the current is proportional to the voltage; the ratio is the resistance. Resistance grows with length and falls with cross-section, and the material enters through resistivity. In series the same current passes through each resistor and voltages add; in parallel the same voltage acts on each and currents add, so the combined resistance is smaller than the smallest. Power ratings are quoted at a stated voltage.

Common misconception: current is not "used up" in a resistor; the same current leaves as enters, but each charge loses energy.

Example: 4 ohm and 6 ohm in series across 20 V carry $\frac{20}{10}=<<20/10:.0f>>$ A. In parallel their resistance is $\frac{4\times6}{10}=<<4*6/10:.1f>>$ ohm. A 100 W, 230 V bulb has $R=\frac{230^2}{100}=<<230**2/100:.0f>>$ ohm.""")
P(c,"magnetic-force-ampere-biot","JEE-NEET","Magnetic force, Biot-Savart law and Ampere's law",["Lorentz force","magnetic field of a wire","solenoid","Ampere's circuital law","चुंबकीय क्षेत्र","लॉरेंज बल"],
 [r"$\vec F=q\vec v\times\vec B$",r"$r=\frac{mv}{qB}$",r"$B=\frac{\mu_0I}{2\pi r}$ (long wire)",r"$B=\mu_0nI$ (solenoid)",r"$\oint\vec B\cdot d\vec l=\mu_0I_{enc}$"],
 r"""A magnetic field exerts a force only on moving charges, perpendicular to both velocity and field, so it changes direction but never speed or kinetic energy. A charge entering perpendicular to a uniform field moves in a circle of radius $r=mv/qB$. Moving charges (currents) create fields: Biot-Savart gives the field of any current element, and Ampere's law gives the field of symmetric currents quickly. The field inside a long solenoid is uniform, $\mu_0nI$, and nearly zero outside. Two parallel currents in the same direction attract.

Common misconception: a magnetic force does no work on a moving charge.

Example: a proton ($m=1.67\times10^{-27}$ kg, $q=1.6\times10^{-19}$ C) at $2\times10^6$ m/s in 0.5 T moves on a circle of radius $r=<<1.67e-27*2e6/(1.6e-19*0.5):.4f>>$ m. The field 5 cm from a 10 A wire is $\frac{4\pi\times10^{-7}\times10}{2\pi\times0.05}=<<4*math.pi*1e-7*10/(2*math.pi*0.05):.1e>>$ T.""")
P(c,"magnetism-in-matter","JEE-NEET","Magnetism in matter",["diamagnetic paramagnetic ferromagnetic","hysteresis","magnetic susceptibility","चुंबकत्व","लौहचुंबकीय"],
 [r"$\vec B=\mu_0(\vec H+\vec M)$",r"$\chi=\frac MH$",r"$\mu_r=1+\chi$",r"Curie law: $\chi\propto\frac1T$"],
 r"""Materials respond to a magnetic field according to their atomic magnetic moments. **Diamagnetic** materials (copper, water, bismuth) are weakly repelled; their susceptibility is small and negative. **Paramagnetic** materials (aluminium, oxygen) are weakly attracted, and their susceptibility falls with temperature (Curie's law). **Ferromagnetic** materials (iron, nickel, cobalt) are strongly attracted and keep magnetisation after the field is removed, shown by a hysteresis loop; above the Curie temperature they turn paramagnetic. Soft iron has a narrow loop and suits transformer cores, steel has a wide loop and suits permanent magnets.

Common misconception: a bar magnet cannot be cut into separate north and south poles; every piece has both.

Example: if $\chi=2\times10^{-5}$ for aluminium, $\mu_r=1+0.00002=1.00002$. If a paramagnetic sample has $\chi=0.003$ at 300 K, Curie's law gives $\chi=<<0.003*300/150:.3f>>$ at 150 K.""")
P(c,"maxwell-em-waves","UG","Maxwell's equations and electromagnetic waves",["Maxwell equations","displacement current","electromagnetic spectrum","Poynting vector","मैक्सवेल समीकरण","विद्युत चुंबकीय तरंग"],
 [r"$\nabla\cdot\vec E=\rho/\varepsilon_0$",r"$\nabla\cdot\vec B=0$",r"$\nabla\times\vec E=-\partial_t\vec B$",r"$\nabla\times\vec B=\mu_0\vec J+\mu_0\varepsilon_0\partial_t\vec E$",r"$c=\frac1{\sqrt{\mu_0\varepsilon_0}}$"],
 r"""Maxwell's four equations unify electricity and magnetism: electric charges source electric fields (Gauss), there are no magnetic monopoles, a changing magnetic field makes an electric field (Faraday), and currents and a changing electric field make a magnetic field (Ampere-Maxwell). The last term, displacement current, predicts electromagnetic waves travelling at $c=1/\sqrt{\mu_0\varepsilon_0}\approx3\times10^8$ m/s, identifying light as one. In the wave $\vec E$ and $\vec B$ are perpendicular to each other and to the direction of travel, with $E=cB$. The Poynting vector $\frac1{\mu_0}\vec E\times\vec B$ gives the energy flow.

Common misconception: electromagnetic waves do not need a medium; there is no "ether".

Example: $\frac{1}{\sqrt{4\pi\times10^{-7}\times8.854\times10^{-12}}}=<<1/(4*math.pi*1e-7*8.854e-12)**0.5:.3e>>$ m/s. A wave with $E=300$ V/m has $B=\frac{300}{3\times10^8}=<<300/3e8:.1e>>$ T.""")
P(c,"reflection-refraction-tir","school","Reflection, refraction and total internal reflection",["Snell's law","refractive index","critical angle","optical fibre","अपवर्तन","पूर्ण आंतरिक परावर्तन"],
 [r"$\theta_i=\theta_r$",r"$n_1\sin\theta_1=n_2\sin\theta_2$",r"$n=\frac cv$",r"$\sin\theta_c=\frac{n_2}{n_1}$"],
 r"""Light reflects with angle of incidence equal to angle of reflection, both measured from the normal. On entering a denser medium it slows, bends towards the normal, and its wavelength shrinks while its frequency stays the same. Snell's law quantifies this. Total internal reflection occurs when light travels from a denser to a rarer medium at an angle beyond the critical angle; no light is refracted. It makes diamonds sparkle and carries signals in optical fibres, where light is trapped in the core.

Common misconception: the frequency (colour) of light does not change when it enters a new medium; its speed and wavelength do.

Example: glass of $n=1.5$ gives critical angle $\theta_c=\sin^{-1}\frac{1}{1.5}=<<math.degrees(math.asin(1/1.5)):.1f>>^\circ$. Light entering from air at $30^\circ$ refracts to $\sin^{-1}\frac{0.5}{1.5}=<<math.degrees(math.asin(0.5/1.5)):.1f>>^\circ$. Speed in glass is $\frac{3\times10^8}{1.5}=<<3e8/1.5:.2e>>$ m/s.""")
P(c,"prism-dispersion","JEE-NEET","Prisms, dispersion and optical instruments",["dispersion","minimum deviation","microscope","telescope","प्रिज्म","वर्ण विक्षेपण"],
 [r"$n=\frac{\sin\frac{A+\delta_m}2}{\sin\frac A2}$",r"$\delta=(n-1)A$ (thin prism)",r"$m_{telescope}=\frac{f_o}{f_e}$",r"$m_{microscope}\approx\frac{L}{f_o}\cdot\frac{D}{f_e}$"],
 r"""A prism deviates light, and because refractive index differs with colour (higher for violet), white light is dispersed into a spectrum. At minimum deviation the ray passes symmetrically through the prism, and measuring $A$ and $\delta_m$ gives $n$. A thin prism of small angle deviates light by $(n-1)A$. Instruments combine lenses: an astronomical telescope has a long-focus objective and short-focus eyepiece, with angular magnification $f_o/f_e$ in normal adjustment; a compound microscope uses two short-focus lenses. Chromatic aberration arises from dispersion and is reduced by achromatic doublets.

Common misconception: violet light deviates more than red in glass, because it has the larger refractive index, not the smaller.

Example: a prism with $A=60^\circ$ and $\delta_m=37^\circ$ gives $n=\frac{\sin48.5^\circ}{\sin30^\circ}=<<math.sin(math.radians(48.5))/0.5:.3f>>$. A telescope with $f_o=100$ cm, $f_e=2$ cm magnifies $<<100/2:.0f>>$ times.""")
P(c,"diffraction-polarisation","JEE-NEET","Diffraction and polarisation of light",["single slit diffraction","Brewster's law","Malus law","resolving power","विवर्तन","ध्रुवण"],
 [r"$a\sin\theta=n\lambda$ (minima)",r"$I=I_0\cos^2\theta$",r"$\tan\theta_B=n$",r"$\theta\approx1.22\frac\lambda D$"],
 r"""Diffraction is the bending and spreading of waves around obstacles and through slits; it is noticeable when the slit width is comparable to the wavelength. In a single slit the central maximum is wide and bright with dark minima where $a\sin\theta=n\lambda$. Diffraction limits the resolving power of telescopes, $\theta\approx1.22\lambda/D$. Polarisation shows that light is a transverse wave: polaroids pass only one direction of the electric field, so intensity follows Malus's law. Reflected light is fully polarised at Brewster's angle.

Common misconception: sound cannot be polarised since it is longitudinal; only transverse waves can be.

Example: unpolarised light through a polaroid halves in intensity; a second polaroid at $60^\circ$ cuts it by $\cos^2 60^\circ=<<math.cos(math.radians(60))**2:.2f>>$, leaving $<<0.5*math.cos(math.radians(60))**2:.3f>>I_0$. Brewster's angle for glass ($n=1.5$) is $<<math.degrees(math.atan(1.5)):.1f>>^\circ$.""")
P(c,"semiconductor-diode","JEE-NEET","Semiconductors, p-n junction and diodes",["p-n junction","doping","rectifier","LED","Zener diode","अर्धचालक","डायोड"],
 [r"$np=n_i^2$ (mass action)",r"forward bias: barrier decreases",r"$I=I_s(e^{V/V_T}-1)$",r"$V_T=\frac{k_BT}q\approx26$ mV"],
 r"""Pure silicon has few free charge carriers. Doping with a pentavalent atom (phosphorus) gives n-type material with extra electrons, while a trivalent atom (boron) gives p-type with holes. At a p-n junction, carriers diffuse across and leave an immobile depletion layer with a built-in barrier (about 0.7 V in silicon). Forward bias shrinks the barrier and current flows; reverse bias widens it and only a tiny leakage current flows. This one-way behaviour lets a diode rectify AC into pulsating DC. LEDs emit light on recombination; Zener diodes regulate voltage in reverse breakdown.

Common misconception: holes are not real positive particles; they are vacancies that behave like positive carriers.

Example: a half-wave rectifier with a 10 V peak sine input and a silicon diode gives a peak output $10-0.7=<<10-0.7:.1f>>$ V, appearing only during the positive half cycles. A full-wave bridge uses two diodes at a time, so loses $2\times0.7$ V.""")

c = "kb-phy-modern"
P(c,"special-relativity","UG","Special relativity: time dilation and length contraction",["time dilation","length contraction","Lorentz factor","mass-energy equivalence","विशेष सापेक्षता","समय विस्तार"],
 [r"$\gamma=\frac{1}{\sqrt{1-v^2/c^2}}$",r"$\Delta t=\gamma\Delta t_0$",r"$L=\frac{L_0}{\gamma}$",r"$E=\gamma mc^2,\ E_0=mc^2$",r"$E^2=(pc)^2+(mc^2)^2$"],
 r"""Einstein's two postulates are: the laws of physics are the same in all inertial frames, and the speed of light in vacuum is the same for all observers. Consequences: moving clocks run slow (time dilation, $\Delta t=\gamma\Delta t_0$ where $\Delta t_0$ is the proper time measured in the clock's own frame), moving rods are shortened along the direction of motion, and simultaneity is relative. Nothing with mass can reach $c$; mass and energy are equivalent. These effects are tiny at everyday speeds, where $\gamma\approx1$, but essential in particle accelerators and for GPS satellites.

Common misconception: length contraction applies only along the direction of motion, and the rod's rest length is the longest measured length.

Example: at $v=0.6c$, $\gamma=\frac{1}{\sqrt{1-0.36}}=<<1/(1-0.36)**0.5:.2f>>$. A 1 m rod then measures $<<(1-0.36)**0.5:.1f>>$ m. A muon lifetime of 2.2 microseconds becomes $2.2\times1.25=<<2.2*1.25:.2f>>$ microseconds as seen from Earth.""")
P(c,"de-broglie-wave-particle","JEE-NEET","Wave-particle duality and de Broglie wavelength",["matter waves","de Broglie wavelength","electron diffraction","द्रव्य तरंग","तरंग-कण द्वैत"],
 [r"$\lambda=\frac hp=\frac h{mv}$",r"$\lambda=\frac{h}{\sqrt{2meV}}$",r"$\lambda(\text{nm})\approx\frac{1.226}{\sqrt{V}}$ (electron, V in volts)",r"$E=h\nu$, $p=\frac h\lambda$ (photon)"],
 r"""Light shows both wave behaviour (interference, diffraction) and particle behaviour (photoelectric effect, Compton scattering). De Broglie proposed that matter too has a wavelength $\lambda=h/p$, confirmed by the Davisson-Germer electron diffraction experiment. Because Planck's constant is tiny, the wavelength of everyday objects is immeasurably small, so they show no wave effects, while electrons accelerated through volts have wavelengths comparable to atomic spacings, which is why electron microscopes have high resolution.

Common misconception: it is not that a particle "is sometimes a wave and sometimes a particle"; it is a quantum object whose measured behaviour depends on the experiment.

Example: an electron accelerated through 100 V has $\lambda=\frac{6.626\times10^{-34}}{\sqrt{2(9.109\times10^{-31})(1.602\times10^{-19})(100)}}=<<6.626e-34/(2*9.109e-31*1.602e-19*100)**0.5*1e9:.4f>>$ nm. A 0.1 kg ball at 10 m/s has $\lambda=<<6.626e-34/(0.1*10):.1e>>$ m.""")
P(c,"schrodinger-particle-in-box","UG","Schrodinger equation and the particle in a box",["Schrodinger equation","wave function","quantum numbers","energy quantisation","श्रोडिंगर समीकरण"],
 [r"$-\frac{\hbar^2}{2m}\psi''+V\psi=E\psi$",r"$E_n=\frac{n^2h^2}{8mL^2}$",r"$\psi_n=\sqrt{\tfrac2L}\sin\frac{n\pi x}L$",r"$|\psi|^2$ = probability density"],
 r"""In quantum mechanics a particle is described by a wave function $\psi$ whose squared modulus gives the probability density of finding it. Allowed energies come from solving the time-independent Schrodinger equation with boundary conditions. For a particle confined in a one-dimensional box of width $L$, the wave function must vanish at the walls, so only whole numbers of half-wavelengths fit and energy is quantised as $E_n\propto n^2/L^2$. The lowest state has nonzero "zero-point" energy and the energy gaps grow with $n$; squeezing the box raises the energy.

Common misconception: the wave function itself is not a probability; its squared magnitude is.

Example: an electron in a box of width $L=1$ nm has $E_1=\frac{h^2}{8mL^2}=\frac{(6.626\times10^{-34})^2}{8(9.109\times10^{-31})(10^{-9})^2}=<<(6.626e-34)**2/(8*9.109e-31*1e-18)/1.602e-19:.3f>>$ eV, and $E_2=4E_1=<<4*(6.626e-34)**2/(8*9.109e-31*1e-18)/1.602e-19:.2f>>$ eV.""")
P(c,"uncertainty-principle","UG","Heisenberg uncertainty principle",["uncertainty principle","Heisenberg","zero-point energy","अनिश्चितता सिद्धांत"],
 [r"$\Delta x\,\Delta p\ge\frac\hbar2$",r"$\Delta E\,\Delta t\gtrsim\frac\hbar2$",r"$\hbar=\frac h{2\pi}=1.055\times10^{-34}$ J s"],
 r"""The uncertainty principle states that the standard deviations of position and momentum satisfy $\Delta x\Delta p\ge\hbar/2$ for any quantum state. It is not a statement about clumsy instruments or about disturbance caused by measurement; it is a property of waves: a wave packet narrow in position must be built from a wide range of wavelengths and so a wide range of momenta. It explains why electrons cannot sit inside the nucleus without large energy and why atoms have zero-point energy. The energy-time version limits how long a state of uncertain energy can exist.

Common misconception: it does not say that quantum physics is vague; the probabilities are exactly predicted.

Example: an electron confined to $\Delta x=0.1$ nm has $\Delta p\ge\frac{1.055\times10^{-34}}{2\times10^{-10}}=<<1.055e-34/(2*1e-10):.2e>>$ kg m/s, so $\Delta v\approx<<1.055e-34/(2*1e-10)/9.109e-31:.2e>>$ m/s, about 600 km/s. A 1 g ball at $\Delta x=1$ micrometre has negligible $\Delta v$.""")
P(c,"qho-tunnelling","UG","Quantum harmonic oscillator and tunnelling",["quantum harmonic oscillator","tunnelling","barrier penetration","zero-point energy","क्वांटम टनलिंग"],
 [r"$E_n=\left(n+\tfrac12\right)\hbar\omega$",r"$T\approx e^{-2\kappa L},\ \kappa=\frac{\sqrt{2m(V_0-E)}}{\hbar}$",r"$\Delta E=\hbar\omega$"],
 r"""The quantum harmonic oscillator has equally spaced energy levels $E_n=(n+\frac12)\hbar\omega$; the lowest has a zero-point energy $\frac12\hbar\omega$, meaning the oscillator is never at rest. It models molecular vibrations (infrared spectra) and phonons in solids. Quantum tunnelling is the penetration of a particle through a potential barrier higher than its energy, because the wave function decays but does not drop to zero inside the barrier. The probability falls exponentially with barrier width and with the square root of its excess height. Tunnelling drives alpha decay, the scanning tunnelling microscope and nuclear fusion in the Sun.

Common misconception: tunnelling does not violate energy conservation; the particle emerges with its original energy.

Example: a vibration with $\omega=2\times10^{14}$ rad/s has level spacing $\hbar\omega=<<1.055e-34*2e14/1.602e-19:.3f>>$ eV. An electron with $V_0-E=1$ eV through a 0.5 nm barrier: $\kappa=<<(2*9.109e-31*1.602e-19)**0.5/1.055e-34:.3e>>$ m$^{-1}$, so $T\approx e^{-2\kappa L}=<<math.exp(-2*(2*9.109e-31*1.602e-19)**0.5/1.055e-34*0.5e-9):.1e>>$.""")
P(c,"nuclear-binding-energy","JEE-NEET","Nuclear binding energy, fission and fusion",["mass defect","binding energy per nucleon","fission","fusion","नाभिकीय ऊर्जा","द्रव्यमान क्षति"],
 [r"$\Delta m=Zm_p+(A-Z)m_n-m_{nucleus}$",r"$E_b=\Delta m\,c^2$",r"$1\text{ u}=931.5$ MeV$/c^2$"],
 r"""The mass of a nucleus is less than the sum of its separate nucleons; this mass defect, converted by $E=mc^2$, is the binding energy that holds it together. The binding energy per nucleon rises steeply for light nuclei, peaks near iron-56 (about 8.8 MeV) and falls slowly for heavy nuclei. So both fusion of light nuclei (hydrogen into helium in stars) and fission of heavy nuclei (uranium) release energy, since each moves towards a more tightly bound product. Fusion needs very high temperature to overcome Coulomb repulsion; fission can be started by a slow neutron and sustained by a chain reaction.

Common misconception: energy is not created from nothing; a small fraction of mass turns into energy, which is why binding energy is large for tiny mass changes.

Example: helium-4 has mass 4.0026 u; $2m_p+2m_n=2(1.00728)+2(1.00866)=<<2*1.00728+2*1.00866:.5f>>$ u, but nuclear mass is 4.0015 u, so $\Delta m=<<2*1.00728+2*1.00866-4.00151:.5f>>$ u and $E_b\approx<<(2*1.00728+2*1.00866-4.00151)*931.5:.1f>>$ MeV, i.e. about 7.1 MeV per nucleon.""")

if __name__ == "__main__":
    from common import NOTES; print(len(NOTES))
