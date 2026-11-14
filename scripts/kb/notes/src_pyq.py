"""Original expert notes for topics that previous-year JEE/NEET questions test but the first notes did not cover
(found by comparing the imported PYQ topics with the note titles). Written for this project; unreviewed by a subject expert.
Format as in common.n: n(cluster, slug, level, title, aliases, formulas, body, subject)."""
from common import n

L = "JEE-NEET"

# ---------------------------------------------------------------- physics
n("kb-phy-modern", "communication-systems", L, "Communication systems: modulation and bandwidth",
  ["amplitude modulation", "AM", "carrier wave", "sidebands", "line of sight", "संचार प्रणाली", "आयाम मॉडुलन"],
  [r"$m=\frac{A_m}{A_c}$", r"$f_c\pm f_m$", r"$\text{AM bandwidth}=2f_m$", r"$d=\sqrt{2Rh}$", r"$P_t=P_c\left(1+\frac{m^2}{2}\right)$"],
  r"""A message signal (audio, low frequency) is too weak and too long-wavelength to radiate, so it rides on a high-frequency carrier. In amplitude modulation the carrier amplitude follows the message; the modulation index is $m=A_m/A_c$ and must stay at or below 1, otherwise the signal is over-modulated and distorted. The modulated wave contains the carrier $f_c$ and two sidebands $f_c\pm f_m$, so the bandwidth is $2f_m$, twice the highest message frequency. Total power is $P_t=P_c(1+m^2/2)$. Space-wave (line-of-sight) communication is limited by the horizon: an antenna of height $h$ reaches $d=\sqrt{2Rh}$, and two antennas reach $\sqrt{2Rh_T}+\sqrt{2Rh_R}$. Ground waves suit low frequencies, sky waves (reflected by the ionosphere) suit about 3-30 MHz, and TV and satellite links use space waves.

Common misconception: the bandwidth depends on the carrier frequency. It does not; it depends only on the message bandwidth.

Example: a TV tower is 80 m tall and $R=6.4\times10^6$ m, so $d=\sqrt{2\times6.4\times10^6\times80}\approx32$ km.""",
  "physics")

n("kb-phy-em", "potentiometer-meter-bridge-galvanometer", L, "Potentiometer, meter bridge and galvanometer conversions",
  ["potentiometer", "meter bridge", "ammeter shunt", "voltmeter series resistance", "null point", "विभवमापी", "मीटर सेतु"],
  [r"$\frac RS=\frac{l}{100-l}$", r"$\frac{E_1}{E_2}=\frac{l_1}{l_2}$", r"$r=R\left(\frac{l_1}{l_2}-1\right)$", r"$S=\frac{I_gG}{I-I_g}$", r"$R_s=\frac V{I_g}-G$"],
  r"""A meter bridge is a Wheatstone bridge on a 100 cm wire: at the null point $\frac RS=\frac{l}{100-l}$, where $l$ is measured from the end next to $R$. A potentiometer has a long uniform wire carrying a steady driver current, so the potential drop per unit length is constant. At the balance (null) point no current flows through the cell being tested, so it measures the true emf, unlike a voltmeter that draws current. Comparing emfs: $E_1/E_2=l_1/l_2$. For internal resistance, balance with the cell open ($l_1$) and then closed across $R$ ($l_2$): $r=R\left(\frac{l_1}{l_2}-1\right)$. A galvanometer (resistance $G$, full-scale current $I_g$) becomes an ammeter with a small shunt in parallel, $S=\frac{I_gG}{I-I_g}$, and a voltmeter with a large resistance in series, $R_s=\frac V{I_g}-G$.

Common misconception: an ammeter has a high resistance. It must be low (connected in series) and a voltmeter high (connected in parallel).

Example: $G=100\ \Omega$, $I_g=1$ mA. For 0-1 A, $S=\frac{0.001\times100}{0.999}\approx0.1\ \Omega$; for 0-10 V, $R_s=\frac{10}{0.001}-100=9900\ \Omega$.""",
  "physics")

n("kb-phy-waves-thermo", "thermal-expansion-cooling-radiation", L, "Thermal expansion, Newton's law of cooling and blackbody radiation",
  ["linear expansion", "Newton's law of cooling", "Stefan-Boltzmann law", "Wien's displacement law", "blackbody", "ऊष्मीय प्रसार", "न्यूटन का शीतलन नियम", "स्टीफन का नियम"],
  [r"$\Delta L=L\alpha\Delta T$", r"$\gamma=3\alpha,\ \beta=2\alpha$", r"$\frac{dT}{dt}=-k(T-T_0)$", r"$P=\sigma AeT^4$", r"$\lambda_mT=2.9\times10^{-3}\ \text{m K}$"],
  r"""Solids expand by $\Delta L=L\alpha\Delta T$; area expansion is $\beta=2\alpha$ and volume expansion $\gamma=3\alpha$. A heated hole expands as if it were made of the same material, and a bimetallic strip bends towards the metal with the smaller $\alpha$. Water is densest at 4 degrees C. Newton's law of cooling says the rate of heat loss is proportional to the temperature excess over the surroundings, $\frac{dT}{dt}=-k(T-T_0)$, so the temperature decays exponentially and the law holds only for small differences. A body radiates power $P=\sigma AeT^4$ ($\sigma=5.67\times10^{-8}$ W m$^{-2}$ K$^{-4}$) and a hot body also absorbs from its surroundings, so the net loss is $\sigma Ae(T^4-T_0^4)$. Wien's law fixes the wavelength of peak emission, $\lambda_mT=b$, so hotter bodies look bluer.

Common misconception: using Celsius in $T^4$ or in Wien's law. Both need kelvin; only temperature differences may stay in Celsius.

Example: the Sun's spectrum peaks near 500 nm, so $T=\frac{2.9\times10^{-3}}{5\times10^{-7}}=5800$ K. Doubling the temperature of a body multiplies its radiated power by $2^4=16$.""",
  "physics")

