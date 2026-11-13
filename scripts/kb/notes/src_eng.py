from common import n
def E(cl, slug, *a): n(cl, slug, *a, subject="engineering")
def K(cl, slug, *a): n(cl, slug, *a, subject="computer-science")
c = "kb-eng-circuits"
E(c,"thevenin-norton","UG","Circuit analysis: Thevenin, Norton and superposition",["Thevenin equivalent","Norton equivalent","superposition theorem","maximum power transfer","node analysis","मेश विश्लेषण"],
 [r"$V_{th}=V_{oc},\ R_{th}=\frac{V_{oc}}{I_{sc}}$",r"$I_N=\frac{V_{th}}{R_{th}}$",r"$P_{max}=\frac{V_{th}^2}{4R_{th}}$ at $R_L=R_{th}$"],
 r"""Any linear two-terminal network can be replaced by a voltage source $V_{th}$ in series with a resistance $R_{th}$ (Thevenin), or by a current source in parallel with the same resistance (Norton). To find $V_{th}$, remove the load and calculate the open-circuit voltage; to find $R_{th}$, turn off independent sources (voltage sources become shorts, current sources become opens) and find the resistance seen from the terminals. Superposition applies to linear circuits: add the effect of each source acting alone. Maximum power is delivered to a load equal to the Thevenin resistance, but efficiency is then only 50%.

Common misconception: superposition cannot be used for power, because power is not linear in current.

Example: a 12 V source feeds a 4 kohm resistor in series with a 6 kohm resistor; the Thevenin voltage across the 6 kohm resistor is $12\times\frac{6}{10}=<<12*6/10:.1f>>$ V and $R_{th}=\frac{4\times6}{10}=<<4*6/10:.1f>>$ kohm. Maximum power into a matched load is $\frac{7.2^2}{4\times2.4\times10^3}=<<7.2**2/(4*2400)*1000:.2f>>$ mW.""")
E(c,"rc-rl-transients","UG","RC and RL transients",["time constant","capacitor charging","inductor","step response","RC circuit","समय स्थिरांक"],
 [r"$v_C(t)=V(1-e^{-t/RC})$",r"$\tau=RC,\ \tau=\frac LR$",r"$i_L(t)=\frac VR(1-e^{-Rt/L})$"],
 r"""When a voltage is applied to an RC circuit, the capacitor charges exponentially with time constant $\tau=RC$; after one $\tau$ it has reached 63% of its final voltage, and after about $5\tau$ it is essentially done. An inductor resists changes in current, so in an RL circuit the current rises with time constant $L/R$ and an open switch produces a large voltage spike (the reason relays use flyback diodes). At $t=0^+$ a capacitor behaves like a short circuit (voltage cannot jump) and an inductor like an open circuit (current cannot jump). The same exponential form describes cooling, radioactive decay and drug clearance.

Common misconception: a capacitor never "fully" charges in finite time; the voltage only approaches the source value asymptotically.

Example: $R=10$ kohm, $C=100$ microfarad gives $\tau=<<10e3*100e-6:.1f>>$ s. Charged from a 5 V source, after 1 s the voltage is $5(1-e^{-1})=<<5*(1-math.exp(-1)):.2f>>$ V, and after $5\tau$ it is $<<5*(1-math.exp(-5)):.3f>>$ V.""")
E(c,"ac-phasors-impedance","UG","AC circuits: phasors, impedance and resonance",["phasor","impedance","RLC circuit","resonance","power factor","प्रत्यावर्ती धारा","अनुनाद आवृत्ति"],
 [r"$Z=R+j\left(\omega L-\frac1{\omega C}\right)$",r"$f_0=\frac1{2\pi\sqrt{LC}}$",r"$P=V_{rms}I_{rms}\cos\phi$",r"$Q=\frac{\omega_0L}R$"],
 r"""For sinusoidal steady state, voltages and currents become phasors (complex numbers) and resistors, inductors and capacitors become complex impedances $R$, $j\omega L$ and $\frac{1}{j\omega C}$, so circuits can be solved with the same algebra as DC. In a series RLC circuit the impedance is smallest, and current largest, at the resonant frequency where the inductive and capacitive reactances cancel. The phase angle $\phi$ between voltage and current gives the power factor $\cos\phi$; only the resistive part dissipates real power. A high quality factor $Q$ means a sharp resonance, as needed in radio tuning.

Common misconception: the voltage across an inductor or capacitor in a resonant series circuit can exceed the source voltage.

Example: $L=10$ mH and $C=1$ microfarad resonate at $f_0=\frac{1}{2\pi\sqrt{10^{-2}\times10^{-6}}}=<<1/(2*math.pi*(10e-3*1e-6)**0.5):.1f>>$ Hz. A 230 V rms supply driving a 5 A load at power factor 0.8 delivers $230\times5\times0.8=<<230*5*0.8:.0f>>$ W.""")
E(c,"op-amp","UG","Operational amplifiers",["op-amp","inverting amplifier","non-inverting amplifier","virtual ground","comparator","ऑप-एम्प"],
 [r"inverting: $\frac{V_o}{V_i}=-\frac{R_f}{R_{in}}$",r"non-inverting: $\frac{V_o}{V_i}=1+\frac{R_f}{R_1}$",r"ideal: $i_+=i_-=0,\ V_+=V_-$"],
 r"""An ideal operational amplifier has infinite gain, infinite input impedance and zero output impedance. With negative feedback the two inputs sit at nearly the same voltage (the "virtual short"), and no current flows into the inputs; these two rules solve almost every op-amp circuit. The inverting amplifier has gain $-R_f/R_{in}$; the non-inverting amplifier has gain $1+R_f/R_1$ and never goes below 1. Other circuits are the voltage follower (gain 1, buffer), summing amplifier, integrator and differentiator. Without feedback it works as a comparator. Real op-amps are limited by supply rails (saturation) and gain-bandwidth product.

Common misconception: the "virtual ground" of an inverting amplifier is not a real connection to ground; no current flows into it from the input pin.

Example: $R_f=100$ kohm, $R_{in}=10$ kohm gives gain $-10$, so a 0.3 V input produces $<<-10*0.3:.1f>>$ V. The non-inverting amplifier with $R_f=9$ kohm and $R_1=1$ kohm has gain $1+9=<<1+9>>$.""")
E(c,"diode-bjt-amplifier","UG","Diodes and transistors as switches and amplifiers",["BJT","MOSFET","common emitter amplifier","biasing","transistor switch","ट्रांजिस्टर"],
 [r"$I_C=\beta I_B$",r"$V_{BE}\approx0.7$ V (Si)",r"$I_D=\tfrac12k(V_{GS}-V_{th})^2$ (MOSFET, saturation)",r"$g_m=\frac{I_C}{V_T}$"],
 r"""A bipolar junction transistor (BJT) controls a large collector current with a small base current: in the active region $I_C=\beta I_B$ and the base-emitter junction drops about 0.7 V. In saturation it acts as a closed switch and in cut-off as an open switch, which is the basis of digital logic. A MOSFET is controlled by gate voltage and draws almost no gate current; above its threshold voltage it conducts. As an amplifier the transistor must be biased in the active region so that the signal swings around a steady operating point; a common-emitter stage gives voltage gain with a phase inversion. Small-signal analysis replaces the transistor with a model based on the transconductance $g_m$.

Common misconception: a transistor does not create energy; the extra signal power comes from the DC supply.

Example: a base current of 20 microamps with $\beta=100$ gives $I_C=<<20e-6*100*1000:.0f>>$ mA. At $I_C=1$ mA the transconductance is $g_m=\frac{1\text{ mA}}{25.85\text{ mV}}=<<1e-3/0.02585*1000:.1f>>$ mS.""")
E(c,"control-systems","UG","Control systems: transfer functions and stability",["feedback control","transfer function","poles and zeros","PID controller","stability","नियंत्रण प्रणाली"],
 [r"$G(s)=\frac{Y(s)}{U(s)}$",r"closed loop: $\frac{G}{1+GH}$",r"stable iff all poles have negative real part",r"PID: $u=K_pe+K_i\int e+K_d\dot e$"],
 r"""A transfer function is the ratio of the Laplace transform of the output to that of the input for a linear time-invariant system. Its poles (roots of the denominator) set the natural behaviour: poles in the left half of the $s$-plane give decaying responses (stable), those on the imaginary axis oscillate forever, and those in the right half grow. Feedback reduces sensitivity to disturbance and parameter change. A PID controller combines proportional, integral (removes steady-state error) and derivative (damps oscillation) actions. For a second-order system, the damping ratio $\zeta$ sets overshoot: $\zeta<1$ gives oscillation, $\zeta=1$ is critical damping.

Common misconception: increasing gain does not always improve performance; it can push the closed-loop poles into the unstable region.

Example: $G(s)=\frac{1}{s+2}$ has a pole at $s=-2$, a time constant $\tau=\frac12=<<1/2:.1f>>$ s, and a step response reaching 63% in 0.5 s. For $s^2+2s+5$, $\omega_n=\sqrt5=<<5**0.5:.3f>>$ and $\zeta=\frac{2}{2\sqrt5}=<<2/(2*5**0.5):.3f>>$ (underdamped).""")
E(c,"signals-sampling","UG","Signals, sampling and the Nyquist theorem",["Nyquist rate","aliasing","Fourier transform","sampling","bandwidth","सैंपलिंग","ऐलियासिंग"],
 [r"$f_s>2f_{max}$ (Nyquist)",r"$X(f)=\int x(t)e^{-j2\pi ft}dt$",r"$\text{SNR}_{dB}=10\log_{10}\frac{P_s}{P_n}$",r"ADC: $\text{SNR}\approx6.02N+1.76$ dB"],
 r"""A signal limited to frequencies below $f_{max}$ can be recovered exactly from samples taken at more than $2f_{max}$ samples per second (the Nyquist rate). Sampling slower causes aliasing: high frequencies masquerade as low ones, so real systems pass the signal through an anti-aliasing low-pass filter first. The Fourier transform shows which frequencies a signal contains, and multiplication in the frequency domain corresponds to convolution in time, which is why filtering is a product with a frequency response. Quantising to $N$ bits gives a signal-to-noise ratio of about $6.02N+1.76$ dB.

Common misconception: sampling at exactly twice the maximum frequency is borderline, not safe; in practice you sample well above it.

Example: audio up to 20 kHz needs more than $<<2*20:.0f>>$ kHz; CDs use 44.1 kHz. A 16-bit converter has an ideal SNR of $6.02\times16+1.76=<<6.02*16+1.76:.1f>>$ dB. A 30 Hz tone sampled at 40 Hz appears as a $<<40-30:.0f>>$ Hz alias.""")
E(c,"mechanics-of-materials","UG","Mechanics of materials: stress, strain and beam bending",["stress strain curve","factor of safety","bending stress","moment of inertia of area","Young's modulus","सामग्री यांत्रिकी"],
 [r"$\sigma=\frac FA,\ \varepsilon=\frac{\Delta L}{L},\ \sigma=E\varepsilon$",r"$\sigma_b=\frac{My}{I}$",r"$I_{rect}=\frac{bh^3}{12}$",r"$\delta_{max}=\frac{PL^3}{3EI}$ (cantilever, end load)"],
 r"""Engineers design so that stress stays below the allowable value, with a factor of safety equal to failure stress over working stress. In the elastic region stress is proportional to strain with slope $E$; the stress-strain curve also shows yield, ultimate strength and fracture, and ductile materials (mild steel) stretch a lot before breaking while brittle ones (cast iron, glass) do not. In a beam under bending, stress varies linearly from zero at the neutral axis to maximum at the outer fibre: $\sigma=My/I$. Because $I=\frac{bh^3}{12}$, doubling the depth of a rectangular beam makes it eight times stiffer and four times stronger.

Common misconception: a beam's strength depends strongly on its depth, not just its cross-sectional area.

Example: a 2 m long cantilever with $E=200$ GPa, $b=0.05$ m, $h=0.1$ m has $I=\frac{0.05\times0.1^3}{12}=<<0.05*0.1**3/12:.3e>>$ m$^4$ and, with a 1 kN tip load, deflection $\frac{1000\times8}{3\times200\times10^9\times4.17\times10^{-6}}=<<1000*8/(3*200e9*0.05*0.1**3/12)*1000:.2f>>$ mm.""")
E(c,"boolean-logic-gates","UG","Boolean algebra, logic gates and Karnaugh maps",["NAND universal gate","De Morgan's laws","truth table","K-map","combinational logic","तर्क द्वार","बूलियन बीजगणित"],
 [r"$\overline{A\cdot B}=\bar A+\bar B$",r"$\overline{A+B}=\bar A\cdot\bar B$",r"$A+AB=A$",r"$A\oplus B=A\bar B+\bar AB$"],
 r"""Digital circuits compute Boolean functions with AND, OR, NOT and derived gates. De Morgan's laws turn ANDs into ORs and vice versa. NAND and NOR are universal gates: any function can be built from NAND gates alone, which is why they dominate chip design. A function of $n$ variables has $2^n$ rows in its truth table and $2^{2^n}$ possible functions. Simplify expressions with Boolean identities or a Karnaugh map, which groups adjacent 1s in powers of two (1, 2, 4, 8 cells); larger groups mean fewer literals. A half adder uses XOR for the sum and AND for the carry.

Common misconception: in a K-map, rows and columns are labelled in Gray code order, not binary order, so that neighbours differ by one bit.

Example: with 3 inputs there are $2^3=<<2**3>>$ rows and $2^8=<<2**8>>$ distinct functions. $Y=AB+A\bar B=A(B+\bar B)=A$. A full adder adding $1+1+1$ gives sum 1 and carry 1.""")
E(c,"sequential-logic","UG","Flip-flops, registers and finite state machines",["D flip-flop","JK flip-flop","counter","clock","state machine","फ्लिप फ्लॉप","काउंटर"],
 [r"D: $Q^+=D$",r"JK: $Q^+=J\bar Q+\bar KQ$",r"T: $Q^+=T\oplus Q$",r"mod-$N$ counter needs $\lceil\log_2N\rceil$ flip-flops"],
 r"""Combinational logic has no memory; sequential logic does, using flip-flops that change state on a clock edge. A D flip-flop copies its input at the clock edge, the JK flip-flop can hold, set, reset or toggle, and the T flip-flop toggles. Chains of flip-flops form registers and counters; a ripple counter passes each stage's output as the next clock, while a synchronous counter clocks all stages together and avoids accumulating delay. Timing must obey setup and hold times around the clock edge. A finite state machine specifies behaviour through states and transitions; in a Moore machine outputs depend only on the state, in a Mealy machine also on the inputs.

Common misconception: a flip-flop is edge-triggered, while a latch is level-sensitive and can pass changes during the whole enable period.

Example: a counter to count 0 to 9 (mod-10) needs $\lceil\log_2 10\rceil=<<math.ceil(math.log2(10)):.0f>>$ flip-flops. If each T flip-flop divides the clock by 2, a 1 MHz clock through 4 stages gives $\frac{1000}{2^4}=<<1000/2**4:.1f>>$ kHz.""")
E(c,"number-systems-twos-complement","UG","Number systems and two's complement",["binary","hexadecimal","two's complement","floating point","IEEE 754","द्विआधारी संख्या पद्धति"],
 [r"$-x=\bar x+1$ (two's complement)",r"range: $-2^{n-1}\ldots2^{n-1}-1$",r"IEEE 754 double: 1 sign, 11 exponent, 52 mantissa bits"],
 r"""Computers store integers in binary. Signed integers use two's complement: to negate a number invert all bits and add one; the most significant bit acts as the sign, and addition works the same way for signed and unsigned numbers, which keeps hardware simple. An $n$-bit two's complement integer covers $-2^{n-1}$ to $2^{n-1}-1$, and overflow occurs when a result leaves this range. Hexadecimal is a compact way to write binary, four bits per digit. Floating-point numbers (IEEE 754) store a sign, exponent and mantissa; many decimals such as 0.1 have no exact binary representation, so rounding errors appear and equality tests on floats are unreliable.

Common misconception: in two's complement there is one more negative value than positive values, so negating the most negative number overflows.

Example: $+13=00001101$; invert to $11110010$ and add 1: $11110011$, which reads as unsigned $<<243>>$, i.e. $243-256=<<243-256>>$. An 8-bit signed integer ranges from $-128$ to $+<<127>>$; $0.1+0.2$ in double precision gives $<<0.1+0.2:.17f>>$.""")
c = "kb-cs"
K(c,"arrays-linked-lists","UG","Arrays and linked lists",["array","linked list","dynamic array","random access","pointer","ऐरे","लिंक्ड लिस्ट"],
 [r"array access $O(1)$; insert in middle $O(n)$",r"linked list: insert at head $O(1)$, search $O(n)$",r"dynamic array append: amortised $O(1)$"],
 r"""An array stores elements in contiguous memory, so reading or writing the $i$th element takes constant time by address arithmetic, but inserting or deleting in the middle requires shifting elements, which costs $O(n)$. A dynamic array (Python list, C++ vector) doubles its capacity when full, making append $O(1)$ on average (amortised) though an occasional append is $O(n)$. A linked list stores each element in a node with a pointer to the next; insertion and deletion at a known position cost $O(1)$ but finding the position and indexing cost $O(n)$, and it uses extra memory for pointers and has poor cache behaviour. Doubly linked lists allow traversal in both directions.

Common misconception: linked lists are not always faster for insertion; you first have to find the position, which is linear.

Example: appending $n=1024$ items with doubling copies $1+2+4+\cdots+512=<<1023>>$ elements in total, so under 1 copy per append on average. Reaching the 500th element of a singly linked list takes $<<499>>$ pointer hops, but 1 step in an array.""")
K(c,"stacks-queues","UG","Stacks and queues",["stack","queue","LIFO","FIFO","postfix evaluation","deque","स्टैक","क्यू"],
 [r"stack: push, pop, peek ($O(1)$)",r"queue: enqueue, dequeue ($O(1)$)",r"postfix: operands first, then operator"],
 r"""A stack is last-in first-out: only the top is accessible. It supports function calls (the call stack), undo, expression evaluation and depth-first search. A queue is first-in first-out and models a line: breadth-first search, scheduling and buffering use it. A deque allows insertion and removal at both ends. A circular array implements a queue with $O(1)$ operations. To evaluate a postfix expression, scan left to right, push operands and, on an operator, pop two values, apply the operator and push the result. Balanced brackets are checked with a stack.

Common misconception: when subtracting or dividing in postfix evaluation, the first popped value is the *right* operand.

Example: evaluate $5\ 3\ +\ 2\ *$: push 5, push 3, on $+$ pop 3 and 5 and push $<<5+3>>$, push 2, on $*$ pop 2 and 8 and push $<<(5+3)*2>>$. For $6\ 2\ /\ 3\ -$: $6/2=<<6/2:.0f>>$, then $3-3=0$.""")
K(c,"trees-bst-heaps","UG","Binary trees, binary search trees and heaps",["binary search tree","AVL tree","heap","priority queue","tree traversal","बाइनरी ट्री","हीप"],
 [r"complete binary tree with $n$ nodes: height $\lfloor\log_2n\rfloor$",r"heap: parent of $i$ is $\lfloor i/2\rfloor$ (1-indexed)",r"BST search: $O(h)$",r"max nodes at depth $d$: $2^d$"],
 r"""A binary tree has at most two children per node. A binary search tree (BST) keeps smaller keys on the left and larger on the right, so search, insert and delete take time proportional to the height $h$: $O(\log n)$ when balanced but $O(n)$ for a degenerate tree built from sorted input. Self-balancing trees (AVL, red-black) keep the height logarithmic. In-order traversal of a BST visits keys in sorted order. A binary heap is a complete tree stored in an array where each parent is at least (max-heap) its children; it gives $O(1)$ access to the maximum, $O(\log n)$ insertion and removal, and powers priority queues and heapsort.

Common misconception: a heap is not sorted; only the parent-child ordering is guaranteed.

Example: a complete binary tree with 1023 nodes is a perfect tree with $\log_2(1024)=<<10>>$ levels. In a 1-indexed heap the parent of node 11 is node $\lfloor11/2\rfloor=<<11//2>>$. A tree with 7 nodes at most has $2^3-1=<<7>>$ nodes in 3 levels.""")
K(c,"hashing","UG","Hash tables and hashing",["hash function","collision resolution","chaining","open addressing","load factor","हैश टेबल"],
 [r"load factor $\alpha=\frac nm$",r"chaining: expected search $O(1+\alpha)$",r"linear probing: $h(k,i)=(h(k)+i)\bmod m$"],
 r"""A hash table maps keys to array positions using a hash function, giving expected $O(1)$ insert, delete and lookup. Two keys can hash to the same index (a collision), resolved by chaining (each slot holds a list) or open addressing (probe other slots: linear, quadratic or double hashing). The load factor $\alpha=n/m$ controls performance, so tables resize and rehash when $\alpha$ grows beyond a threshold. A good hash function spreads keys uniformly; by the pigeonhole principle collisions are unavoidable when keys outnumber slots. Worst case lookup is $O(n)$ if all keys collide. Cryptographic hashes need additional properties such as collision resistance.

Common misconception: a hash table does not keep keys in sorted order.

Example: 50 keys in 100 slots gives $\alpha=<<50/100:.1f>>$; with chaining the expected chain length is $0.5$, so a search compares about $1+\frac{\alpha}2=<<1+0.25:.2f>>$ entries. Hashing with $h(k)=k\bmod10$ puts keys 15 and 25 in slot $<<15%10>>$, a collision.""")
K(c,"graph-algorithms","UG","Graph traversal and shortest paths",["BFS","DFS","Dijkstra's algorithm","Bellman-Ford","minimum spanning tree","ग्राफ एल्गोरिथम"],
 [r"BFS/DFS: $O(V+E)$",r"Dijkstra with binary heap: $O((V+E)\log V)$",r"Bellman-Ford: $O(VE)$",r"MST (Kruskal): $O(E\log E)$"],
 r"""Graphs are stored as adjacency lists (space $O(V+E)$, best for sparse graphs) or adjacency matrices (space $O(V^2)$). Breadth-first search explores in layers using a queue and finds the shortest path in an unweighted graph; depth-first search uses a stack or recursion and is used for cycle detection, topological sort and connected components. Dijkstra's algorithm finds shortest paths from one source when all weights are non-negative by always settling the unsettled vertex with the smallest distance, with a priority queue; with negative edges use Bellman-Ford. Kruskal's and Prim's algorithms build a minimum spanning tree greedily.

Common misconception: Dijkstra's algorithm fails with negative edge weights, even if there is no negative cycle.

Example: a graph with 1000 vertices and 5000 edges costs about $(V+E)\log_2V=<<(1000+5000)*math.log2(1000):.0f>>$ basic steps with a binary-heap Dijkstra. A spanning tree on 10 vertices has $<<10-1>>$ edges.""")
K(c,"sorting-algorithms","UG","Sorting algorithms and their complexity",["quicksort","merge sort","heapsort","comparison sort lower bound","stable sort","सॉर्टिंग"],
 [r"merge sort: $\Theta(n\log n)$ always",r"quicksort: avg $O(n\log n)$, worst $O(n^2)$",r"comparison sort lower bound: $\Omega(n\log n)$",r"counting sort: $O(n+k)$"],
 r"""Simple sorts (bubble, insertion, selection) take $O(n^2)$ time; insertion sort is excellent for small or nearly sorted input. Merge sort splits the array, sorts halves recursively and merges: $\Theta(n\log n)$ in every case, stable, but needs $O(n)$ extra space. Quicksort partitions around a pivot: $O(n\log n)$ on average and in place, but $O(n^2)$ in the worst case, which happens with consistently unbalanced partitions (for example a sorted array with the first element as pivot); random or median-of-three pivots make this unlikely. Heapsort is $O(n\log n)$ in place but not stable. Any comparison sort needs $\Omega(n\log n)$ comparisons, since there are $n!$ possible orderings; counting and radix sort avoid this by not comparing.

Common misconception: $O(n\log n)$ does not mean quicksort is always faster than merge sort; constants and caching matter.

Example: for $n=10^6$, $n\log_2n\approx<<1e6*math.log2(1e6):.2e>>$ against $n^2=10^{12}$, a factor of about $<<1e12/(1e6*math.log2(1e6)):.0f>>$. The minimum comparisons to sort 5 items satisfy $\lceil\log_2 5!\rceil=<<math.ceil(math.log2(120)):.0f>>$.""")
K(c,"big-o-master-theorem","UG","Asymptotic analysis, Big-O and the Master theorem",["time complexity","Big O notation","Theta","recurrence","Master theorem","समय जटिलता"],
 [r"$f=O(g)$: $f\le cg$ for large $n$",r"$T(n)=aT(n/b)+\Theta(n^d)$: $d>\log_ba\Rightarrow n^d$; $d=\log_ba\Rightarrow n^d\log n$; $d<\log_ba\Rightarrow n^{\log_ba}$",r"$1<\log n<\sqrt n<n<n\log n<n^2<2^n<n!$"],
 r"""Big-O gives an upper bound on growth, Omega a lower bound and Theta a tight bound; constants and lower-order terms are dropped because they matter less as $n$ grows. For loops, multiply nested iteration counts; for recursion, write a recurrence. The Master theorem solves divide-and-conquer recurrences $T(n)=aT(n/b)+\Theta(n^d)$ by comparing $d$ with $\log_ba$. Binary search ($T(n)=T(n/2)+1$) is $\Theta(\log n)$ and merge sort ($T(n)=2T(n/2)+n$) is $\Theta(n\log n)$. Space complexity is analysed the same way. Amortised analysis averages cost over a sequence of operations.

Common misconception: Big-O describes growth rate and is not a measure of actual running time on a particular input; an $O(n^2)$ algorithm can be faster than an $O(n\log n)$ one for small $n$.

Example: binary search on 1000 sorted items needs at most $\lfloor\log_2 1000\rfloor+1=<<math.floor(math.log2(1000))+1:.0f>>$ comparisons. For $T(n)=4T(n/2)+n$: $d=1<\log_24=<<2>>$ so $T=\Theta(n^2)$.""")
K(c,"dynamic-programming-greedy","UG","Dynamic programming and greedy algorithms",["memoisation","optimal substructure","knapsack","longest common subsequence","greedy choice","डायनामिक प्रोग्रामिंग"],
 [r"Fibonacci DP: $O(n)$ vs naive $O(\varphi^n)$",r"0/1 knapsack: $O(nW)$",r"LCS: $O(mn)$",r"greedy: interval scheduling by earliest finish"],
 r"""Dynamic programming solves problems with overlapping subproblems and optimal substructure by storing sub-results (memoisation, top-down, or tabulation, bottom-up), turning exponential recursion into polynomial time. Typical problems are Fibonacci, 0/1 knapsack, longest common subsequence, edit distance and matrix-chain multiplication. A greedy algorithm makes the locally best choice at each step and is correct only when a greedy-choice property can be proved (activity selection by earliest finish time, Huffman coding, Dijkstra, Kruskal). Greedy fails for the 0/1 knapsack and for coin change with unusual denominations.

Common misconception: a greedy strategy that looks sensible is not necessarily optimal; you need a proof or a counterexample.

Example: coins 1, 3, 4 and target 6: greedy picks $4+1+1=3$ coins, but DP finds $3+3=<<2>>$ coins. Naive Fibonacci of 40 makes about $<<round(1.618**40):.0f>>$ calls, while DP needs $<<40>>$ steps.""")
K(c,"automata-formal-languages","UG","Finite automata and regular languages",["DFA","NFA","regular expression","pumping lemma","Turing machine","परिमित स्वचालित"],
 [r"DFA: $(Q,\Sigma,\delta,q_0,F)$",r"regular $\Leftrightarrow$ DFA $\Leftrightarrow$ NFA $\Leftrightarrow$ regex",r"NFA with $n$ states $\to$ DFA with up to $2^n$ states"],
 r"""A deterministic finite automaton reads a string one symbol at a time, changing state by a transition function, and accepts if it ends in an accepting state. A nondeterministic automaton may have several choices (and empty moves), but it recognises exactly the same languages as DFAs, which are the regular languages described by regular expressions; converting an NFA to a DFA by subset construction can need up to $2^n$ states. The pumping lemma proves that languages such as $\{a^nb^n\}$ are not regular since a finite-state machine cannot count unboundedly. More powerful models are pushdown automata (context-free languages) and Turing machines (anything computable).

Common misconception: nondeterminism does not add power for finite automata, though it does change the size of the machine.

Example: a DFA accepting binary strings with an even number of 1s needs only $<<2>>$ states (even, odd). The regular expression $(a|b)^*abb$ accepts strings ending in $abb$; an NFA for it has 4 states, whose DFA has at most $2^4=<<2**4>>$.""")
K(c,"os-scheduling-processes","UG","Operating systems: processes, scheduling and deadlock",["process and thread","CPU scheduling","deadlock","semaphore","virtual memory","ऑपरेटिंग सिस्टम"],
 [r"turnaround $=$ completion $-$ arrival",r"waiting $=$ turnaround $-$ burst",r"deadlock needs: mutual exclusion, hold and wait, no preemption, circular wait",r"EAT $=h\,t_m+(1-h)(t_m+t_{pf})$"],
 r"""A process is a running program with its own address space; threads share an address space within a process. The scheduler decides which ready process gets the CPU: first-come-first-served is simple but suffers from the convoy effect, shortest-job-first minimises average waiting time but can starve long jobs, and round robin gives each job a fixed time quantum and favours responsiveness. Deadlock needs four conditions at once (mutual exclusion, hold and wait, no preemption, circular wait); breaking any prevents it. Semaphores and mutexes synchronise access to shared data and avoid race conditions. Virtual memory gives each process a large address space using paging, with page faults handled from disk.

Common misconception: a thread switch is cheaper than a process switch because the memory space is shared.

Example: processes with burst times 6, 8, 3 arriving together under FCFS in that order have waiting times $0, 6, 14$, average $\frac{0+6+14}{3}=<<(0+6+14)/3:.2f>>$; under SJF (3, 6, 8) it is $\frac{0+3+9}{3}=<<(0+3+9)/3:.2f>>$.""")
K(c,"databases-sql","UG","Databases: relational model, SQL and normalisation",["SQL","primary key","normal forms","join","transaction ACID","डेटाबेस","एसक्यूएल"],
 [r"$\sigma$ select, $\pi$ project, $\bowtie$ join",r"ACID: atomicity, consistency, isolation, durability",r"1NF: atomic values; 2NF: no partial dependency; 3NF: no transitive dependency"],
 r"""A relational database stores data in tables whose rows are identified by a primary key and linked by foreign keys. SQL queries combine SELECT, WHERE, GROUP BY, HAVING and JOINs; an inner join keeps only matching rows, a left join keeps all rows from the left table. Normalisation removes redundancy: first normal form (atomic values), second (no dependence on part of a composite key), third (no transitive dependence of non-key attributes). Over-normalisation can slow reads, so data warehouses denormalise. A transaction is a group of operations that obeys ACID so that a crash or concurrency never leaves partial changes. Indexes (typically B-trees) speed lookups at the cost of slower writes.

Common misconception: `WHERE` filters rows before grouping and `HAVING` filters groups after aggregation.

Example: joining a table of 1000 students with a table of 20 departments by department id returns at most $<<1000>>$ rows (one per student). A B-tree index with fan-out 100 finds one row among $10^6$ in about $\lceil\log_{100}10^6\rceil=<<math.ceil(math.log(1e6,100)):.0f>>$ steps.""")
K(c,"networking-basics","UG","Computer networks: layers, TCP/IP and addressing",["OSI model","TCP and UDP","IP address","subnet mask","HTTP","DNS","कंप्यूटर नेटवर्क"],
 [r"hosts in subnet $=2^{32-p}-2$",r"throughput $\le\frac{\text{window}}{RTT}$",r"transmission delay $=\frac{L}{R}$"],
 r"""Networks are built in layers: link (Ethernet, Wi-Fi), network (IP routing), transport (TCP or UDP) and application (HTTP, DNS, SMTP). IP delivers packets host to host on a best-effort basis; TCP adds reliable, ordered delivery with acknowledgements, retransmission, flow control and congestion control, while UDP is a light connectionless protocol for streaming and games. An IPv4 address has 32 bits; a prefix length $p$ splits it into network and host parts, so a /24 network has $2^8-2=254$ usable host addresses. DNS translates names to addresses, and HTTPS wraps HTTP in TLS encryption. Total delay is transmission delay plus propagation, queuing and processing delays.

Common misconception: bandwidth (how much per second) is different from latency (how long one bit takes to arrive).

Example: sending a 1 MB file over a 8 Mbit/s link has transmission delay $\frac{8\times10^6\text{ bits}}{8\times10^6}=<<1:.0f>>$ s, plus propagation. A /26 network has $2^{6}-2=<<2**6-2>>$ usable hosts.""")
if __name__ == "__main__":
    from common import NOTES; print(len(NOTES))
