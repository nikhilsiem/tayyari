from common import n
S = "chemistry"
def C(cl, *a): n(cl, *a, subject=S)
c = "kb-che-physical"
C(c,"atomic-structure-basics","school","Atomic structure: protons, neutrons, electrons and isotopes",["atom","atomic number","mass number","isotopes","isobars","परमाणु संरचना","समस्थानिक"],
 [r"$A=Z+N$",r"electron shells: $2n^2$",r"$\text{avg atomic mass}=\sum f_iM_i$"],
 r"""An atom has a tiny dense nucleus of protons and neutrons surrounded by electrons. The atomic number $Z$ (number of protons) defines the element; the mass number $A$ is protons plus neutrons. Isotopes have the same $Z$ but different $A$ (carbon-12 and carbon-14), isobars the same $A$ but different $Z$. Rutherford's gold-foil experiment showed that the positive charge and most mass sit in a small nucleus. In the Bohr picture a shell $n$ holds at most $2n^2$ electrons, and chemical behaviour is set by the outer (valence) electrons.

Common misconception: isotopes of an element behave almost identically in chemistry, because chemistry depends on electrons, not neutrons.

Example: chlorine occurs as 75% chlorine-35 and 25% chlorine-37, so the average atomic mass is $0.75\times35+0.25\times37=<<0.75*35+0.25*37:.1f>>$ u. Sodium with $Z=11$ has electron arrangement 2, 8, 1; carbon-14 has $<<14-6>>$ neutrons.""")
C(c,"periodic-trends","JEE-NEET","Periodic trends: radius, ionisation energy and electronegativity",["ionisation enthalpy","electron affinity","electronegativity","atomic radius","आवर्त सारणी","आयनन ऊर्जा"],
 [r"$IE_1$ rises across a period, falls down a group",r"radius falls across a period",r"anomalies: $IE$(Be)$>IE$(B), $IE$(N)$>IE$(O)"],
 r"""Properties of elements vary periodically with atomic number. Across a period the nuclear charge increases while the electrons enter the same shell, so atomic radius decreases and ionisation energy and electronegativity increase. Down a group, extra shells increase the radius and shielding, so ionisation energy falls. There are well-known dips: boron is lower than beryllium because its electron is in a higher-energy $2p$ subshell, and oxygen is lower than nitrogen because of repulsion in a paired $2p$ orbital. Cations are smaller than their atoms and anions larger.

Common misconception: "ionisation energy increases steadily across a period" has exceptions as above.

Example: the order of first ionisation energy for Na, Mg, Al, Si is Na < Al < Mg < Si, so Si is highest among them. Among isoelectronic ions O$^{2-}$, F$^-$, Na$^+$, Mg$^{2+}$ the radius falls as nuclear charge rises: Mg$^{2+}$ is smallest.""")
C(c,"bonding-lattice-energy","school","Ionic and covalent bonding",["ionic bond","covalent bond","lattice energy","Fajans rules","polarity","आयनिक बंध","सहसंयोजक बंध"],
 [r"Born-Haber: $\Delta H_f=\Delta H_{sub}+\tfrac12D+IE+\Delta H_{EA}+U$",r"dipole moment $\mu=q\times d$",r"lattice energy $\propto\frac{q_+q_-}{r}$"],
 r"""An ionic bond forms by electron transfer between a metal and a non-metal, producing a lattice of ions held by electrostatic attraction. Lattice energy grows with ionic charge and falls with ionic size, so MgO is much harder to melt than NaCl. A covalent bond forms by sharing electron pairs; a polar covalent bond has unequal sharing because of an electronegativity difference. Ionic compounds conduct only when molten or dissolved, are brittle and have high melting points; simple molecular compounds have low melting points. Fajans' rules say that a small, highly charged cation polarises a large anion and gives a bond covalent character.

Common misconception: ionic and covalent are the ends of a continuum, not two boxes.

Example: water has bond dipoles that do not cancel because the molecule is bent, so it is polar, while $\text{CO}_2$ is linear and its dipoles cancel, so it is non-polar. The dipole of HCl is $1.08$ D, which for a bond length $127$ pm corresponds to a partial charge of about $<<1.08*3.336e-30/(127e-12*1.602e-19):.2f>>$ e.""")
C(c,"intermolecular-forces","JEE-NEET","Intermolecular forces and hydrogen bonding",["van der Waals forces","hydrogen bond","London dispersion","boiling point trend","अंतर-आणविक बल","हाइड्रोजन बंध"],
 [r"London: $\propto\alpha^2/r^6$",r"ion-dipole > H-bond > dipole-dipole > dispersion"],
 r"""Forces between molecules decide boiling points, solubility and the state of matter. London dispersion forces act between all molecules and grow with molecular size and surface area; dipole-dipole forces act between polar molecules. A hydrogen bond is a strong dipole-dipole attraction between H bonded to N, O or F and a lone pair on another N, O or F. It explains the anomalously high boiling point of water compared with $\text{H}_2\text{S}$, the lower density of ice, and the double helix of DNA. "Like dissolves like" follows from matching interactions.

Common misconception: a hydrogen bond is an attraction between molecules, not a covalent bond inside one; it is about a tenth as strong.

Example: boiling points rise from methane ($-162$ degrees C) to butane ($-1$ degrees C) because dispersion forces increase with size, and ethanol (78 degrees C) boils far above dimethyl ether ($-24$ degrees C) of the same formula because only ethanol forms hydrogen bonds. In ice each water molecule makes $<<4>>$ hydrogen bonds.""")
C(c,"gaseous-state","JEE-NEET","Gas laws and real gases",["ideal gas equation","Boyle's law","Charles's law","Dalton's law","van der Waals equation","गैस नियम","आदर्श गैस"],
 [r"$PV=nRT$",r"$P_1V_1=P_2V_2$ (const $T$)",r"$P_i=x_iP_{total}$",r"$\left(P+\frac{an^2}{V^2}\right)(V-nb)=nRT$",r"$r\propto\frac1{\sqrt M}$ (Graham)"],
 r"""Ideal gases obey $PV=nRT$ with $T$ in kelvin. Boyle's law (constant $T$), Charles's law (constant $P$) and Avogadro's law are special cases. In a mixture, each gas exerts a partial pressure equal to its mole fraction times the total (Dalton). Graham's law says that lighter gases effuse faster in inverse proportion to the square root of molar mass. Real gases deviate at high pressure and low temperature because molecules occupy volume ($b$) and attract each other ($a$). The compressibility factor $Z=\frac{PV}{nRT}$ equals 1 for an ideal gas.

Common misconception: using Celsius temperature in gas-law calculations gives nonsense; always convert to kelvin.

Example: 2 mol of ideal gas at 273.15 K and 1 atm occupy $V=\frac{2\times0.0821\times273.15}{1}=<<2*0.0821*273.15:.2f>>$ L. Hydrogen effuses $\sqrt{\frac{32}{2}}=<<(32/2)**0.5:.0f>>$ times faster than oxygen.""")
C(c,"chemical-equilibrium","JEE-NEET","Chemical equilibrium and Le Chatelier's principle",["equilibrium constant","Le Chatelier","reaction quotient","Kp and Kc","रासायनिक साम्य","ले शातलिए सिद्धांत"],
 [r"$K_c=\frac{[C]^c[D]^d}{[A]^a[B]^b}$",r"$K_p=K_c(RT)^{\Delta n_g}$",r"$\Delta G^\circ=-RT\ln K$",r"$Q<K$: forward"],
 r"""At equilibrium the forward and reverse rates are equal and concentrations stop changing, although the reaction has not stopped. The equilibrium constant depends only on temperature. Compare the reaction quotient $Q$ with $K$ to predict the direction: $Q<K$ means the reaction proceeds forward. Le Chatelier's principle says that a system disturbed from equilibrium shifts to partly oppose the change: adding reactant shifts forward, raising pressure shifts to the side with fewer gas moles, and raising temperature favours the endothermic direction. A catalyst speeds both directions equally and changes neither $K$ nor the position.

Common misconception: a catalyst does not shift the equilibrium; it only helps it be reached sooner.

Example: for $\text{N}_2+3\text{H}_2\rightleftharpoons2\text{NH}_3$ (exothermic) raising pressure favours ammonia ($4$ mol to $2$ mol gas), while a higher temperature lowers the yield. If $K_c=50$ and $Q=<<20>>$, the reaction goes forward; $\Delta G^\circ$ at 298 K is $-8.314\times298\ln50=<<-8.314*298*math.log(50)/1000:.1f>>$ kJ/mol.""")
C(c,"acid-base-theories","school","Acids, bases and the pH scale",["Arrhenius","Bronsted-Lowry","Lewis acid","pH","pOH","अम्ल","क्षार","पीएच"],
 [r"$pH=-\log[H^+]$",r"$pH+pOH=14$ (25 C)",r"$K_w=[H^+][OH^-]=10^{-14}$",r"$K_a=\frac{[H^+][A^-]}{[HA]}$"],
 r"""An Arrhenius acid gives $H^+$ in water and a base gives $OH^-$; a Bronsted-Lowry acid donates a proton and a base accepts one; a Lewis acid accepts an electron pair. pH is the negative logarithm of hydrogen-ion concentration, so a change of one pH unit is a tenfold change in concentration. A strong acid is fully ionised; a weak acid only partly, characterised by $K_a$. For a weak acid of concentration $C$, $[H^+]\approx\sqrt{K_aC}$ when ionisation is small. Very dilute acids (near $10^{-7}$ M) must include the ionisation of water.

Common misconception: the pH of $10^{-8}$ M HCl is not 8; it is about 6.98 because water contributes.

Example: 0.01 M HCl has pH $=<<-math.log10(0.01):.0f>>$. For 0.1 M acetic acid with $K_a=1.8\times10^{-5}$: $[H^+]=\sqrt{1.8\times10^{-6}}=<<(1.8e-6)**0.5:.3e>>$ and pH $=<<-math.log10((1.8e-6)**0.5):.2f>>$.""")
C(c,"redox-balancing","JEE-NEET","Redox reactions and balancing",["oxidation number","half-reaction method","oxidising agent","disproportionation","उपचयन","अपचयन"],
 [r"oxidation: loss of $e^-$ (LEO), reduction: gain (GER)",r"sum of oxidation numbers = net charge",r"$n$-factor method: eq. of oxidant = eq. of reductant"],
 r"""Oxidation is loss of electrons (rise in oxidation number) and reduction is gain. Both occur together; the oxidising agent is the species reduced. Assign oxidation numbers by rules: elements are 0, hydrogen is usually +1 and oxygen usually $-2$, and the total equals the charge of the species. Balance by the half-reaction method: balance atoms other than H and O, then O with water, H with $H^+$ (acid) or $OH^-$ (base), then charge with electrons, and equalise electrons before adding. A disproportionation reaction has the same species both oxidised and reduced, as chlorine in alkali.

Common misconception: oxidation numbers are bookkeeping and need not be physical charges.

Example: in $K_2Cr_2O_7$, $2(+1)+2x+7(-2)=0$ gives $x=<<(14-2)/2:.0f>>$, so Cr is $+6$. In acid, $Cr_2O_7^{2-}$ takes $<<6>>$ electrons to become $2Cr^{3+}$, so its $n$-factor is 6; and 1 mol of $KMnO_4$ gives 5 electrons in acid.""")
C(c,"solid-state","JEE-NEET","Crystal structure and unit cells",["unit cell","packing efficiency","coordination number","crystal defects","ठोस अवस्था","एकक कोष्ठिका"],
 [r"$Z_{sc}=1,\ Z_{bcc}=2,\ Z_{fcc}=4$",r"$\rho=\frac{ZM}{N_Aa^3}$",r"packing: sc 52%, bcc 68%, fcc 74%",r"fcc: $4r=\sqrt2a$; bcc: $4r=\sqrt3a$"],
 r"""Crystalline solids have atoms arranged in a repeating unit cell. The number of atoms per cell $Z$ is counted with sharing: corner atoms count $\frac18$, face atoms $\frac12$, body atoms 1. Close packing (fcc/ccp and hcp) fills 74% of space with coordination number 12. The relation between the radius and edge length depends on where atoms touch: along the face diagonal in fcc and the body diagonal in bcc. Density follows from $\rho=\frac{ZM}{N_Aa^3}$. Defects (Schottky, Frenkel, vacancies) explain properties like colour and conductivity.

Common misconception: in bcc the atoms touch along the *body diagonal*, not along the cube edge.

Example: copper is fcc with $a=361$ pm and $M=63.5$ g/mol: $\rho=\frac{4\times63.5}{6.022\times10^{23}\times(3.61\times10^{-8})^3}=<<4*63.5/(6.022e23*(3.61e-8)**3):.2f>>$ g/cm$^3$. Then $r=\frac{\sqrt2a}{4}=<<2**0.5*361/4:.1f>>$ pm.""")
C(c,"hess-law-thermochemistry","JEE-NEET","Thermochemistry and Hess's law",["enthalpy of formation","Hess's law","bond enthalpy","calorimetry","ऊष्मारसायन","हेस का नियम"],
 [r"$\Delta H_{rxn}=\sum\Delta H_f(\text{prod})-\sum\Delta H_f(\text{react})$",r"$\Delta H_{rxn}\approx\sum BE(\text{broken})-\sum BE(\text{formed})$",r"$q=mc\Delta T$"],
 r"""Enthalpy change is the heat exchanged at constant pressure. It is a state function, so Hess's law says the total enthalpy of a reaction is the same whether it occurs in one step or several; reactions can be added, reversed (change sign) or multiplied (scale $\Delta H$). Standard enthalpy of formation of an element in its standard state is zero. With bond enthalpies you add the energy to break bonds and subtract the energy released on forming new ones; the result is approximate because values are averages.

Common misconception: a negative $\Delta H$ does not guarantee a spontaneous reaction; entropy also matters ($\Delta G=\Delta H-T\Delta S$).

Example: $\Delta H_f$ values (kJ/mol): $CO_2=-393.5$, $H_2O(l)=-285.8$, $CH_4=-74.8$. Methane combustion: $\Delta H=[-393.5+2(-285.8)]-(-74.8)=<<-393.5+2*(-285.8)+74.8:.1f>>$ kJ/mol.""")
C(c,"phase-equilibria-raoult","UG","Phase equilibria, Raoult's law and the phase rule",["Raoult's law","vapour pressure","phase diagram","Gibbs phase rule","azeotrope","कला साम्य"],
 [r"$P_A=x_AP_A^*$",r"$P=x_AP_A^*+x_BP_B^*$",r"$F=C-P+2$",r"$\ln\frac{P_2}{P_1}=-\frac{\Delta H_{vap}}R\left(\frac1{T_2}-\frac1{T_1}\right)$"],
 r"""Raoult's law says the partial pressure of a component in an ideal solution is its mole fraction times its pure-component vapour pressure; real solutions with attractions different from the pure liquids show positive or negative deviations and can form azeotropes that cannot be separated by simple distillation. Phase diagrams plot the regions where each phase is stable; at the triple point three phases coexist, and the Gibbs phase rule $F=C-P+2$ gives the number of independent intensive variables (degrees of freedom). The Clausius-Clapeyron equation relates vapour pressure to temperature.

Common misconception: the vapour above a binary mixture is richer in the *more volatile* component, so its composition differs from the liquid.

Example: benzene ($P^*=95$ kPa) and toluene ($P^*=28$ kPa) in a 50:50 mole mixture: $P=0.5(95)+0.5(28)=<<0.5*95+0.5*28:.1f>>$ kPa, with benzene fraction in vapour $\frac{47.5}{61.5}=<<47.5/61.5:.3f>>$. At the triple point of a pure substance $F=1-3+2=<<1-3+2>>$.""")
C(c,"kinetics-mechanisms-catalysis","UG","Reaction mechanisms, steady state and catalysis",["rate-determining step","steady state approximation","Michaelis-Menten","catalyst","अभिक्रिया क्रियाविधि"],
 [r"overall rate set by slowest step",r"steady state: $\frac{d[I]}{dt}\approx0$",r"$v=\frac{V_{max}[S]}{K_m+[S]}$",r"$k=Ae^{-E_a/RT}$"],
 r"""Most reactions occur through a sequence of elementary steps. Molecularity is the number of species in an elementary step and, unlike order, is always a whole number; the rate law of an elementary step follows its stoichiometry. The slowest step is rate-determining. For a reactive intermediate, the steady-state approximation sets its net rate of change to zero, which lets you derive the rate law. A catalyst provides an alternative path with lower activation energy, without being consumed. Enzymes follow Michaelis-Menten kinetics, whose rate saturates at high substrate concentration at $V_{max}$.

Common misconception: the overall reaction order cannot be read from the balanced equation; it must be found from experiment or the mechanism.

Example: if lowering the activation energy by 10 kJ/mol at 300 K, the rate rises by $e^{10000/(8.314\times300)}=<<math.exp(10000/(8.314*300)):.0f>>$ times. For an enzyme with $K_m=2$ mM at $[S]=2$ mM the rate is $\frac{V_{max}}{2}$.""")
C(c,"spectroscopy-ir-nmr","UG","Spectroscopy: IR, NMR and UV-visible",["infrared spectroscopy","NMR","chemical shift","Beer-Lambert law","स्पेक्ट्रोस्कोपी"],
 [r"$A=\varepsilon cl$",r"$E=h\nu=\frac{hc}{\lambda}$",r"$\delta=\frac{\nu-\nu_{ref}}{\nu_{ref}}\times10^6$ ppm",r"$n+1$ rule for splitting"],
 r"""Spectroscopy identifies molecules from how they absorb radiation. Infrared absorption occurs at frequencies matching bond vibrations: a strong band near $1700\ \text{cm}^{-1}$ signals a C=O group, and a broad band at $3300\ \text{cm}^{-1}$ an O-H. Proton NMR reports hydrogen environments by chemical shift, integration (ratio of hydrogens) and splitting (a signal with $n$ neighbouring hydrogens splits into $n+1$ peaks). UV-visible spectra relate to electronic transitions and concentration through the Beer-Lambert law. Combine techniques; no single spectrum fixes a structure.

Common misconception: equivalent hydrogens do not split each other; only non-equivalent neighbours do.

Example: absorbance 0.6 for a solution with $\varepsilon=12000$ L mol$^{-1}$cm$^{-1}$ in a 1 cm cell gives $c=\frac{0.6}{12000}=<<0.6/12000:.1e>>$ mol/L. Ethyl acetate CH$_3$CH$_2$OC(O)CH$_3$ shows a quartet (CH$_2$ next to 3 H, $3+1=4$) and a triplet.""")
c = "kb-che-organic"
C(c,"iupac-nomenclature","school","IUPAC nomenclature of organic compounds",["naming organic compounds","functional group","homologous series","IUPAC नामकरण"],
 [r"alkane $C_nH_{2n+2}$, alkene $C_nH_{2n}$, alkyne $C_nH_{2n-2}$",r"prefix: meth, eth, prop, but, pent, hex"],
 r"""To name a compound: find the longest carbon chain containing the principal functional group, number it so that the functional group gets the lowest number, name the substituents with locants in alphabetical order, and assemble as locants + substituents + parent + suffix. Priority of groups: carboxylic acid, aldehyde, ketone, alcohol, amine. Chain names: 1 meth, 2 eth, 3 prop, 4 but, 5 pent, 6 hex. A homologous series differs by $\text{CH}_2$ and shows regular trends in physical properties.

Common misconception: the longest chain is not always the horizontal one drawn; trace it through branches, and the chain with the functional group takes priority.

Example: $CH_3CH(OH)CH_3$ is propan-2-ol (3 carbons, OH on carbon 2). $CH_3CH(CH_3)CH_2COOH$ is 3-methylbutanoic acid. Ethene has $<<5>>$ sigma bonds (4 C-H and 1 C-C) and 1 pi bond; $C_6H_{14}$ has formula $C_nH_{2n+2}$ with $n=6$: $2\times6+2=<<2*6+2>>$ hydrogens.""")
C(c,"isomerism-stereochemistry","UG","Isomerism, chirality and R/S configuration",["structural isomers","geometric isomers","enantiomers","chiral centre","CIP rules","समावयवता","प्रतिबिम्ब रूपता"],
 [r"max stereoisomers $=2^n$ ($n$ stereocentres)",r"E/Z by CIP priority",r"$[\alpha]=\frac{\alpha_{obs}}{l\,c}$"],
 r"""Constitutional (structural) isomers have the same formula but different connectivity. Stereoisomers have the same connectivity but a different arrangement in space; geometric isomers (cis/trans or E/Z) arise from restricted rotation about a double bond or ring, and optical isomers (enantiomers) from chirality. A carbon bonded to four different groups is a stereocentre; its mirror-image form is non-superimposable. Assign R or S by ranking substituents by CIP priority (atomic number), pointing the lowest away and following the other three. Enantiomers have identical physical properties except that they rotate polarised light in opposite directions; a 50:50 mixture (racemic) is optically inactive. A molecule with an internal mirror plane (meso) is achiral despite stereocentres.

Common misconception: R and S labels do not tell the direction of optical rotation (+ or -).

Example: 2,3-dihydroxybutanedioic acid (tartaric acid) has 2 stereocentres, so up to $2^2=<<2**2>>$ stereoisomers, but meso-tartaric acid reduces the count to $<<3>>$. $C_4H_{10}$ has $<<2>>$ structural isomers.""")
C(c,"substitution-sn1-sn2","UG","Nucleophilic substitution: SN1 and SN2",["SN1","SN2","leaving group","Walden inversion","nucleophile","नाभिकस्नेही प्रतिस्थापन"],
 [r"SN2: rate $=k[RX][Nu]$",r"SN1: rate $=k[RX]$",r"SN2 reactivity: $CH_3>1^\circ>2^\circ\gg3^\circ$",r"SN1 reactivity: $3^\circ>2^\circ>1^\circ$"],
 r"""In SN2 the nucleophile attacks the carbon from the side opposite the leaving group in a single concerted step, giving inversion of configuration (Walden inversion) and second-order kinetics; it is fastest for methyl and primary substrates because bulky groups block the attack. SN1 is a two-step process: the leaving group departs to form a planar carbocation, then the nucleophile attacks from either face, giving racemisation and first-order kinetics; it favours tertiary substrates and polar protic solvents that stabilise ions. A good leaving group is a weak base (iodide is better than chloride), and polar aprotic solvents boost SN2.

Common misconception: SN1 does not always give a perfect 50:50 racemate; ion-pair effects often leave a slight excess of inversion.

Example: tert-butyl bromide in aqueous ethanol reacts by SN1: doubling $[Nu]$ leaves the rate unchanged, while for methyl bromide with hydroxide doubling either concentration multiplies the rate by $<<2>>$.""")
C(c,"elimination-e1-e2","UG","Elimination reactions: E1, E2 and Zaitsev's rule",["E2","E1","Zaitsev rule","dehydrohalogenation","विलोपन अभिक्रिया"],
 [r"E2: rate $=k[RX][B]$",r"Zaitsev: more substituted alkene",r"anti-periplanar H and leaving group"],
 r"""Elimination removes H and a leaving group from adjacent carbons to form a double bond. E2 is a one-step reaction with a strong base, second order, and requires the H and the leaving group to be anti-periplanar (on opposite sides, in the same plane). E1 goes through a carbocation, as in SN1, and competes with it, especially on heating. Zaitsev's rule predicts the major product is the more substituted (more stable) alkene, although a bulky base such as tert-butoxide gives the less substituted Hofmann product. Higher temperature and strong, bulky bases favour elimination over substitution.

Common misconception: "strong nucleophile" and "strong base" are different roles; the same reagent decides between substitution and elimination.

Example: 2-bromobutane with ethoxide gives mainly but-2-ene (the more substituted alkene, roughly 80%) rather than but-1-ene (roughly <<100-80>>%).""")
C(c,"alkene-addition","JEE-NEET","Electrophilic addition to alkenes",["Markovnikov rule","anti-Markovnikov","peroxide effect","hydration","इलेक्ट्रॉनस्नेही योग","मार्कोव्निकोव नियम"],
 [r"$C=C+HX\to$ Markovnikov product",r"$H_2O/H^+$: hydration",r"$HBr$ + peroxide: anti-Markovnikov"],
 r"""The pi bond of an alkene is electron-rich and attacks electrophiles. In addition of $HX$, the proton adds first to give the more stable carbocation; Markovnikov's rule states that hydrogen goes to the carbon that already has more hydrogens, so the halogen ends up on the more substituted carbon. Carbocations may rearrange by hydride or methyl shifts. With peroxides, HBr adds by a radical mechanism and the bromine goes to the less substituted carbon (anti-Markovnikov); this works only for HBr. Bromine adds to alkenes via a bromonium ion, giving anti addition, and decolourisation of bromine water is a test for unsaturation.

Common misconception: the peroxide effect is not observed with HCl or HI.

Example: propene + HBr gives 2-bromopropane (major), while propene + HBr in peroxide gives 1-bromopropane. Ethene ($C_2H_4$) reacting with $Br_2$ gives 1,2-dibromoethane with molar mass $2(12)+4(1)+2(79.9)=<<2*12+4*1+2*79.9:.1f>>$ g/mol.""")
C(c,"aromatic-substitution","JEE-NEET","Aromaticity and electrophilic aromatic substitution",["benzene","Huckel rule","nitration","directing groups","ortho para meta","एरोमैटिकता"],
 [r"Huckel: $4n+2$ pi electrons",r"$ArH+E^+\to ArE+H^+$",r"activators: ortho/para; deactivators (except halogens): meta"],
 r"""A compound is aromatic if it is cyclic, planar, fully conjugated and has $4n+2$ pi electrons (Huckel's rule); benzene has 6, so it is unusually stable and prefers substitution over addition. Electrophilic aromatic substitution proceeds in two steps: attack of the electrophile to give a resonance-stabilised arenium ion, then loss of $H^+$ to restore aromaticity. Typical reactions are nitration ($HNO_3/H_2SO_4$), halogenation, sulphonation and Friedel-Crafts alkylation and acylation. Activating groups ($-OH$, $-NH_2$, alkyl) direct to ortho and para; deactivating groups ($-NO_2$, $-CN$, $-COOH$) direct to meta, while halogens deactivate but direct ortho/para.

Common misconception: Friedel-Crafts reactions fail on strongly deactivated rings such as nitrobenzene.

Example: cyclobutadiene has 4 pi electrons ($4n$ with $n=1$) and is anti-aromatic; the cyclopentadienyl anion has $<<6>>$ pi electrons and is aromatic. Toluene nitration gives mainly ortho- and para-nitrotoluene.""")
C(c,"carbonyl-chemistry","JEE-NEET","Aldehydes and ketones: nucleophilic addition and aldol",["carbonyl group","aldol condensation","Cannizzaro reaction","Grignard reagent","एल्डिहाइड","कीटोन"],
 [r"$RCHO+HCN\to RCH(OH)CN$",r"aldol: $2CH_3CHO\to CH_3CH(OH)CH_2CHO$",r"Grignard: $RMgX+R'CHO\to R'CH(OH)R$"],
 r"""The carbonyl carbon is electrophilic, so aldehydes and ketones undergo nucleophilic addition; aldehydes are more reactive than ketones because they have less steric hindrance and less electron donation. Aldehydes with $\alpha$-hydrogens undergo aldol addition in base; heating gives the conjugated aldol condensation product. Aldehydes without $\alpha$-hydrogens (benzaldehyde, formaldehyde) undergo the Cannizzaro reaction in concentrated base: one molecule is oxidised and the other reduced. Tollens' and Fehling's tests distinguish aldehydes from ketones, and the iodoform test identifies methyl ketones and secondary alcohols of the type $CH_3CH(OH)R$.

Common misconception: ketones do not give Tollens' test, because they cannot be oxidised easily.

Example: acetaldehyde ($CH_3CHO$, molar mass $<<12*2+4+16:.0f>>$ g/mol) dimerises in dilute NaOH to 3-hydroxybutanal; that has molar mass $<<12*4+8+2*16:.0f>>$ g/mol, double the monomer, because the aldol addition is a dimerisation.""")
C(c,"amines-diazonium","JEE-NEET","Amines and diazonium salts",["basicity of amines","Hinsberg test","diazotisation","Sandmeyer reaction","ऐमीन","डाइऐज़ोनियम लवण"],
 [r"$ArNH_2+NaNO_2+HCl\xrightarrow{0-5^\circ C}ArN_2^+Cl^-$",r"Sandmeyer: $ArN_2^+\to ArCl/ArBr/ArCN$ (CuX)",r"basicity (aq): $2^\circ>3^\circ>1^\circ>NH_3$ for methyl amines"],
 r"""Amines are bases because the nitrogen lone pair accepts a proton. In water, alkyl groups donate electrons but also hinder solvation, so for methylamines the order is secondary > primary > tertiary > ammonia, while aromatic amines are much weaker because the lone pair is delocalised into the ring. The Hinsberg test separates primary, secondary and tertiary amines using benzenesulphonyl chloride. Primary aromatic amines react with nitrous acid at 0 to 5 degrees C to give diazonium salts, which are versatile intermediates: Sandmeyer reactions replace the diazonium group by Cl, Br or CN, and coupling with phenols or amines gives azo dyes.

Common misconception: aliphatic primary amines do not give stable diazonium salts; they decompose to alcohols and nitrogen.

Example: aniline ($pK_b=9.4$) is weaker than methylamine ($pK_b=3.4$) by $<<9.4-3.4:.1f>>$ pK units. Converting 93 g of aniline (1 mol) to the diazonium salt needs 1 mol $NaNO_2=<<23+14+32:.0f>>$ g.""")
C(c,"biomolecules","JEE-NEET","Biomolecules: carbohydrates, amino acids and proteins",["glucose","peptide bond","denaturation","zwitterion","isoelectric point","कार्बोहाइड्रेट","प्रोटीन","अमीनो अम्ल"],
 [r"$C_6H_{12}O_6$ glucose",r"peptide bond: $-CO-NH-$",r"$pI=\frac{pK_{a1}+pK_{a2}}2$",r"zwitterion at $pH=pI$"],
 r"""Carbohydrates are polyhydroxy aldehydes or ketones; glucose exists mostly as a ring (pyranose) formed by the aldehyde reacting with an OH group, giving alpha and beta anomers. Disaccharides join by a glycosidic bond (sucrose = glucose + fructose, a non-reducing sugar); starch, glycogen and cellulose are polymers of glucose. Amino acids have an amino and a carboxyl group and exist as zwitterions; they join by peptide bonds. Protein structure has four levels: primary (sequence), secondary (alpha helix, beta sheet via hydrogen bonds), tertiary (folding) and quaternary (subunits). Denaturation destroys the higher structures without breaking peptide bonds.

Common misconception: boiling an egg does not break the protein into amino acids; it unfolds and aggregates it.

Example: glycine ($pK_{a1}=2.34$, $pK_{a2}=9.60$) has isoelectric point $pI=\frac{2.34+9.60}{2}=<<(2.34+9.60)/2:.2f>>$. A tripeptide has $<<3-1>>$ peptide bonds, and glucose molar mass is $6(12)+12+6(16)=<<6*12+12+6*16:.0f>>$ g/mol.""")
C(c,"carbon-compounds-polymers","school","Carbon compounds, polymers and everyday chemistry",["carbon and its compounds","soaps and detergents","addition polymer","condensation polymer","कार्बन और उसके यौगिक","बहुलक"],
 [r"$n\,CH_2{=}CH_2\to(-CH_2-CH_2-)_n$",r"saponification: fat + NaOH $\to$ soap + glycerol",r"esterification: acid + alcohol $\rightleftharpoons$ ester + water"],
 r"""Carbon forms millions of compounds because of catenation (long chains and rings) and strong C-C bonds, and it forms four covalent bonds. Hydrocarbons burn to carbon dioxide and water; saturated ones have only single bonds and unsaturated ones have double or triple bonds. Soaps are sodium or potassium salts of long-chain fatty acids made by saponification; their hydrophobic tails dissolve in grease and their ionic heads in water, forming micelles. Polymers are long molecules built from repeating units: addition polymers (polythene, PVC) form from alkenes, while condensation polymers (nylon, polyester) release a small molecule such as water.

Common misconception: detergents do not "dissolve" dirt; they surround it with micelles so water can carry it away.

Example: polythene with 1000 ethene units has mass $1000\times28=<<1000*28>>$ u. Burning 16 g of methane ($CH_4$, 16 g/mol) gives $<<16/16:.0f>>$ mol of $CO_2$, i.e. $<<16/16*44:.0f>>$ g.""")
c = "kb-che-inorganic"
C(c,"s-p-block","JEE-NEET","s-block and p-block elements",["alkali metals","alkaline earth metals","halogens","noble gases","inert pair effect","s ब्लॉक","p ब्लॉक"],
 [r"diagonal relationship: Li-Mg, Be-Al, B-Si",r"inert pair effect: $Tl^+,Pb^{2+}$ stable",r"oxoacid strength: $HClO_4>HClO_3>HClO_2>HClO$"],
 r"""Group 1 and 2 metals are strongly electropositive, with reactivity increasing down the group; they are stored under oil (sodium) because they react with water and air. Lithium resembles magnesium (diagonal relationship). In the p-block, going down a group the lower oxidation state becomes more stable (the inert pair effect): thallium(I) and lead(II) are common. Halogens are strong oxidising agents; fluorine is the strongest. Noble gases form few compounds ($XeF_2$, $XeF_4$, $XeF_6$). The acidity of oxoacids of one element rises with the number of oxygen atoms and the oxidation state, as in perchloric acid being the strongest of the chlorine oxoacids.

Common misconception: lithium is the strongest reducing agent in water (by electrode potential) even though sodium is more reactive towards water; hydration energy explains it.

Example: in $XeF_2$ xenon has 8 valence electrons, 2 used in bonds, leaving $<<(8-2)//2>>$ lone pairs, so the steric number is $2+3=<<2+3>>$ and the shape is linear; $XeF_4$ (4 bond pairs, 2 lone pairs) is square planar.""")
C(c,"d-block-transition","JEE-NEET","d-block elements and their properties",["transition metals","variable oxidation states","lanthanoid contraction","KMnO4","संक्रमण तत्व","d ब्लॉक"],
 [r"spin-only moment $\mu=\sqrt{n(n+2)}$ BM",r"$KMnO_4$ in acid: $MnO_4^-+8H^++5e^-\to Mn^{2+}+4H_2O$",r"lanthanoid contraction"],
 r"""Transition elements have partly filled d subshells. They show variable oxidation states because $ns$ and $(n-1)d$ electrons have similar energies, form coloured ions through d-d transitions, are often paramagnetic and good catalysts, and form alloys and complexes. The lanthanoid contraction (poor shielding by 4f electrons) makes the second and third row elements (for example Zr and Hf) almost the same size. Potassium permanganate is a strong oxidiser, giving $Mn^{2+}$ in acid (purple to colourless), $MnO_2$ in neutral solution and manganate in strong base.

Common misconception: zinc is a d-block element but not a transition element, since $Zn^{2+}$ is $d^{10}$ with no partly filled d level.

Example: $Fe^{3+}$ is $d^5$ with 5 unpaired electrons, so $\mu=\sqrt{5\times7}=<<(5*7)**0.5:.2f>>$ BM. For $Cr^{3+}$ ($d^3$): $\mu=\sqrt{3\times5}=<<(3*5)**0.5:.2f>>$ BM.""")
C(c,"metallurgy","school","Metallurgy and extraction of metals",["ore","roasting","calcination","electrolytic refining","reactivity series","धातुकर्म","अयस्क"],
 [r"$2ZnS+3O_2\to2ZnO+2SO_2$ (roasting)",r"$ZnO+C\to Zn+CO$",r"Fe: $Fe_2O_3+3CO\to2Fe+3CO_2$"],
 r"""Metals are extracted from ores in three broad steps: concentration of the ore, conversion to a metal oxide (roasting for sulphides in air, calcination for carbonates and hydroxides in limited air), and reduction. The method depends on position in the reactivity series: very reactive metals (sodium, aluminium) need electrolysis of the molten compound; moderately reactive ones (zinc, iron) are reduced by carbon or carbon monoxide; unreactive metals (silver, gold) occur free or in simple compounds. The Ellingham diagram shows which reducing agent works at a given temperature. Impure metal is purified by electrolytic refining with the impure metal as anode.

Common misconception: roasting and calcination are different; roasting needs excess air and usually applies to sulphide ores.

Example: reducing 160 kg of $Fe_2O_3$ (160 g/mol, 1 kmol) gives $<<2*55.85:.1f>>$ kg of iron. In the blast furnace carbon monoxide is the reducing agent at the upper part and carbon at the hot lower part.""")
C(c,"acids-bases-salts-school","school","Acids, bases and salts in everyday life",["indicators","neutralisation","baking soda","bleaching powder","plaster of Paris","अम्ल क्षार लवण"],
 [r"acid + base $\to$ salt + water",r"$NaHCO_3$ + acid $\to$ salt + $H_2O$ + $CO_2$",r"$CaSO_4\cdot\tfrac12H_2O$ (plaster of Paris)"],
 r"""Acids turn blue litmus red, taste sour and release hydrogen with active metals; bases feel soapy and turn red litmus blue. A strong acid or base ionises fully in water. Neutralisation produces a salt and water; the pH of a salt solution depends on its parent acid and base (a salt of a strong acid and a weak base is acidic). Common compounds: baking soda (sodium hydrogencarbonate) for antacids and baking, washing soda ($Na_2CO_3\cdot10H_2O$), bleaching powder for disinfecting water, and plaster of Paris which sets by taking up water to form gypsum. Never add water to concentrated acid; add acid slowly to water.

Common misconception: a salt is not always neutral; it depends on which acid and base made it.

Example: 20 mL of 0.1 M HCl needs $<<20*0.1/0.1:.0f>>$ mL of 0.1 M NaOH to neutralise. Baking soda ($84$ g/mol) releases 1 mol $CO_2$ per mole, so 8.4 g releases $<<8.4/84:.1f>>$ mol, about $<<8.4/84*24:.1f>>$ L of gas at room temperature.""")

if __name__ == "__main__":
    from common import NOTES; print(len(NOTES))