n("kb-phy-waves-thermo", "standing-waves-strings-pipes", L, "Standing waves in strings and organ pipes",
  ["harmonics", "overtone", "closed organ pipe", "open organ pipe", "sonometer", "end correction", "तनी हुई डोरी", "आर्गन पाइप", "अनुनाद"],
  [r"$f_n=\frac n{2L}\sqrt{\frac T\mu}$", r"$f_{\text{closed}}=\frac{(2n-1)v}{4L}$", r"$f_{\text{open}}=\frac{nv}{2L}$", r"$e\approx0.6r$"],
  r"""A string fixed at both ends has nodes at the ends and supports $f_n=\frac{n}{2L}\sqrt{T/\mu}$ with $n=1,2,3,\dots$ (all harmonics), where $\mu$ is the mass per unit length. An open pipe has antinodes at both ends and gives all harmonics, $f_n=\frac{nv}{2L}$. A pipe closed at one end has a node at the closed end and an antinode at the open end, so only odd harmonics occur, $f=\frac{(2n-1)v}{4L}$, and its fundamental is half that of an open pipe of equal length. Real pipes behave as if longer by an end correction of about $0.6r$ at each open end. In a sonometer wire, $f\propto\frac1L$, $f\propto\sqrt T$ and $f\propto\frac1{\sqrt\mu}$, which are the three laws of vibrating strings. Resonance happens when a driving frequency matches one of these natural frequencies.

Common misconception: the closed pipe has the harmonics $2f_1,3f_1$ too. It has only $f_1,3f_1,5f_1$.

Example: for $L=0.5$ m and $v=340$ m/s the open pipe's fundamental is $340$ Hz; the closed pipe gives $170$, $510$ and $850$ Hz.""",
  "physics")

# ---------------------------------------------------------------- chemistry
n("kb-che-organic", "alcohols-phenols-ethers", L, "Alcohols, phenols and ethers",
  ["Lucas test", "Williamson synthesis", "Reimer-Tiemann", "acidity of phenol", "dehydration of alcohols", "ऐल्कोहॉल", "फीनॉल", "ईथर"],
  [r"$R\text{-ONa}+R'X\to R\text{-O-}R'$", r"$\text{ROH}\xrightarrow{443\,K}\text{alkene}$", r"$\text{ROH}\xrightarrow{413\,K}\text{ether}$"],
  r"""Alcohols are classified as primary, secondary or tertiary by the carbon carrying OH. In the Lucas test (ZnCl$_2$/conc. HCl) tertiary alcohols turn cloudy at once, secondary in about 5 minutes and primary only on heating. Conc. H$_2$SO$_4$ dehydrates ethanol to ethene at 443 K but gives diethyl ether at 413 K. PCC stops oxidation of a primary alcohol at the aldehyde; strong oxidants give the acid. Phenol is more acidic than alcohols (about pK$_a$ 10 against 16) because the phenoxide ion is stabilised by resonance, and electron-withdrawing groups such as $-\text{NO}_2$ raise acidity further; phenol still does not liberate CO$_2$ from NaHCO$_3$. Phenol with bromine water gives 2,4,6-tribromophenol (white precipitate); with CHCl$_3$/NaOH it gives salicylaldehyde (Reimer-Tiemann); CO$_2$/NaOH then acid gives salicylic acid (Kolbe). Ethers form by the Williamson synthesis, which needs a primary alkyl halide, otherwise elimination competes.

Common misconception: tertiary alkyl halides work in the Williamson synthesis. They eliminate to alkenes.

Example: to make methyl tert-butyl ether, use sodium tert-butoxide with methyl iodide, not sodium methoxide with tert-butyl chloride.""",
  "chemistry")

n("kb-che-organic", "carboxylic-acids-derivatives", L, "Carboxylic acids and their derivatives",
  ["Hell-Volhard-Zelinsky", "esterification", "acyl chloride", "acidity of carboxylic acids", "decarboxylation", "कार्बोक्सिलिक अम्ल", "एस्टरीकरण"],
  [r"$\text{RCOCl}>(\text{RCO})_2\text{O}>\text{RCOOR}'>\text{RCONH}_2$", r"$\text{RCH}_2\text{COOH}\xrightarrow{X_2,\ P}\text{RCHXCOOH}$"],
  r"""Carboxylic acids are acidic because the carboxylate ion is stabilised by resonance between two equivalent oxygens. Electron-withdrawing groups near the carboxyl group increase acidity and electron-donating groups decrease it, so the order is HCOOH > CH$_3$COOH, and ClCH$_2$COOH (pK$_a$ 2.86) is far stronger than CH$_3$COOH (4.76). Acids dissolve in NaHCO$_3$ with CO$_2$ effervescence, which separates them from phenols. Fischer esterification (acid + alcohol, H$^+$ catalyst) is reversible. The Hell-Volhard-Zelinsky reaction (X$_2$/red P) puts a halogen on the alpha carbon. Heating the sodium salt with soda lime removes CO$_2$ to give an alkane with one carbon fewer. LiAlH$_4$ reduces acids to primary alcohols, but NaBH$_4$ does not. Reactivity towards nucleophilic acyl substitution falls in the order acyl chloride > anhydride > ester > amide, and a more reactive derivative can be converted into a less reactive one but not the reverse.

Common misconception: the carbonyl carbon of an acid undergoes addition like an aldehyde. It undergoes substitution because the OH or other group can leave.

Example: ethanoic acid with ethanol and a little conc. H$_2$SO$_4$ gives ethyl ethanoate; removing water drives the equilibrium to the ester.""",
  "chemistry")

n("kb-che-organic", "haloalkanes-haloarenes", L, "Haloalkanes and haloarenes",
  ["alkyl halide", "aryl halide", "Finkelstein reaction", "Swarts reaction", "Sandmeyer reaction", "Wurtz-Fittig", "हैलोऐल्केन", "हैलोऐरीन"],
  [r"$R\text{-I}>R\text{-Br}>R\text{-Cl}>R\text{-F}\ (\text{reactivity})$", r"$\text{R-X}+\text{NaI}\xrightarrow{\text{acetone}}\text{R-I}$"],
  r"""In haloalkanes the C-X bond strength falls from C-F to C-I, so reactivity in substitution rises in the opposite order, R-I > R-Br > R-Cl > R-F. Preparations: free-radical halogenation of alkanes, addition of HX to alkenes, and ROH with SOCl$_2$ (best, as the by-products are gases). Halogen exchange: the Finkelstein reaction (NaI in dry acetone, NaCl/NaBr precipitate) gives iodides and the Swarts reaction (AgF, Hg$_2$F$_2$ or SbF$_3$) gives fluorides. Aryl halides resist nucleophilic substitution because the C-X bond has partial double-bond character (resonance) and the carbon is sp$^2$; a nitro group ortho or para to the halogen makes it react. Sandmeyer (CuCl or CuBr) and Gattermann reactions turn diazonium salts into aryl halides, while Wurtz, Fittig and Wurtz-Fittig reactions couple halides with sodium. Haloarenes undergo electrophilic substitution at the ortho and para positions even though the halogen deactivates the ring.

Common misconception: C-F is the most reactive because fluorine is the most electronegative. Its bond is the strongest, so it is the least reactive.

Example: chlorobenzene needs 623 K and 300 atm with NaOH to give phenol, but 2,4-dinitrochlorobenzene reacts at 368 K.""",
  "chemistry")

