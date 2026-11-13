from common import n
S = "biology"
def B(cl, *a): n(cl, *a, subject=S)
c = "kb-bio-cell-genetics"
B(c,"cell-organelles","school","Cell structure and organelles",["cell theory","mitochondria","nucleus","ribosome","prokaryotic and eukaryotic cells","कोशिका","कोशिकांग"],
 [r"magnification $=\frac{\text{image size}}{\text{actual size}}$",r"cell theory: all life is made of cells; cells come from cells"],
 r"""All living organisms are made of cells, and new cells arise only from existing cells (cell theory). Prokaryotic cells (bacteria) have no membrane-bound nucleus and have a single circular chromosome with 70S ribosomes; eukaryotic cells have a nucleus and membrane-bound organelles with 80S ribosomes in the cytoplasm. Key organelles: the nucleus (genetic material), mitochondria (ATP production, with their own DNA), endoplasmic reticulum (rough with ribosomes for protein synthesis; smooth for lipids), Golgi apparatus (modification and packaging), lysosomes (digestion), chloroplasts (photosynthesis) and the large vacuole in plants. Only plant cells have a cell wall of cellulose and chloroplasts.

Common misconception: mitochondria do not "make" energy; they convert energy in food into ATP.

Example: a cell appears 5 cm wide in a drawing at $\times1000$ magnification: actual size $=\frac{5\text{ cm}}{1000}=<<5/1000*10000:.0f>>$ micrometres.""")
B(c,"membrane-transport","school","Cell membrane and transport across it",["fluid mosaic model","diffusion","osmosis","active transport","water potential","कोशिका झिल्ली","परासरण"],
 [r"$\Psi_w=\Psi_s+\Psi_p$",r"water moves from high to low water potential",r"passive: no ATP; active: against gradient with ATP"],
 r"""The fluid mosaic model describes the membrane as a phospholipid bilayer with embedded proteins that is selectively permeable. Small non-polar molecules diffuse through the lipid; ions and polar molecules need channel or carrier proteins (facilitated diffusion, passive) or pumps that spend ATP to move them against the concentration gradient (active transport, such as the sodium-potassium pump). Osmosis is the diffusion of water across a membrane from lower to higher solute concentration (from higher to lower water potential). A plant cell in pure water becomes turgid; in a strong solution it undergoes plasmolysis.

Common misconception: osmosis is about water movement, not solute movement.

Example: red blood cells placed in a hypotonic solution swell and may burst; in a hypertonic solution they shrink. A cell with solute potential $-0.8$ MPa and pressure potential $0.3$ MPa has water potential $\Psi_w=<<-0.8+0.3:.1f>>$ MPa.""")
B(c,"genetic-code-mutation","JEE-NEET","Genetic code and mutations",["codon","start codon","point mutation","frameshift","degenerate code","आनुवंशिक कूट","उत्परिवर्तन"],
 [r"64 codons: 61 sense + 3 stop (UAA, UAG, UGA)",r"AUG: start and methionine",r"reading frame: triplets, non-overlapping"],
 r"""The genetic code is read in non-overlapping triplets (codons) of mRNA. There are 64 codons: 61 specify amino acids and 3 are stop signals; AUG codes for methionine and starts translation. The code is degenerate (more than one codon for most amino acids), unambiguous (each codon codes for one amino acid) and nearly universal. A point mutation changes one base: it may be silent (same amino acid), missense (different amino acid, as in sickle cell where GAG becomes GUG and glutamic acid is replaced by valine) or nonsense (a stop codon). Insertion or deletion of bases not in multiples of three causes a frameshift, usually far more damaging.

Common misconception: not every mutation changes the protein, because of degeneracy.

Example: possible codons $=4^3=<<4**3>>$, so $<<64-3>>$ code for amino acids. Deleting one base from a 300-base coding sequence leaves $<<299>>$ bases, which is not divisible by 3 ($299/3=<<299/3:.2f>>$), so the frame shifts.""")
B(c,"lac-operon","UG","Gene regulation and the lac operon",["operon","repressor","inducer","catabolite repression","gene expression","जीन नियमन","लैक ओपेरॉन"],
 [r"lac operon: lacZ, lacY, lacA",r"inducer: allolactose",r"CAP-cAMP is active when glucose is low"],
 r"""In bacteria, genes for related functions are grouped in an operon under a single promoter. In the lac operon, the repressor protein binds the operator and blocks transcription of the genes for lactose use (lacZ beta-galactosidase, lacY permease, lacA transacetylase). When lactose is present, its isomer allolactose binds the repressor and releases it from the operator, so the genes can be transcribed (inducible system). RNA polymerase transcribes strongly only if cAMP-CAP (catabolite activator protein) is also bound near the promoter, which happens when glucose is scarce. So the operon is fully on only when lactose is present and glucose is absent.

Common misconception: lactose is not the direct inducer; allolactose is, and the system also needs low glucose.

Example: lactose present, glucose present: repressor off, but CAP not active, so low expression; lactose absent: repressor bound, no expression. Of the $2\times2=<<2*2>>$ combinations of lactose and glucose, only $<<1>>$ gives high expression.""")
B(c,"linkage-chromosomal-theory","JEE-NEET","Linkage, crossing over and gene mapping",["recombination frequency","chromosomal theory of inheritance","linked genes","map unit","सहलग्नता","जीन मानचित्रण"],
 [r"$\text{recombination frequency}=\frac{\text{recombinants}}{\text{total}}\times100\%$",r"1 map unit (centimorgan) = 1% recombination"],
 r"""Genes on the same chromosome tend to be inherited together (linked), so they do not assort independently as Mendel's second law requires. Crossing over in prophase I of meiosis exchanges segments between homologous chromosomes and produces recombinant gametes. The closer two genes lie, the less often they recombine, so recombination frequency measures distance; one map unit equals 1% recombination. Sutton and Boveri proposed that genes lie on chromosomes (chromosomal theory); Morgan's work on Drosophila showed linkage and sex linkage. Recombination frequency cannot exceed 50%, which is the value for genes far apart or on different chromosomes.

Common misconception: linked genes can still show some recombination; "linked" does not mean "always together".

Example: in a test cross, 900 offspring include 63 recombinants, so the distance is $\frac{63}{900}\times100=<<63/900*100:.1f>>$ map units. Parental types are $<<100-7>>\%$ of the total.""")
B(c,"human-genetics-pedigree","JEE-NEET","Human genetics, pedigrees and genetic disorders",["pedigree analysis","sex-linked inheritance","haemophilia","sickle cell anaemia","Down syndrome","वंशावली विश्लेषण","आनुवंशिक रोग"],
 [r"X-linked recessive: affects males more",r"carrier mother $\times$ normal father: $\tfrac12$ sons affected",r"Down: trisomy 21 ($2n=47$)"],
 r"""A pedigree shows how a trait passes through a family. Autosomal recessive traits (cystic fibrosis, sickle cell anaemia, phenylketonuria) can skip generations and appear in children of unaffected carriers; autosomal dominant traits appear in every generation. X-linked recessive traits (haemophilia, colour blindness) are more common in males, since males have only one X, and pass from carrier mothers to half their sons. Chromosomal disorders arise from abnormal chromosome numbers: Down syndrome (trisomy 21), Turner (45, XO) and Klinefelter (47, XXY). Non-disjunction in meiosis is the usual cause.

Common misconception: a father cannot pass an X-linked trait to his son, since sons inherit the Y from him.

Example: a carrier mother ($X^HX^h$) and normal father ($X^HY$): sons are $\frac12$ haemophilic, daughters $\frac12$ carriers, none affected. Probability a given child is an affected son is $\frac12\times\frac12=<<0.5*0.5:.2f>>$.""")
B(c,"atp-electron-transport","UG","ATP, the electron transport chain and chemiosmosis",["oxidative phosphorylation","proton gradient","ATP synthase","NADH","chemiosmosis","विद्युत परिवहन तंत्र","ATP संश्लेषण"],
 [r"glucose $\to$ about 30-32 ATP (modern estimate)",r"$\Delta G=\Delta G^\circ+RT\ln Q$",r"proton motive force drives ATP synthase"],
 r"""ATP is the cell's energy currency: hydrolysis of its terminal phosphate releases about 30 kJ/mol under standard conditions. In the mitochondrion, NADH and $FADH_2$ from glycolysis and the Krebs cycle donate electrons to the electron transport chain in the inner membrane; the energy released pumps protons into the intermembrane space. The resulting proton gradient drives ATP synthase, which makes ATP as protons flow back (Mitchell's chemiosmotic hypothesis). Oxygen is the final electron acceptor and forms water. The same principle works in chloroplasts using the thylakoid membrane. Cyanide blocks the chain and halts ATP production.

Common misconception: the textbook value of 38 ATP per glucose is an old overestimate; about 30 to 32 is now accepted.

Example: 1 glucose gives 2 ATP in glycolysis, 2 in the Krebs cycle and about 26 to 28 from the chain. With 30 kJ per ATP and about 2870 kJ in glucose, the efficiency is $\frac{30\times30}{2870}=<<30*30/2870*100:.0f>>\%$.""")
c = "kb-bio-physiology"
B(c,"digestion-absorption","school","Human digestive system and enzymes",["digestion","amylase","pepsin","bile","villi","पाचन तंत्र","पाचक एंजाइम"],
 [r"starch $\xrightarrow{amylase}$ maltose",r"protein $\xrightarrow{pepsin,trypsin}$ peptides",r"fat $\xrightarrow{lipase}$ fatty acids + glycerol"],
 r"""Digestion breaks food into small soluble molecules that can be absorbed. In the mouth, salivary amylase starts breaking down starch. In the stomach, hydrochloric acid and pepsin begin digesting proteins. Most digestion and absorption happens in the small intestine, where pancreatic enzymes (amylase, trypsin, lipase) and bile (made in the liver, stored in the gall bladder) emulsify fats. The inner wall has villi and microvilli that greatly increase surface area for absorption. The large intestine absorbs water and mineral salts. Undigested food leaves through the anus.

Common misconception: bile contains no enzymes; it emulsifies fat to give lipase more surface.

Example: a meal of 100 g of carbohydrate yields $100\times4=<<100*4>>$ kcal, protein 4 kcal per gram, and fat 9 kcal per gram, so 20 g of fat gives $<<20*9>>$ kcal. The small intestine is about 6 m long in an adult.""")
B(c,"breathing-gas-exchange","school","Breathing and gas exchange",["respiration in humans","alveoli","diaphragm","oxygen transport","haemoglobin","श्वसन तंत्र","गैस विनिमय"],
 [r"$\text{minute ventilation}=\text{tidal volume}\times\text{rate}$",r"$Hb+4O_2\rightleftharpoons Hb(O_2)_4$",r"$CO_2$ carried mostly as bicarbonate"],
 r"""Breathing moves air between the atmosphere and the alveoli, where gas exchange occurs by diffusion across a thin moist membrane with a rich blood supply. Inspiration is active: the diaphragm contracts and flattens and the external intercostal muscles lift the ribs, enlarging the chest cavity so pressure falls and air flows in. Normal expiration is passive. Oxygen is carried mostly by haemoglobin in red blood cells; carbon dioxide is carried mainly as bicarbonate in plasma (about 70%), with the rest bound to haemoglobin or dissolved. Carbon monoxide binds haemoglobin far more strongly than oxygen and is poisonous.

Common misconception: exhaled air is not carbon dioxide only; it still has about 16% oxygen.

Example: a tidal volume of 500 mL at 12 breaths per minute gives a minute ventilation of $<<500*12/1000:.1f>>$ L/min. Because about 150 mL fills the dead space, alveolar ventilation is $(500-150)\times12=<<(500-150)*12/1000:.2f>>$ L/min.""")
B(c,"neural-action-potential","JEE-NEET","Neurons, the nerve impulse and synapses",["action potential","resting potential","synapse","neurotransmitter","myelin sheath","तंत्रिका आवेग","तंत्रिका कोशिका"],
 [r"resting potential $\approx-70$ mV",r"threshold $\approx-55$ mV; peak $\approx+30$ mV",r"$E_K=\frac{RT}{F}\ln\frac{[K]_o}{[K]_i}$"],
 r"""A neuron at rest is about $-70$ mV inside relative to outside, because the sodium-potassium pump moves 3 sodium ions out for every 2 potassium ions in, and the membrane is much more permeable to potassium. A stimulus that depolarises the membrane to threshold opens voltage-gated sodium channels, producing a rapid rise (action potential, an all-or-none event); potassium channels then open and repolarise the membrane. The impulse travels along the axon, faster in myelinated fibres where it jumps between nodes of Ranvier (saltatory conduction). At a chemical synapse, calcium entry causes release of neurotransmitter such as acetylcholine, which crosses the cleft and binds receptors.

Common misconception: a stronger stimulus does not make a bigger action potential; it makes more frequent ones.

Example: with $[K^+]_o=5$ mM and $[K^+]_i=140$ mM at 310 K: $E_K=\frac{8.314\times310}{96485}\ln\frac{5}{140}\times1000=<<8.314*310/96485*math.log(5/140)*1000:.0f>>$ mV.""")
B(c,"endocrine-hormones","JEE-NEET","Endocrine system and hormone action",["insulin","glucagon","thyroxine","negative feedback","pituitary","हार्मोन","अंतःस्रावी ग्रंथि"],
 [r"negative feedback loop",r"insulin: lowers blood glucose; glucagon: raises it",r"normal fasting glucose $\approx$ 70-100 mg/dL"],
 r"""Hormones are chemical messengers released into the blood by endocrine glands that act on target cells with matching receptors. The hypothalamus controls the pituitary, whose hormones in turn regulate the thyroid, adrenals and gonads. Most systems are regulated by negative feedback: high thyroxine suppresses thyroid-stimulating hormone. Insulin from the beta cells of the pancreas lowers blood glucose by promoting uptake and storage; glucagon from the alpha cells raises it. Lack of insulin (or resistance to it) causes diabetes mellitus. Peptide hormones act through surface receptors and second messengers; steroid hormones enter cells and alter gene expression.

Common misconception: hormones are not only produced by glands such as the thyroid; the gut, heart, kidney and fat tissue also make hormones.

Example: if fasting glucose is 126 mg/dL on two tests, that exceeds the 100 mg/dL upper normal limit by $<<126-100>>$ mg/dL and is in the diabetic range. Iodine deficiency enlarges the thyroid (goitre).""")
B(c,"muscle-contraction","JEE-NEET","Muscle contraction: the sliding filament model",["sarcomere","actin and myosin","troponin","calcium","पेशी संकुचन","सर्पी तंतु सिद्धांत"],
 [r"sarcomere shortens: Z lines approach",r"$Ca^{2+}$ binds troponin",r"ATP breaks actin-myosin cross-bridge"],
 r"""Skeletal muscle fibres contain myofibrils made of repeating units called sarcomeres between two Z lines, with thin actin filaments and thick myosin filaments. In the sliding-filament model, nerve stimulation releases calcium from the sarcoplasmic reticulum; calcium binds troponin, moving tropomyosin and exposing myosin-binding sites on actin. Myosin heads form cross-bridges, pull the actin inward (power stroke) and detach when a fresh ATP binds; ATP is also needed to reset the head. The filaments themselves keep the same length while the sarcomere shortens, so the I band narrows and the A band stays constant. Death causes rigor mortis because no ATP is available to release the cross-bridges.

Common misconception: ATP is needed for muscle *relaxation* (detachment) as well as contraction.

Example: a sarcomere of resting length 2.5 micrometres shortening by 20% becomes $2.5\times0.8=<<2.5*0.8:.1f>>$ micrometres. A muscle with 1000 sarcomeres in series shortens by $1000\times0.5=<<1000*0.5:.0f>>$ micrometres if each shortens by 0.5.""")
B(c,"immunity","JEE-NEET","Immunity: innate and adaptive responses",["antibody","antigen","vaccination","B cells and T cells","memory cells","प्रतिरक्षा","टीकाकरण"],
 [r"primary response: slow, low antibody; secondary: fast, high",r"IgG: main antibody in blood",r"MHC presents antigen"],
 r"""Innate immunity is the non-specific first line of defence: skin, mucus, stomach acid, phagocytes, inflammation and fever. Adaptive immunity is specific and has memory. B cells make antibodies (humoral immunity); T cells include helper T cells that coordinate the response and cytotoxic T cells that kill infected cells (cell-mediated). The first exposure to an antigen produces a slow primary response; memory cells give a faster and stronger secondary response, which is why vaccines work. Active immunity means your body makes its own antibodies; passive immunity means ready-made antibodies are given (antivenom, breast milk). HIV destroys helper T cells and causes AIDS.

Common misconception: antibiotics do not work on viruses, and vaccines prevent disease rather than cure it.

Example: if antibody level rises from 1 to 10 units in a primary response and to 100 in a secondary one, the second response is $<<100/10:.0f>>$ times stronger. A healthy adult has about $<<5000:.0f>>$ white cells per microlitre.""")
B(c,"human-reproduction","school","Human reproduction and the menstrual cycle",["gametogenesis","fertilisation","menstrual cycle","implantation","placenta","मानव प्रजनन","आर्तव चक्र"],
 [r"ovulation at about day 14 of a 28-day cycle",r"sperm $n=23$ + egg $n=23\to2n=46$",r"hCG maintains the corpus luteum"],
 r"""Humans reproduce sexually. Spermatogenesis in the testes produces millions of sperm continuously from puberty; oogenesis produces one mature egg per cycle from each ovary, with the process starting before birth. Fertilisation occurs in the fallopian tube, and the zygote divides as it travels to the uterus, where the blastocyst implants. The placenta exchanges nutrients, gases and wastes between mother and foetus and secretes hormones such as hCG and progesterone. In a 28-day menstrual cycle, FSH grows a follicle, an LH surge triggers ovulation around day 14, and the corpus luteum secretes progesterone; if no pregnancy occurs, hormone levels fall and menstruation follows.

Common misconception: the sex of the baby is decided by the sperm (X or Y), not the egg.

Example: sex ratio at conception is about 1:1, since half the sperm carry X and half Y. Chromosome count: sperm 23 + egg 23 = $<<23+23>>$. Ovulation on day 14 with a 28-day cycle leaves $<<28-14>>$ days of luteal phase.""")
c = "kb-bio-plant-eco"
B(c,"plant-transport","JEE-NEET","Transport in plants: xylem, phloem and transpiration",["transpiration","cohesion tension theory","pressure flow hypothesis","stomata","जाइलम","फ्लोएम","वाष्पोत्सर्जन"],
 [r"water moves along $\Psi_w$ gradient",r"mass flow: sugar source to sink",r"stomata open when guard cells turgid"],
 r"""Water enters root hairs by osmosis, moves across the cortex through apoplast and symplast pathways, and reaches the xylem. It rises by the cohesion-tension mechanism: evaporation from leaf stomata (transpiration) creates tension that pulls a continuous column of water held by cohesion and adhesion. Phloem carries sugars (mainly sucrose) from sources (leaves) to sinks (roots, fruits) by pressure flow driven by active loading. Stomata open when guard cells take in potassium ions and become turgid, controlled by light, carbon dioxide and abscisic acid. Transpiration cools the plant and supplies minerals but can wilt it in drought.

Common misconception: water is pulled up the xylem by transpiration, not pushed up by roots, in tall trees; root pressure is only a minor contribution.

Example: a leaf loses $5$ mL of water per hour and has 40 leaves: $40\times5=<<40*5>>$ mL/h, or $<<40*5*10/1000:.1f>>$ L in 10 hours. Xylem moves water upward and phloem moves sugars in both directions.""")
B(c,"plant-hormones","JEE-NEET","Plant growth regulators",["auxin","gibberellin","cytokinin","ethylene","abscisic acid","phototropism","पादप हार्मोन","ऑक्सिन"],
 [r"auxin: apical dominance",r"gibberellin: stem elongation, seed germination",r"cytokinin: cell division",r"ethylene: fruit ripening",r"ABA: stress, dormancy"],
 r"""Plants coordinate growth with five main classes of hormones. Auxin (indole-3-acetic acid) promotes cell elongation, causes phototropism by accumulating on the shaded side of a shoot, and maintains apical dominance. Gibberellins promote stem elongation and break seed dormancy. Cytokinins promote cell division and delay leaf senescence; a high cytokinin to auxin ratio in tissue culture gives shoots. Ethylene, a gas, ripens fruits and triggers leaf and fruit abscission. Abscisic acid closes stomata in drought and promotes seed dormancy. Photoperiodism and vernalisation link flowering to day length and cold.

Common misconception: one ripe fruit really can hasten others, because the ethylene it releases is a gas.

Example: in a phototropism experiment a coleoptile tip placed in a one-sided light bends toward light, but if the tip is cut off no bending occurs, showing the tip makes auxin. A shoot growing $2$ mm/day under auxin treatment growing $50\%$ faster grows at $<<2*1.5:.1f>>$ mm/day.""")
B(c,"population-ecology","UG","Population ecology: growth models and interactions",["exponential growth","logistic growth","carrying capacity","r and K selection","जनसंख्या पारिस्थितिकी"],
 [r"$\frac{dN}{dt}=rN$",r"$N_t=N_0e^{rt}$",r"$\frac{dN}{dt}=rN\left(1-\frac NK\right)$",r"max growth at $N=K/2$"],
 r"""A population grows exponentially when resources are unlimited: $N_t=N_0e^{rt}$ with $r$ the per capita growth rate (births minus deaths). In reality limited resources give logistic growth, an S-shaped curve levelling at the carrying capacity $K$; growth is fastest at $N=K/2$. r-selected species (insects, weeds) have many small offspring and little care, K-selected species (elephants, humans) few offspring with high parental care. Species interactions include competition, predation, parasitism, mutualism and commensalism, and can control population sizes. Two species cannot indefinitely occupy the same niche (competitive exclusion).

Common misconception: carrying capacity is not a fixed number; it changes with the environment.

Example: $N_0=100$ and $r=0.2$ per day for 5 days gives $N=100e^{1}=<<100*math.e:.1f>>$. For a logistic population with $K=1000$ and $r=0.2$, the maximum growth rate is at $N=500$: $\frac{dN}{dt}=0.2\times500\times0.5=<<0.2*500*0.5:.0f>>$ per day.""")
B(c,"biodiversity-conservation","school","Biodiversity and conservation",["biodiversity hotspots","extinction","in situ conservation","endemic species","जैव विविधता","संरक्षण"],
 [r"species-area: $S=cA^z$",r"India has 4 biodiversity hotspots (parts of)",r"in situ: national parks; ex situ: zoos, seed banks"],
 r"""Biodiversity is the variety of life at three levels: genetic, species and ecosystem diversity. It is highest in the tropics and rises with area, following the species-area relationship $S=cA^z$ with $z$ typically 0.1 to 0.3. The main threats are habitat loss and fragmentation, over-exploitation, invasive species and co-extinction, which together drive what is called the sixth mass extinction. Conservation can be in situ (on site: national parks, sanctuaries, biosphere reserves) or ex situ (off site: zoos, botanical gardens, seed banks, cryopreservation). Hotspots such as the Western Ghats have many endemic species under high threat.

Common misconception: a protected area does not by itself guarantee that species survive; the surrounding habitat matters.

Example: if $z=0.25$, an area reduced to one-sixteenth of the original keeps $\left(\frac1{16}\right)^{0.25}=<<(1/16)**0.25:.2f>>$ of its species.""")
B(c,"classification-taxonomy","school","Classification and taxonomy of living organisms",["binomial nomenclature","five kingdom classification","taxonomic hierarchy","Linnaeus","वर्गीकरण","द्विनाम पद्धति"],
 [r"hierarchy: Kingdom, Phylum, Class, Order, Family, Genus, Species",r"binomial nomenclature: Genus species"],
 r"""Taxonomy names and arranges organisms. Linnaeus introduced binomial nomenclature, in which each species gets a two-part Latin name of genus and species (written in italics, genus capitalised, as in *Homo sapiens*). The hierarchy runs from kingdom down to species, each level containing more closely related organisms. Whittaker's five-kingdom system has Monera (bacteria), Protista, Fungi, Plantae and Animalia. Modern classification also uses DNA similarities and three domains: Bacteria, Archaea and Eukarya. Viruses are not placed in a kingdom because they are not cellular.

Common misconception: related species share a genus, not a species; a species is a group that can interbreed and produce fertile offspring.

Example: the mango is *Mangifera indica*, and the Indian peafowl is *Pavo cristatus*. In the order of hierarchy, species is the $<<7>>$th and lowest of the seven main ranks.""")
B(c,"evolution-speciation","school","Evidence for evolution and the origin of species",["natural selection","speciation","homologous organs","fossil evidence","Darwin","विकास","प्राकृतिक चयन"],
 [r"fitness = relative reproductive success",r"homologous: same origin, different function",r"analogous: different origin, same function"],
 r"""Darwin and Wallace proposed that variation exists in populations, more offspring are produced than can survive, and individuals whose heritable traits suit the environment leave more offspring (natural selection). Evidence: fossils show gradual change, homologous organs (a human arm and a bat wing) show common ancestry, analogous organs (a bird wing and an insect wing) show convergent evolution, and DNA comparisons show relatedness. Speciation occurs when populations are isolated (geographically or reproductively) and diverge. Antibiotic resistance in bacteria is a modern example of selection in action. Evolution acts on populations, not individuals.

Common misconception: individuals do not evolve during their lifetime to adapt; populations change across generations, and mutations are random, not directed by need.

Example: if a resistant bacterium divides every 20 minutes, one cell gives $2^{<<6*60//20:.0f>>}=<<2**(6*60//20):.0f>>$ cells in 6 hours.""")
B(c,"microbes-welfare","school","Microbes in human welfare",["bacteria and viruses","fermentation","biofertiliser","sewage treatment","सूक्ष्मजीव","किण्वन"],
 [r"curd: Lactobacillus converts lactose to lactic acid",r"yeast: sugar $\to$ ethanol + $CO_2$",r"biogas: mainly methane"],
 r"""Many microbes are useful. Lactobacillus turns milk into curd; yeast ferments sugars to ethanol and carbon dioxide, used in bread, beer and wine. Antibiotics such as penicillin come from fungi (Penicillium) and bacteria. In sewage treatment, bacteria break down organic matter in aerobic tanks and anaerobic digesters, and biogas (mostly methane) forms in the digesters. Nitrogen-fixing bacteria such as Rhizobium (in legume root nodules) and cyanobacteria act as biofertilisers; Bacillus thuringiensis produces a toxin used as a biopesticide. Harmful microbes cause diseases such as typhoid, malaria (a protozoan) and influenza (a virus).

Common misconception: not all bacteria are harmful, and malaria is caused by a protozoan, not a bacterium.

Example: fermenting glucose: $C_6H_{12}O_6\to2C_2H_5OH+2CO_2$; 180 g of glucose gives $2\times46=<<2*46>>$ g of ethanol and $2\times44=<<2*44>>$ g of $CO_2$.""")
B(c,"biotechnology-pcr","UG","PCR, gel electrophoresis and DNA techniques",["polymerase chain reaction","Taq polymerase","restriction enzymes","gel electrophoresis","DNA fingerprinting","पीसीआर"],
 [r"copies after $n$ cycles $=2^n$",r"PCR cycle: denature 94 C, anneal about 55 C, extend 72 C",r"DNA moves to the anode (+)"],
 r"""The polymerase chain reaction amplifies a chosen DNA segment in a thermal cycler. Each cycle has three steps: denaturation (about 94 degrees C separates the strands), annealing (about 55 degrees C lets primers bind the target ends) and extension (72 degrees C, where the heat-stable Taq polymerase from *Thermus aquaticus* copies the template). Copies double each cycle. Gel electrophoresis separates DNA fragments by size: DNA is negatively charged, so it migrates towards the positive electrode, with smaller fragments moving farther through the gel. Restriction enzymes cut DNA at specific palindromic sites, and DNA fingerprinting compares such fragment patterns.

Common misconception: PCR needs no living cells, but it can only amplify the sequence between the primers.

Example: 30 cycles of ideal amplification of one starting molecule give $2^{30}=<<2**30:,.0f>>$ copies. A 1 kb fragment travels farther than a 5 kb fragment on the same gel.""")
B(c,"tissues-plants-animals","school","Tissues in plants and animals",["meristematic tissue","epithelial tissue","connective tissue","xylem and phloem","ऊतक"],
 [r"plant: meristematic and permanent tissues",r"animal: epithelial, connective, muscular, nervous"],
 r"""A tissue is a group of similar cells doing one job. Plants have meristematic tissue (cells that keep dividing at the tips of roots and shoots and in the cambium) and permanent tissues, which are simple (parenchyma, collenchyma, sclerenchyma) or complex (xylem and phloem). Animals have four basic tissues. Epithelial tissue covers surfaces and lines cavities; connective tissue (blood, bone, cartilage, tendons) supports and joins; muscular tissue contracts; nervous tissue conducts impulses. Different organs combine tissues, and organs combine into systems such as the digestive system.

Common misconception: blood is a connective tissue because it has cells in a non-living fluid matrix (plasma).

Example: the stomach wall has epithelial tissue lining it, smooth muscle that churns food, connective tissue and nerves, so it contains all $<<4>>$ types. Growth in the length of a root happens at the apical meristem near the tip.""")
if __name__ == "__main__":
    from common import NOTES; print(len(NOTES))