n("kb-che-physical", "surface-chemistry", L, "Surface chemistry: adsorption, catalysis and colloids",
  ["adsorption isotherm", "Freundlich", "physisorption", "chemisorption", "colloid", "Tyndall effect", "Hardy-Schulze rule", "पृष्ठ रसायन", "अधिशोषण", "कोलॉइड"],
  [r"$\frac xm=kP^{1/n}$", r"$\log\frac xm=\log k+\frac1n\log P$", r"Hardy-Schulze: $\text{Al}^{3+}>\text{Ba}^{2+}>\text{Na}^+$"],
  r"""Adsorption is the accumulation of a substance on a surface; absorption is uniform uptake throughout the bulk. Physisorption (van der Waals forces, low enthalpy, reversible, multilayer, decreases as temperature rises) differs from chemisorption (chemical bonds, high enthalpy, irreversible, monolayer, needs activation energy). Freundlich's isotherm $\frac xm=kP^{1/n}$ is a straight line of slope $1/n$ on a log-log plot. Catalysts alter rate by a different pathway; enzymes are highly specific. A colloid has particles of 1-1000 nm; it shows the Tyndall effect (light scattering) and Brownian motion, and its particles carry a charge. The Hardy-Schulze rule says the coagulating power of an ion of opposite charge rises with its charge, so $\text{Al}^{3+}$ coagulates a negative sol (such as As$_2$S$_3$) better than $\text{Na}^+$. The gold number measures the protective power of a lyophilic colloid. Dialysis purifies sols, and emulsions can be oil-in-water or water-in-oil.

Common misconception: physisorption and chemisorption both increase steadily with temperature. Physisorption decreases; chemisorption first rises, then falls.

Example: if a plot of $\log(x/m)$ against $\log P$ has slope $0.5$ then $1/n=0.5$, so $n=2$.""",
  "chemistry")

n("kb-che-inorganic", "qualitative-salt-analysis", L, "Qualitative salt analysis: tests for ions",
  ["salt analysis", "flame test", "brown ring test", "group reagent", "cation groups", "लवण विश्लेषण", "ज्वाला परीक्षण"],
  [r"Group I: $\text{HCl}$; II: $\text{H}_2\text{S}/\text{HCl}$; III: $\text{NH}_4\text{OH}/\text{NH}_4\text{Cl}$", r"Group IV: $\text{H}_2\text{S}/\text{NH}_4\text{OH}$; V: $(\text{NH}_4)_2\text{CO}_3$"],
  r"""Cations are separated by group reagents in a fixed order: Group I ($\text{Pb}^{2+}$, $\text{Ag}^+$, $\text{Hg}_2^{2+}$) as chlorides with dilute HCl; Group II ($\text{Cu}^{2+}$, $\text{Cd}^{2+}$, $\text{Bi}^{3+}$, $\text{As}^{3+}$) with H$_2$S in acid; Group III ($\text{Fe}^{3+}$, $\text{Al}^{3+}$, $\text{Cr}^{3+}$) as hydroxides with NH$_4$Cl and NH$_4$OH; Group IV ($\text{Zn}^{2+}$, $\text{Mn}^{2+}$, $\text{Co}^{2+}$, $\text{Ni}^{2+}$) with H$_2$S in basic medium; Group V ($\text{Ca}^{2+}$, $\text{Sr}^{2+}$, $\text{Ba}^{2+}$) with (NH$_4$)$_2$CO$_3$; $\text{NH}_4^+$ (zero group) gives ammonia with NaOH and a brown precipitate with Nessler's reagent. Flame colours: Na golden yellow, K lilac, Ca brick red, Sr crimson, Ba apple green, Cu blue-green. Anions: carbonate gives CO$_2$ that turns lime water milky; sulphide gives H$_2$S that blackens lead acetate paper; Cl$^-$ gives a white curdy AgCl soluble in NH$_3$; Br$^-$ a pale yellow and I$^-$ a yellow precipitate; sulphate gives white BaSO$_4$ insoluble in HCl; nitrate gives the brown ring ($[\text{Fe}(\text{H}_2\text{O})_5\text{NO}]^{2+}$) with FeSO$_4$ and conc. H$_2$SO$_4$.

Common misconception: the order of groups can be changed. A later group reagent would precipitate ions of earlier groups too, so the order is fixed by the solubility products.

Example: a white precipitate with HCl that dissolves in hot water and gives a yellow precipitate with KI points to $\text{Pb}^{2+}$.""",
  "chemistry")

n("kb-che-physical", "equivalent-concept-titrations", L, "Equivalent concept, n-factor and titrations",
  ["n-factor", "normality", "equivalent weight", "redox titration", "milliequivalents", "तुल्यांक", "नॉर्मलता", "अनुमापन"],
  [r"$E=\frac Mn$", r"$N=M\times n$", r"$\text{meq}_1=\text{meq}_2:\ N_1V_1=N_2V_2$"],
  r"""The equivalent concept avoids writing the balanced equation. The n-factor of a species is the number of electrons it gains or loses per formula unit in a redox reaction, or the number of $\text{H}^+$ or $\text{OH}^-$ per formula unit in an acid-base reaction. Equivalent weight is $E=M/n$, normality $N=M\times n$, and at the end point the equivalents (or milliequivalents, $N\times V$ in mL) of the two reactants are equal. Useful n-factors: $\text{KMnO}_4$ is 5 in acid ($\text{Mn}^{7+}\to\text{Mn}^{2+}$), 3 in neutral and 1 in basic medium; $\text{K}_2\text{Cr}_2\text{O}_7$ is 6; $\text{Fe}^{2+}\to\text{Fe}^{3+}$ is 1; oxalic acid as a reductant is 2 ($\text{C}_2\text{O}_4^{2-}\to2\text{CO}_2$); $\text{H}_2\text{SO}_4$ as an acid is 2. For a mixture, add the milliequivalents of each component. Back titrations and double titrations (phenolphthalein then methyl orange for carbonate and bicarbonate) use the same idea.

Common misconception: normality is a fixed property of a solution. It depends on the reaction through n, while molarity does not.

Example: 20 mL of 0.1 M $\text{KMnO}_4$ in acid takes $0.1\times20\times5=10$ meq. It oxidises $\text{Fe}^{2+}$ (n = 1) in $\frac{10}{0.1}=100$ mL of 0.1 M $\text{FeSO}_4$.""",
  "chemistry")

n("kb-che-organic", "hydrocarbons-alkanes-alkynes", L, "Hydrocarbons: alkanes, free-radical halogenation and alkynes",
  ["free radical substitution", "selectivity of bromination", "alkyne acidity", "Lindlar catalyst", "Kolbe electrolysis", "हाइड्रोकार्बन", "ऐल्केन", "ऐल्काइन"],
  [r"$\text{R-H}+X_2\xrightarrow{h\nu}\text{R-X}+HX$", r"$\text{HC}\equiv\text{CH}\xrightarrow{HgSO_4/H_2SO_4}\text{CH}_3\text{CHO}$"],
  r"""Alkanes react by free-radical chain halogenation: initiation (X$_2\to2X\cdot$ by light), propagation (X$\cdot$ takes an H, the alkyl radical takes X from X$_2$) and termination (radicals combine). The more stable the radical (3° > 2° > 1°), the faster the H is replaced. Chlorine is unselective (relative rates per hydrogen about 5 : 3.8 : 1 for 3°, 2°, 1°), whereas bromine is highly selective (about 1600 : 82 : 1). Wurtz coupling and Kolbe electrolysis of carboxylate salts make higher alkanes. Terminal alkynes are acidic (pK$_a$ about 25, the C-H bond is sp hybridised) and react with NaNH$_2$ or ammoniacal AgNO$_3$ and Cu$_2$Cl$_2$ to give metal acetylides, which distinguishes them from alkenes and from internal alkynes. Hydration with dilute H$_2$SO$_4$ and HgSO$_4$ gives a ketone (acetylene gives acetaldehyde). H$_2$ with Lindlar's catalyst gives the cis alkene, and Na in liquid NH$_3$ gives the trans alkene.

Common misconception: chlorination of propane gives mostly the product of the most stable radical. The statistical factor of six primary hydrogens matters too.

Example: the products from propane and Cl$_2$ are in the ratio $6\times1:2\times3.8=6:7.6$, that is about 44% 1-chloropropane and 56% 2-chloropropane.""",
  "chemistry")

n("kb-che-organic", "named-organic-reactions", L, "Named reactions in organic chemistry: reagents and results",
  ["Clemmensen", "Wolff-Kishner", "Rosenmund", "Etard", "Stephen reaction", "Gattermann-Koch", "Hofmann bromamide", "Gabriel phthalimide", "carbylamine", "नामित अभिक्रियाएँ"],
  [r"Clemmensen: $\text{Zn-Hg/HCl}$", r"Wolff-Kishner: $\text{N}_2\text{H}_4/\text{KOH}$", r"Hofmann: $\text{RCONH}_2+\text{Br}_2/\text{NaOH}\to\text{RNH}_2$"],
  r"""Learn each name with its reagent and the change it makes. Reductions of $\text{C=O}$ to $\text{CH}_2$: Clemmensen (Zn-Hg/conc. HCl, acidic) and Wolff-Kishner (hydrazine, KOH, heat, basic); pick by which group in the molecule survives. Rosenmund (H$_2$, Pd-BaSO$_4$) turns an acyl chloride into an aldehyde; Stephen (SnCl$_2$/HCl, then water) turns a nitrile into an aldehyde; Etard (CrO$_2$Cl$_2$) oxidises toluene to benzaldehyde; Gattermann-Koch (CO, HCl, AlCl$_3$) formylates benzene. Aldol (dilute base, aldehydes with alpha hydrogen) and Cannizzaro (conc. base, aldehydes with no alpha hydrogen, one molecule is oxidised and another reduced) are opposite in this respect. Amine chemistry: Hofmann bromamide (amide to a primary amine with one carbon fewer), Gabriel phthalimide (pure primary amines from alkyl halides, fails for aryl halides) and carbylamine (primary amine + CHCl$_3$ + KOH gives a foul isocyanide, a test for primary amines). Others: Sandmeyer, Kolbe, Reimer-Tiemann, Wurtz, Friedel-Crafts, Williamson, Finkelstein and Swarts.

Common misconception: Hofmann bromamide keeps the carbon count. The carbonyl carbon is lost as carbonate.

Example: $\text{CH}_3\text{CONH}_2\to\text{CH}_3\text{NH}_2$ (two carbons in the amide, one in the amine).""",
  "chemistry")

n("kb-che-inorganic", "hydrogen-water-hydrogen-peroxide", L, "Hydrogen, hardness of water and hydrogen peroxide",
  ["hard water", "Calgon", "Clark's method", "heavy water", "volume strength", "H2O2", "कठोर जल", "हाइड्रोजन परॉक्साइड"],
  [r"$2\text{H}_2\text{O}_2\to2\text{H}_2\text{O}+\text{O}_2$", r"$\text{volume strength}=11.2\times M$"],
  r"""Hydrogen has three isotopes: protium, deuterium (D) and tritium (T, radioactive). Heavy water D$_2$O is used as a moderator in nuclear reactors. Temporary hardness of water is due to bicarbonates of calcium and magnesium and is removed by boiling or by Clark's method (adding lime); permanent hardness is due to chlorides and sulphates and is removed by washing soda, by Calgon (sodium hexametaphosphate, which sequesters Ca$^{2+}$ and Mg$^{2+}$ as soluble complexes) or by ion-exchange resins. Hydrogen peroxide has an open-book structure with a dihedral angle of about 111.5 degrees in the gas phase, is a weak acid, and acts as an oxidising agent in acidic and basic medium and as a reducing agent towards strong oxidants such as acidified KMnO$_4$. It decomposes on standing, so it is stored in dark plastic bottles with a stabiliser. Its strength is quoted as volume strength: the volume of O$_2$ at STP released by 1 mL.

Common misconception: 10-volume H$_2$O$_2$ means 10% by mass. It means 1 mL gives 10 mL of O$_2$ at STP.

Example: $2\times34=68$ g of H$_2$O$_2$ gives 22.4 L of O$_2$, so 10 L per litre needs $\frac{68\times10}{22.4}\approx30.4$ g, about 3% w/v.""",
  "chemistry")

# ---------------------------------------------------------------- biology
n("kb-bio-plant-eco", "plant-kingdom", L, "Plant kingdom: algae, bryophytes, pteridophytes and seed plants",
  ["algae", "bryophytes", "pteridophytes", "gymnosperms", "angiosperms", "alternation of generations", "haplontic", "पादप जगत", "शैवाल"],
  [r"haplontic: zygote meiosis", r"diplontic: gametic meiosis", r"haplo-diplontic: sporic meiosis"],
  r"""Algae are chlorophyll-bearing thalloid plants: green algae (Chlorophyceae, chlorophyll a and b, store starch, cell wall of cellulose, such as Chlamydomonas, Spirogyra), brown algae (Phaeophyceae, fucoxanthin, store laminarin and mannitol, such as Laminaria, Fucus) and red algae (Rhodophyceae, phycoerythrin, floridean starch, such as Gelidium, Polysiphonia). Bryophytes (liverworts and mosses) have a dominant gametophyte, and the sporophyte depends on it. Pteridophytes have a dominant, independent sporophyte with vascular tissue but no seeds; Selaginella and Salvinia are heterosporous. Gymnosperms (Pinus, Cycas) bear naked ovules and are mostly heterosporous; angiosperms enclose seeds in fruits and have double fertilisation. Life cycles: haplontic (only the zygote is diploid, as in Spirogyra), diplontic (the plant body is diploid, as in Fucus and seed plants) and haplo-diplontic (both are multicellular, as in bryophytes and pteridophytes, and kelps).

Common misconception: in ferns the gametophyte is the dominant plant. The visible fern is the sporophyte, and the small free-living prothallus is the gametophyte.

Example: moss - haploid leafy gametophyte, the capsule on a seta is the sporophyte (dependent), spores germinate into protonema.""",
  "biology")

n("kb-bio-plant-eco", "animal-kingdom", L, "Animal kingdom: classification of phyla and vertebrate classes",
  ["Porifera", "Cnidaria", "Platyhelminthes", "Aschelminthes", "Annelida", "Arthropoda", "Mollusca", "Echinodermata", "Chordata", "जंतु जगत"],
  [r"$\text{Diploblastic}:\ \text{Cnidaria},\ \text{Ctenophora}$", r"$\text{Acoelomate}:\ \text{Platyhelminthes};\ \text{pseudocoelomate}:\ \text{Aschelminthes}$"],
  r"""Animals are classified by levels of organisation, symmetry (radial or bilateral), germ layers (diploblastic or triploblastic), coelom (acoelomate, pseudocoelomate, coelomate) and segmentation. Porifera (sponges) have a cellular level, canal system, spicules and choanocytes. Cnidaria are diploblastic and radially symmetrical with cnidoblasts, polyp and medusa forms. Platyhelminthes are acoelomate flatworms with flame cells; Aschelminthes (roundworms) are pseudocoelomate; Annelida are metamerically segmented coelomates with nephridia; Arthropoda form the largest phylum, with jointed legs, chitinous exoskeleton and open circulation. Mollusca have a soft body with mantle, shell and radula; Echinodermata have a water-vascular system and are radial as adults but bilateral as larvae. Chordates have a notochord, dorsal hollow nerve cord and pharyngeal gill slits. Vertebrate classes: Cyclostomata (jawless), Chondrichthyes (cartilaginous, placoid scales), Osteichthyes (bony fish), Amphibia, Reptilia, Aves and Mammalia.

Common misconception: all worms are the same grade of body plan. Flatworms are acoelomate, roundworms pseudocoelomate and annelids truly coelomate.

Example: a marine animal with radial symmetry, tube feet and a water-vascular system belongs to Echinodermata (starfish), not Cnidaria.""",
  "biology")

n("kb-bio-plant-eco", "morphology-flowering-plants", L, "Morphology of flowering plants: root, stem, leaf and flower",
  ["tap root", "adventitious root", "phyllotaxy", "placentation", "aestivation", "inflorescence", "पुष्पी पादपों की आकारिकी"],
  [r"axile: lemon, tomato", r"parietal: mustard", r"free central: Dianthus", r"marginal: pea"],
  r"""Roots are tap (dicots), fibrous (monocots) or adventitious (arising from parts other than the radicle, such as grass and the banyan's prop roots); modifications include storage (carrot, turnip, sweet potato), prop and stilt roots (banyan, maize), pneumatophores (Rhizophora) and others. Stem modifications are tubers (potato), rhizomes (ginger, turmeric), corms (Colocasia), bulbs, tendrils (cucumber), thorns (Citrus, Bougainvillea) and phylloclades (Opuntia). Leaves show reticulate (dicot) or parallel (monocot) venation and phyllotaxy: alternate, opposite or whorled. The inflorescence is racemose (the main axis grows on) or cymose (it ends in a flower). In a flower, the ovary is superior (hypogynous), half-inferior (perigynous) or inferior (epigynous), and aestivation of petals can be valvate, twisted, imbricate or vexillary. Placentation is marginal (pea), axile (lemon, tomato), parietal (mustard), free central (Dianthus, primrose) or basal (sunflower, marigold).

Common misconception: the potato is a root and the sweet potato a stem. The potato is a stem tuber (it has nodes, the eyes) and the sweet potato a modified root.

Example: a gynoecium with several carpels fused around a central column and ovules on that column is axile placentation.""",
  "biology")

n("kb-bio-plant-eco", "mineral-nutrition-plants", L, "Mineral nutrition in plants and nitrogen fixation",
  ["macronutrients", "micronutrients", "deficiency symptoms", "chlorosis", "nitrogenase", "leghaemoglobin", "nitrification", "खनिज पोषण"],
  [r"$\text{N}_2+8e^-+16\text{ATP}\to2\text{NH}_3$", r"$\text{NH}_4^+\to\text{NO}_2^-\to\text{NO}_3^-$"],
  r"""An element is essential when the plant cannot complete its life cycle without it, it is specific, and it acts directly in metabolism. Macronutrients (above about 10 mmol per kg dry matter) are C, H, O, N, P, K, Ca, Mg and S; micronutrients are Fe, Mn, Cu, Zn, B, Mo, Cl and Ni. Deficiency symptoms: chlorosis and necrosis. Mobile elements (N, P, K, Mg) are withdrawn from older leaves, so their deficiency shows in older leaves; immobile elements (Ca, S, Fe, B) show deficiency in young leaves. Mg deficiency gives interveinal chlorosis, Mo deficiency affects nitrogen metabolism and Fe is needed for chlorophyll synthesis. Biological nitrogen fixation is done by nitrogenase in free-living bacteria (Azotobacter, Clostridium, Anabaena) and symbiotic ones (Rhizobium in legume nodules); nitrogenase is destroyed by oxygen, and leghaemoglobin in the nodule keeps oxygen low. Nitrification: ammonia is oxidised to nitrite by Nitrosomonas and then to nitrate by Nitrobacter; denitrification returns N$_2$ to the air.

Common misconception: magnesium is a micronutrient. It is a macronutrient and is the central atom of chlorophyll.

Example: yellowing that begins in the older leaves of a plant on poor soil suggests nitrogen or magnesium deficiency, not iron, because iron is immobile.""",
  "biology")

n("kb-bio-physiology", "locomotion-skeletal-system", L, "Locomotion and movement: skeleton, joints and disorders",
  ["bones of human body", "vertebral column", "synovial joint", "arthritis", "osteoporosis", "myasthenia gravis", "कंकाल तंत्र", "संधियाँ"],
  [r"$206=80\ (\text{axial})+126\ (\text{appendicular})$", r"$7+12+5+1+1=26\ \text{vertebrae (adult)}$"],
  r"""The adult skeleton has 206 bones: 80 axial (skull 29, vertebral column 26, ribs 24, sternum 1) and 126 appendicular (limbs 120 and the pectoral and pelvic girdles 6). The vertebral column has 7 cervical, 12 thoracic, 5 lumbar, 1 sacral (5 fused) and 1 coccygeal (4 fused) vertebrae. Joints are fibrous (immovable, such as skull sutures), cartilaginous (slightly movable, such as between vertebrae) and synovial (a fluid-filled cavity): ball-and-socket (shoulder, hip), hinge (knee, elbow), pivot (atlas and axis), gliding (carpals) and saddle (thumb). Muscle contraction by the sliding filament mechanism needs Ca$^{2+}$ and ATP. Disorders: myasthenia gravis (autoimmune, neuromuscular junction), muscular dystrophy (genetic), tetany (low Ca$^{2+}$), arthritis, osteoporosis (loss of bone mass, linked to low oestrogen) and gout (uric acid crystals in joints).

Common misconception: the adult sacrum has 5 separate bones. The five sacral vertebrae are fused into one, and the four coccygeal ones into the coccyx.

Example: the skull's 29 bones are 8 cranial, 14 facial, 1 hyoid and 6 ear ossicles; $8+14+1+6=29$.""",
  "biology")

n("kb-bio-physiology", "body-fluids-blood-groups", L, "Body fluids: blood, blood groups, clotting and ECG",
  ["blood composition", "ABO blood group", "Rh factor", "erythroblastosis fetalis", "coagulation", "ECG", "रक्त समूह", "रक्त का थक्का जमना"],
  [r"$\text{prothrombin}\xrightarrow{\text{thrombokinase}}\text{thrombin}$", r"$\text{fibrinogen}\xrightarrow{\text{thrombin}}\text{fibrin}$"],
  r"""Blood is plasma (about 55%, 90-92% water, with proteins such as albumin, globulins and fibrinogen) and formed elements: RBCs (about 5 million per mm$^3$, haemoglobin, no nucleus in mammals), WBCs (6000-8000 per mm$^3$: neutrophils 60-65%, lymphocytes 20-25%, monocytes 6-8%, eosinophils 2-3%, basophils 0.5-1%) and platelets (1.5-3.5 lakh per mm$^3$). Blood group depends on antigens on RBCs: A, B, AB (both) or O (none), with the opposite antibodies in plasma; O negative is the universal donor and AB positive the universal recipient. Rh incompatibility arises when an Rh-negative mother carries an Rh-positive foetus: antibodies formed at the first delivery attack the next Rh-positive foetus (erythroblastosis fetalis). Clotting: injured tissue and platelets release thromboplastin, which converts prothrombin to thrombin (with Ca$^{2+}$), and thrombin converts fibrinogen to fibrin threads that trap cells. In the ECG, the P wave is atrial depolarisation, the QRS complex ventricular depolarisation and the T wave ventricular repolarisation.

Common misconception: the first Rh-positive child of an Rh-negative mother is at risk. Antibodies form after the first delivery, so the risk applies to later pregnancies.

Example: a person of group B can receive blood of group B or O, because the donor cells lack A antigen.""",
  "biology")

n("kb-bio-physiology", "human-health-and-disease", L, "Human health and disease: pathogens, AIDS, cancer and drugs",
  ["typhoid", "malaria", "amoebiasis", "filariasis", "HIV AIDS", "cancer", "opioids", "मानव स्वास्थ्य और रोग", "मलेरिया"],
  [r"$\text{Plasmodium falciparum}:\ \text{malignant malaria}$", r"HIV $\to$ reverse transcriptase $\to$ provirus"],
  r"""Common diseases and agents: typhoid (Salmonella typhi, confirmed by the Widal test), pneumonia (Streptococcus pneumoniae, Haemophilus influenzae), tuberculosis (Mycobacterium tuberculosis), common cold (rhinoviruses), malaria (Plasmodium; the female Anopheles injects sporozoites, and P. falciparum causes the most severe form), amoebiasis (Entamoeba histolytica), ascariasis (Ascaris), filariasis (Wuchereria, spread by Culex) and ringworm (fungi such as Trichophyton). AIDS is caused by HIV, a retrovirus with RNA that uses reverse transcriptase to make DNA, which enters the host genome in helper T cells; the count of these cells falls and immunity collapses. It spreads by blood, sexual contact and from mother to child, not by touch, and is detected by ELISA. Cancer cells lose contact inhibition; carcinogens and oncogenes cause it, and it is detected by biopsy and imaging. Drugs: opioids (morphine, heroin from the poppy), cannabinoids (from Cannabis sativa) and coca alkaloids (cocaine).

Common misconception: AIDS and HIV are the same thing. HIV is the virus, AIDS is the syndrome that follows when immunity is lost.

Example: fever with chills every 48 to 72 hours plus the release of haemozoin points to malaria.""",
  "biology")

n("kb-bio-physiology", "reproductive-health", L, "Reproductive health: contraception, STIs and assisted reproduction",
  ["contraceptive methods", "IUD", "MTP", "IVF", "ZIFT", "GIFT", "ICSI", "sexually transmitted infections", "प्रजनन स्वास्थ्य", "गर्भनिरोधक"],
  [r"ZIFT: zygote or up to 8 blastomeres into the fallopian tube", r"IUT: more than 8 blastomeres into the uterus"],
  r"""Contraceptive methods: natural (periodic abstinence, withdrawal, lactational amenorrhoea), barrier (condoms, diaphragms, cervical caps), intra-uterine devices (non-medicated Lippes loop, copper-releasing Cu-T whose Cu ions suppress sperm motility, and hormone-releasing LNG-20), oral pills (progestogen-oestrogen combinations; Saheli is a non-steroidal pill taken weekly) and surgical sterilisation (vasectomy in males, tubectomy in females). Medical termination of pregnancy (MTP) is safest in the first trimester, up to 12 weeks, and is allowed later in specified cases. Sexually transmitted infections include gonorrhoea, syphilis, genital herpes, chlamydiasis, trichomoniasis, genital warts, hepatitis B and HIV/AIDS. Assisted reproduction: IVF with embryo transfer; ZIFT transfers a zygote or an embryo of up to 8 blastomeres into the fallopian tube and IUT transfers an embryo of more than 8 blastomeres into the uterus; GIFT transfers gametes into the fallopian tube; ICSI injects a sperm directly into an ovum; AI places semen into the vagina or uterus.

Common misconception: condoms only prevent pregnancy. They also protect against STIs, which most other methods do not.

Example: a couple whose embryo of 16 blastomeres is transferred to the uterus has undergone IUT, not ZIFT.""",
  "biology")

n("kb-bio-plant-eco", "food-production-enhancement", L, "Strategies for enhancement in food production",
  ["plant breeding", "green revolution", "tissue culture", "biofortification", "single cell protein", "inbreeding", "MOET", "पादप प्रजनन", "हरित क्रांति"],
  [r"collection $\to$ evaluation $\to$ hybridisation $\to$ selection $\to$ testing $\to$ release"],
  r"""Plant breeding follows the steps: collect variability (germplasm), evaluate and select parents, cross-hybridise, select and test superior recombinants, and release the new cultivar. The green revolution used semi-dwarf wheat (from Norman Borlaug; Sonalika and Kalyan Sona in India) and rice (IR8, Taichung Native-1) with fertiliser and irrigation. Disease-resistant varieties include wheat Himgiri, Brassica Pusa Shubhra (white rust) and okra Pusa Sawani (yellow mosaic virus). Biofortification breeds crops with more protein, vitamins or minerals (for example Atlas 66 wheat, vitamin-A-rich carrot). Tissue culture depends on totipotency; meristem culture gives virus-free plants and micropropagation produces many identical plants (somaclones). Single-cell protein (Spirulina, grown on waste) supplements protein. In animal husbandry, inbreeding increases homozygosity and can cause inbreeding depression; outbreeding (out-crossing, cross-breeding, interspecific hybridisation) improves yield. MOET (multiple ovulation embryo transfer) raises herd size quickly; apiculture and fisheries add income.

Common misconception: inbreeding is always harmful. It helps to establish pure lines and fix good traits but, continued, reduces fertility and vigour.

Example: a mule is an interspecific hybrid of a male donkey and a female horse, and is sterile.""",
  "biology")

n("kb-bio-plant-eco", "environmental-issues", L, "Environmental issues: pollution, ozone depletion and global warming",
  ["air pollution control", "electrostatic precipitator", "catalytic converter", "BOD", "eutrophication", "biomagnification", "ozone hole", "greenhouse effect", "पर्यावरणीय मुद्दे", "ओजोन क्षरण"],
  [r"$\text{CFC}\xrightarrow{UV}\text{Cl}\cdot\ \to\ \text{O}_3\to\text{O}_2$", r"greenhouse share: $\text{CO}_2\ 60\%,\ \text{CH}_4\ 20\%$"],
  r"""An electrostatic precipitator removes over 99% of the particulate matter from the exhaust of thermal power plants by charging the particles and collecting them on plates; scrubbers remove gases such as SO$_2$. In a catalytic converter (platinum, palladium and rhodium) unburnt hydrocarbons become CO$_2$ and water, CO becomes CO$_2$, and nitric oxide becomes N$_2$; vehicles with it must use unleaded petrol. Biochemical oxygen demand (BOD) measures the biodegradable organic matter in water, so a higher BOD means a more polluted sample. Excess nutrients cause eutrophication (algal blooms, loss of oxygen). Biomagnification is the rise of a non-degradable toxin, such as DDT, at each trophic level, which thins eggshells in birds. Chlorine released from CFCs by UV breaks ozone down in the stratosphere, causing the Antarctic ozone hole; the Montreal Protocol (1987) controls it. The greenhouse gases are CO$_2$ (about 60%), CH$_4$ (about 20%), CFCs and N$_2$O. Deforestation, Chipko and Appiko movements, and Kyoto Protocol are also asked.

Common misconception: the ozone hole causes global warming. They are separate problems; CO$_2$ and CH$_4$ cause warming and CFCs cause ozone loss.

Example: DDT of 0.003 ppb in water rises to about 25 ppm in fish-eating birds, which is biomagnification.""",
  "biology")

# ---------------------------------------------------------------- mathematics
n("kb-math-calculus", "inverse-trigonometric-functions", L, "Inverse trigonometric functions: principal values and identities",
  ["arcsin", "arctan", "principal value", "inverse trig identities", "ITF", "प्रतिलोम त्रिकोणमितीय फलन"],
  [r"$\sin^{-1}x+\cos^{-1}x=\frac\pi2$", r"$\tan^{-1}x+\tan^{-1}y=\tan^{-1}\frac{x+y}{1-xy}\ (xy<1)$", r"$\cos^{-1}(-x)=\pi-\cos^{-1}x$"],
  r"""Each inverse function is defined on a restricted range, the principal value branch: $\sin^{-1}x\in[-\frac\pi2,\frac\pi2]$, $\cos^{-1}x\in[0,\pi]$, $\tan^{-1}x\in(-\frac\pi2,\frac\pi2)$, $\cot^{-1}x\in(0,\pi)$, $\sec^{-1}x\in[0,\pi]-\{\frac\pi2\}$ and $\csc^{-1}x\in[-\frac\pi2,\frac\pi2]-\{0\}$. Key identities: $\sin^{-1}x+\cos^{-1}x=\frac\pi2$ for $|x|\le1$; $\tan^{-1}x+\cot^{-1}x=\frac\pi2$; $\sin^{-1}(-x)=-\sin^{-1}x$; $\cos^{-1}(-x)=\pi-\cos^{-1}x$. Also $\tan^{-1}x\pm\tan^{-1}y=\tan^{-1}\frac{x\pm y}{1\mp xy}$ when $xy<1$ (add or subtract $\pi$ when it is not). Double-angle forms: $2\tan^{-1}x=\sin^{-1}\frac{2x}{1+x^2}$ for $|x|\le1$, $=\cos^{-1}\frac{1-x^2}{1+x^2}$ for $x\ge0$ and $=\tan^{-1}\frac{2x}{1-x^2}$ for $|x|<1$. The domain of $\sin^{-1}$ and $\cos^{-1}$ is $[-1,1]$ and of $\tan^{-1}$ and $\cot^{-1}$ all real numbers; $\sin^{-1}$ and $\tan^{-1}$ are odd and increasing, $\cos^{-1}$ and $\cot^{-1}$ are decreasing. Useful conversions: $\sin(\cos^{-1}x)=\sqrt{1-x^2}$ and $\tan(\sin^{-1}x)=\frac x{\sqrt{1-x^2}}$. Always bring the angle into the principal range before simplifying.

Common misconception: $\sin^{-1}(\sin x)=x$ for all $x$. It holds only for $x\in[-\frac\pi2,\frac\pi2]$; for example $\sin^{-1}(\sin\frac{2\pi}3)=\frac\pi3$.

Example: $\tan^{-1}\frac12+\tan^{-1}\frac13=\tan^{-1}\frac{5/6}{1-1/6}=\tan^{-1}1=\frac\pi4$.""",
  "mathematics")

n("kb-math-algebra", "properties-of-triangles", L, "Properties of triangles: sine rule, cosine rule and radii",
  ["sine rule", "cosine rule", "circumradius", "inradius", "Heron's formula", "projection formula", "त्रिभुज के गुण"],
  [r"$\frac a{\sin A}=2R$", r"$a^2=b^2+c^2-2bc\cos A$", r"$\Delta=\sqrt{s(s-a)(s-b)(s-c)}$", r"$r=\frac\Delta s,\ R=\frac{abc}{4\Delta}$"],
  r"""In a triangle with sides $a,b,c$ opposite angles $A,B,C$ and semi-perimeter $s=\frac{a+b+c}2$, the sine rule says $\frac a{\sin A}=\frac b{\sin B}=\frac c{\sin C}=2R$, where $R$ is the circumradius. The cosine rule is $a^2=b^2+c^2-2bc\cos A$, so $\cos A=\frac{b^2+c^2-a^2}{2bc}$. The area is $\Delta=\frac12ab\sin C=\sqrt{s(s-a)(s-b)(s-c)}$ (Heron). Radii: $r=\frac\Delta s$ for the incircle and $R=\frac{abc}{4\Delta}$ for the circumcircle. Half-angle formulas: $\tan\frac A2=\sqrt{\frac{(s-b)(s-c)}{s(s-a)}}$ and $\sin\frac A2=\sqrt{\frac{(s-b)(s-c)}{bc}}$. The projection formula is $a=b\cos C+c\cos B$, and the median satisfies $m_a^2=\frac{2b^2+2c^2-a^2}4$. In the SSA case there may be zero, one or two triangles, so check the number of solutions.

Common misconception: the sine rule tells you whether an angle is obtuse. Since $\sin A=\sin(\pi-A)$ it cannot; use the sign of $\cos A$ from the cosine rule.

Example: for $a=13,b=14,c=15$: $s=21$, $\Delta=\sqrt{21\cdot8\cdot7\cdot6}=84$, $r=\frac{84}{21}=4$ and $R=\frac{13\cdot14\cdot15}{4\cdot84}=\frac{65}8$.""",
  "mathematics")

n("kb-math-algebra", "modulus-and-inequalities", L, "Modulus and inequalities: absolute value and the wavy curve method",
  ["absolute value", "|x|", "triangle inequality", "wavy curve method", "rational inequality", "मापांक", "असमिकाएँ"],
  [r"$|x|<a\iff-a<x<a$", r"$|x|>a\iff x<-a\ \text{or}\ x>a$", r"$|a+b|\le|a|+|b|$"],
  r"""The modulus $|x|$ is the distance of $x$ from 0, so $|x-a|$ is the distance from $a$. For $a>0$: $|x|<a$ means $-a<x<a$, and $|x|>a$ means $x<-a$ or $x>a$; for $|f(x)|=|g(x)|$ square both sides or take $f=\pm g$. The triangle inequality is $|a+b|\le|a|+|b|$, with equality when $a$ and $b$ have the same sign, and $\big||a|-|b|\big|\le|a-b|$. A polynomial or rational inequality is solved with the wavy curve method: write it as a product of linear factors compared with zero, mark the critical points (zeros of numerator and denominator) on the number line, after making every factor's leading coefficient positive, start with a positive sign to the right of the largest point, and flip the sign across every factor of odd power (not across even powers). Denominator zeros are always excluded. Equations with several moduli are solved by splitting the line at the points where each modulus expression is zero.

Common misconception: multiply both sides of an inequality by an expression to clear the denominator. If its sign is unknown, the inequality may reverse; use the wavy curve method instead.

Example: for $\frac{(x-1)(x-3)}{x-2}\ge0$ the critical points are $1,2,3$ and the sign pattern gives $[1,2)\cup[3,\infty)$.""",
  "mathematics")

n("kb-math-stats", "statistics-variance-grouped-data", L, "Statistics: mean deviation, variance and standard deviation",
  ["standard deviation", "variance", "mean deviation", "coefficient of variation", "grouped data", "प्रसरण", "मानक विचलन"],
  [r"$\sigma^2=\frac{\sum f_ix_i^2}N-\bar x^2$", r"$\text{CV}=\frac\sigma{\bar x}\times100$", r"$\sigma^2_{x+c}=\sigma^2_x$"],
  r"""Measures of spread describe how far data sit from the centre. The mean deviation about the mean $\bar x$ is $\frac{\sum f_i|x_i-\bar x|}N$ and about the median is defined the same way, and it is least about the median. The variance is $\sigma^2=\frac{\sum f_i(x_i-\bar x)^2}N=\frac{\sum f_ix_i^2}N-\bar x^2$ and the standard deviation is its square root. Adding a constant to every value leaves the variance and standard deviation unchanged, while multiplying every value by $k$ multiplies the standard deviation by $|k|$ and the variance by $k^2$. For grouped data, the step-deviation method uses $u_i=\frac{x_i-A}h$ and $\sigma=h\sigma_u$. The coefficient of variation $\frac\sigma{\bar x}\times100$ compares the consistency of two data sets with different units or means: the smaller it is, the more consistent the data. For two groups the combined mean is $\frac{n_1\bar x_1+n_2\bar x_2}{n_1+n_2}$.

Common misconception: shifting the data changes the variance. A shift moves the mean by the same amount but leaves the spread unchanged.

Example: for $2,4,6,8$ the mean is $5$ and $\sigma^2=\frac{9+1+1+9}4=5$; for $4,8,12,16$ the variance is $4\times5=20$.""",
  "mathematics")
