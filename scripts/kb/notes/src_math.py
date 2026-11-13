from common import n
S = "mathematics"
def M(cl, *a): n(cl, *a, subject=S)

# ---------- school / JEE ----------
c = "kb-math-algebra"
M(c,"ap-gp","school","Arithmetic and geometric progressions",["AP","GP","समांतर श्रेणी","गुणोत्तर श्रेणी","sequence and series"],
 [r"$a_n = a + (n-1)d$",r"$S_n = \tfrac{n}{2}[2a + (n-1)d]$",r"$g_n = ar^{n-1}$",r"$S_n = a\frac{r^n-1}{r-1}$",r"$S_\infty = \frac{a}{1-r},\ |r|<1$"],
 r"""In an arithmetic progression (AP) each term differs from the previous by a fixed common difference $d$; in a geometric progression (GP) each term is the previous one times a fixed ratio $r$. The sum formulas above follow from pairing terms (AP) or from multiplying the sum by $r$ and subtracting (GP). An infinite GP has a finite sum only when $|r|<1$, because then the terms shrink to zero.

Common misconception: students use $S_n = \frac{n}{2}(a+l)$ without checking that $l$ is the *last* term of those $n$ terms, or apply the infinite-sum formula when $|r|\ge 1$.

Example: find the sum of the first 20 terms of 3, 7, 11, ... Here $a=3$, $d=4$, so $S_{20} = \frac{20}{2}[2(3)+19(4)] = 10 \times <<6+19*4>> = <<10*(6+19*4)>>$. For the GP 2, 6, 18, ... the sum of 6 terms is $2\cdot\frac{3^6-1}{3-1} = <<2*(3**6-1)//2>>$.""")
M(c,"trig-heights-distances","school","Trigonometric ratios and heights and distances",["trigonometry","angle of elevation","angle of depression","त्रिकोणमिति","ऊँचाई और दूरी"],
 [r"$\sin\theta = \frac{\text{opp}}{\text{hyp}}$",r"$\cos\theta = \frac{\text{adj}}{\text{hyp}}$",r"$\tan\theta = \frac{\text{opp}}{\text{adj}}$",r"$\sin^2\theta+\cos^2\theta=1$"],
 r"""In a right triangle the ratios of sides depend only on the angle. Memorise the table for $30^\circ, 45^\circ, 60^\circ$: $\sin = \frac12, \frac{1}{\sqrt2}, \frac{\sqrt3}{2}$ and $\tan = \frac{1}{\sqrt3}, 1, \sqrt3$. For a height-and-distance problem, draw the figure, mark the horizontal line of sight, and measure the angle of elevation *from the horizontal upwards* (angle of depression from the horizontal downwards). The angle of elevation of an object equals the angle of depression of the observer from it, because they are alternate angles.

Common misconception: measuring the angle from the vertical instead of the horizontal, which swaps sine/cosine or tan/cot.

Example: a tower is seen at elevation $30^\circ$ from a point 60 m from its foot. Then $\tan 30^\circ = h/60$, so $h = 60/\sqrt3 \approx <<60*math.tan(math.radians(30)):.2f>>$ m. If the observer walks closer to 20 m the tower is seen at $\tan\theta = <<60*math.tan(math.radians(30))/20:.3f>>$, i.e. $\theta \approx <<math.degrees(math.atan(60*math.tan(math.radians(30))/20)):.1f>>^\circ$.""")
M(c,"trig-identities-equations","JEE-NEET","Trigonometric identities and equations",["compound angles","general solution","trigonometric equations","त्रिकोणमितीय समीकरण"],
 [r"$\sin(A\pm B)=\sin A\cos B\pm\cos A\sin B$",r"$\cos 2A = 1-2\sin^2A = 2\cos^2A-1$",r"$\sin\theta=\sin\alpha \Rightarrow \theta = n\pi+(-1)^n\alpha$",r"$\cos\theta=\cos\alpha \Rightarrow \theta = 2n\pi\pm\alpha$",r"$\tan\theta=\tan\alpha \Rightarrow \theta = n\pi+\alpha$"],
 r"""Compound-angle formulas let you turn products into sums and reduce unusual angles to standard ones. Double-angle and half-angle forms follow by setting $B=A$. To solve a trigonometric equation, reduce it to one function, write the principal value $\alpha$, then add the general-solution family. Always substitute back when you squared the equation, because squaring introduces extraneous roots.

Common misconception: writing $\sin\theta=\tfrac12$ gives only $\theta=30^\circ$. On $[0,2\pi)$ there are two solutions, $\frac{\pi}{6}$ and $\frac{5\pi}{6}$, and the general solution covers infinitely many.

Example: $\sin 75^\circ = \sin(45^\circ+30^\circ) = \frac{1}{\sqrt2}\cdot\frac{\sqrt3}{2}+\frac{1}{\sqrt2}\cdot\frac12 = \frac{\sqrt3+1}{2\sqrt2}\approx <<(3**0.5+1)/(2*2**0.5):.4f>>$, which matches $\sin75^\circ = <<math.sin(math.radians(75)):.4f>>$. Solve $2\cos^2\theta = 1$ on $[0,2\pi)$: $\cos\theta=\pm\frac{1}{\sqrt2}$, giving four angles $\frac\pi4,\frac{3\pi}4,\frac{5\pi}4,\frac{7\pi}4$.""")
M(c,"similar-triangles-pythagoras","school","Similar triangles and the Pythagoras theorem",["similarity","Pythagoras","BPT","basic proportionality theorem","पाइथागोरस प्रमेय","समरूप त्रिभुज"],
 [r"$a^2+b^2=c^2$",r"$\frac{AB}{DE}=\frac{BC}{EF}=\frac{CA}{FD}$",r"$\frac{\text{area}_1}{\text{area}_2}=\left(\frac{\text{side}_1}{\text{side}_2}\right)^2$"],
 r"""Two triangles are similar if their angles are equal (AA criterion), their sides are proportional (SSS) or two sides are proportional with the included angle equal (SAS). Similar figures have corresponding sides in a constant ratio, and the ratio of their *areas* is the square of the ratio of sides. A line parallel to one side of a triangle divides the other two sides in the same ratio (the basic proportionality theorem). Pythagoras' theorem holds only for right-angled triangles, and its converse identifies a right angle: if $a^2+b^2=c^2$ then the angle opposite $c$ is $90^\circ$.

Common misconception: using the ratio of sides for areas, or applying Pythagoras to a triangle that is not right-angled.

Example: a 13 m ladder leans on a wall with its foot 5 m from the wall. The height reached is $\sqrt{13^2-5^2}=<<(13**2-5**2)**0.5:.0f>>$ m. Two similar triangles have sides in ratio 2:3, so their areas are in ratio $4:9$; if the smaller has area 20 cm$^2$ the larger has $<<20*9/4:.0f>>$ cm$^2$.""")
M(c,"mensuration","school","Surface area and volume of solids",["mensuration","cylinder","cone","sphere","क्षेत्रफल और आयतन"],
 [r"$V_{cyl}=\pi r^2h,\ \ A_{curved}=2\pi rh$",r"$V_{cone}=\tfrac13\pi r^2h,\ \ A_{curved}=\pi rl,\ l=\sqrt{r^2+h^2}$",r"$V_{sph}=\tfrac43\pi r^3,\ \ A=4\pi r^2$"],
 r"""Volume measures the space inside a solid and surface area the covering outside. Curved surface area excludes the flat ends while total surface area includes them. A cone's slant height $l$ comes from Pythagoras. When a solid is melted and recast into another shape, **volume is conserved**, not surface area. Units: volume in cubic units, area in square units; keep all lengths in the same unit before substituting.

Common misconception: using the vertical height $h$ instead of the slant height $l$ in the curved area of a cone, or forgetting the factor $\frac13$ in its volume.

Example: a metal sphere of radius 3 cm is melted and recast into a cylinder of radius 1 cm. Volume of sphere $=\frac43\pi(27)=<<4/3*27:.0f>>\pi$ cm$^3$. Cylinder volume $=\pi(1)^2h$, so $h = <<4/3*27:.0f>>$ cm. A cone of $r=3$, $h=4$ has $l=<<(9+16)**0.5:.0f>>$ and curved area $\pi\cdot3\cdot5=15\pi$.""")
M(c,"mean-median-mode","school","Mean, median and mode",["statistics","measures of central tendency","माध्य","माध्यिका","बहुलक"],
 [r"$\bar x=\frac{\sum f_ix_i}{\sum f_i}$",r"$\text{median}=l+\frac{n/2-cf}{f}\,h$",r"$\text{mode}=l+\frac{f_1-f_0}{2f_1-f_0-f_2}\,h$",r"$\text{mode}=3\,\text{median}-2\,\text{mean}$"],
 r"""The **mean** is the balance point of the data, the **median** is the middle value of ordered data, and the **mode** is the most frequent value. For grouped data use class marks with frequencies for the mean, and the cumulative-frequency table to locate the median class. The mean is pulled by extreme values, the median is not, which is why income data are reported by median. The empirical relation $\text{mode}=3\,\text{median}-2\,\text{mean}$ holds approximately for moderately skewed data.

Common misconception: taking the median without sorting first, or averaging the class limits instead of using class marks.

Example: for 4, 8, 6, 10, 12, 6, the sorted list is 4, 6, 6, 8, 10, 12; mean $=<<(4+8+6+10+12+6)/6:.2f>>$, median $=<<(6+8)/2:.0f>>$, mode $=6$. If the mean is 24 and the median 22, the empirical mode is $3(22)-2(24)=<<3*22-2*24:.0f>>$.""")
M(c,"polynomials-remainder-factor","school","Polynomials, remainder and factor theorems",["polynomial","zeroes of a polynomial","factorisation","बहुपद","शेषफल प्रमेय"],
 [r"$p(x)=(x-a)q(x)+p(a)$",r"$\alpha+\beta=-\frac ba,\ \alpha\beta=\frac ca$",r"$a^3+b^3=(a+b)(a^2-ab+b^2)$"],
 r"""When a polynomial $p(x)$ is divided by $x-a$, the remainder is $p(a)$ (remainder theorem), and $x-a$ is a factor exactly when $p(a)=0$ (factor theorem). The zeroes of $p(x)$ are the $x$-coordinates where its graph meets the $x$-axis, so a degree-$n$ polynomial has at most $n$ real zeroes. For $ax^2+bx+c$ the sum of zeroes is $-b/a$ and the product is $c/a$; these let you build a quadratic from its roots without finding them.

Common misconception: confusing the divisor $x-a$ with its root, so that the remainder on dividing by $x+2$ is wrongly computed as $p(2)$ instead of $p(-2)$.

Example: $p(x)=x^3-6x^2+11x-6$. Then $p(1)=<<1-6+11-6>>$, so $x-1$ is a factor, and $p(x)=(x-1)(x-2)(x-3)$. The remainder on dividing by $x+2$ is $p(-2)=<<(-2)**3-6*4+11*(-2)-6>>$.""")
M(c,"linear-equations-two-variables","school","Linear equations in two variables",["simultaneous equations","substitution method","elimination","दो चर वाले रैखिक समीकरण"],
 [r"$a_1x+b_1y+c_1=0,\ a_2x+b_2y+c_2=0$",r"$\frac{a_1}{a_2}\ne\frac{b_1}{b_2}$: unique solution",r"$\frac{a_1}{a_2}=\frac{b_1}{b_2}\ne\frac{c_1}{c_2}$: no solution"],
 r"""Two linear equations in $x$ and $y$ represent two straight lines. The solution is their point of intersection. If the lines cross, there is a unique solution; if they are parallel, none; if they coincide, infinitely many. Solve by substitution, by elimination (make a coefficient equal and subtract) or by cross-multiplication. Word problems become equations once you name the unknowns and translate each sentence into one equation.

Common misconception: after eliminating one variable, students forget to substitute back to find the other, or check the answer in only one equation.

Example: two pens and three notebooks cost 31 rupees; three pens and one notebook cost 21. From $2p+3n=31$ and $3p+n=21$: multiply the second by 3 to get $9p+3n=63$, subtract to get $7p=<<63-31>>$, so $p=<<(63-31)/7:.0f>>$ and $n=<<21-3*((63-31)/7):.0f>>$. Check: $2(4)+3(9)=<<2*4+3*9>>$.""")
M(c,"exponents-logarithms","JEE-NEET","Exponents and logarithms",["log","laws of logarithms","change of base","लघुगणक","घातांक"],
 [r"$\log_b(xy)=\log_bx+\log_by$",r"$\log_b(x^k)=k\log_bx$",r"$\log_bx=\frac{\log_cx}{\log_cb}$",r"$a^{\log_ax}=x$"],
 r"""A logarithm is the inverse of an exponential: $\log_b x = y$ means $b^y = x$. It requires $x>0$ and $b>0,\ b\ne1$. Logs turn products into sums and powers into multiples, which is why they simplified calculations before calculators and why the decibel, pH and Richter scales are logarithmic. The natural log $\ln$ has base $e$ and the common log has base 10. Equations in the exponent are solved by taking logs of both sides.

Common misconception: $\log(a+b)=\log a+\log b$ is false; only the product rule holds. Also $\log$ of a negative number or zero is undefined in the reals.

Example: solve $3^{x}=50$. Then $x=\frac{\log 50}{\log 3}=\frac{<<math.log10(50):.4f>>}{<<math.log10(3):.4f>>}=<<math.log(50)/math.log(3):.3f>>$. Also $\log_2 8+\log_2 4=<<3+2>>$, equal to $\log_2 32=5$.""")
M(c,"straight-line-geometry","JEE-NEET","Straight lines in coordinate geometry",["slope","distance formula","section formula","equation of a line","सरल रेखा","निर्देशांक ज्यामिति"],
 [r"$d=\sqrt{(x_2-x_1)^2+(y_2-y_1)^2}$",r"$y-y_1=m(x-x_1)$",r"$d=\frac{|Ax_1+By_1+C|}{\sqrt{A^2+B^2}}$",r"$\tan\theta=\left|\frac{m_1-m_2}{1+m_1m_2}\right|$"],
 r"""A line is fixed by a point and a slope $m=\tan\theta$. Parallel lines have equal slopes and perpendicular lines satisfy $m_1m_2=-1$. The perpendicular distance from a point to a line uses the formula above, and the distance between parallel lines $Ax+By+C_1=0$ and $Ax+By+C_2=0$ is $\frac{|C_1-C_2|}{\sqrt{A^2+B^2}}$. The section formula gives the point dividing a segment in ratio $m:n$.

Common misconception: using the distance formula with the equation not in the form $Ax+By+C=0$, or forgetting the modulus.

Example: distance of $(3,4)$ from $3x+4y-5=0$ is $\frac{|9+16-5|}{\sqrt{9+16}}=\frac{<<9+16-5>>}{<<(9+16)**0.5:.0f>>}=<<(9+16-5)/(9+16)**0.5:.0f>>$. The slope of the line through $(1,2)$ and $(4,8)$ is $\frac{8-2}{4-1}=<<(8-2)/(4-1):.0f>>$, so a perpendicular line has slope $-\frac12$.""")
M(c,"circle-geometry","JEE-NEET","Circles in coordinate geometry",["equation of circle","tangent to a circle","radical axis","वृत्त"],
 [r"$(x-h)^2+(y-k)^2=r^2$",r"$x^2+y^2+2gx+2fy+c=0,\ r=\sqrt{g^2+f^2-c}$",r"$\text{tangent length}=\sqrt{x_1^2+y_1^2+2gx_1+2fy_1+c}$",r"line tangent iff $d=r$"],
 r"""A circle is the set of points at distance $r$ from a centre. The general form has centre $(-g,-f)$ and radius $\sqrt{g^2+f^2-c}$, which must be real. A line meets a circle in two points, one (tangent) or none according as the perpendicular distance from the centre is less than, equal to or greater than $r$. The tangent at a point is perpendicular to the radius there. The length of a tangent from an external point is the square root of the circle's expression evaluated at that point.

Common misconception: reading the centre as $(g,f)$ instead of $(-g,-f)$.

Example: $x^2+y^2-6x+8y-24=0$ has $g=-3$, $f=4$, so centre $(3,-4)$ and radius $\sqrt{9+16+24}=<<(9+16+24)**0.5:.0f>>$. The tangent length from $(10,0)$ is $\sqrt{100-60-24}=<<(100-60-24)**0.5:.0f>>$.""")
M(c,"sets-relations-functions","JEE-NEET","Sets, relations and functions",["domain and range","one-one onto","bijection","समुच्चय","संबंध और फलन"],
 [r"$n(A\cup B)=n(A)+n(B)-n(A\cap B)$",r"$|A\times B|=|A||B|$",r"$f$ invertible $\iff$ one-one and onto"],
 r"""A set is a collection of distinct objects. A relation from $A$ to $B$ is a subset of $A\times B$. A function is a relation in which every element of the domain has exactly one image. It is **one-one** if different inputs give different outputs and **onto** if every element of the codomain is hit; a function that is both has an inverse. A relation on a set is an *equivalence relation* when it is reflexive, symmetric and transitive, and it splits the set into disjoint classes.

Common misconception: confusing codomain with range. The range is the set of actual outputs, and a function can fail to be onto because the range is smaller than the codomain.

Example: for $f(x)=x^2$ on all reals, $f(2)=f(-2)$, so $f$ is not one-one, and negative numbers are never output, so it is not onto the reals. The number of functions from a 3-element set to a 2-element set is $2^3=<<2**3>>$, of which $<<2**3-2>>$ are onto.""")
M(c,"vectors-dot-cross","JEE-NEET","Vectors: dot and cross products",["scalar product","vector product","triple product","सदिश","अदिश गुणनफल"],
 [r"$\vec a\cdot\vec b=ab\cos\theta$",r"$|\vec a\times\vec b|=ab\sin\theta$",r"$\text{area}_\triangle=\tfrac12|\vec a\times\vec b|$",r"$[\vec a\ \vec b\ \vec c]=\vec a\cdot(\vec b\times\vec c)$"],
 r"""The dot product gives a scalar and measures how much two vectors point the same way; it is zero for perpendicular vectors. The cross product gives a vector perpendicular to both, with magnitude equal to the area of the parallelogram they span; it is zero for parallel vectors and anti-commutative, $\vec a\times\vec b=-\vec b\times\vec a$. In components, the cross product is the determinant of a $3\times3$ array. The scalar triple product is the volume of the parallelepiped.

Common misconception: treating the cross product as commutative, or writing a dot product of two vectors as a vector.

Example: $\vec a=(1,2,3)$ and $\vec b=(2,1,0)$. Dot product $=<<1*2+2*1+3*0>>$. Cross product $=(2\cdot0-3\cdot1,\ 3\cdot2-1\cdot0,\ 1\cdot1-2\cdot2)=(-3,6,-3)$, magnitude $\sqrt{54}=<<54**0.5:.3f>>$, so the triangle with these sides has area $<<54**0.5/2:.3f>>$.""")
M(c,"lines-planes-3d","JEE-NEET","Lines and planes in three dimensions",["3D geometry","direction ratios","equation of a plane","skew lines","त्रिविमीय ज्यामिति"],
 [r"$\frac{x-x_1}{l}=\frac{y-y_1}{m}=\frac{z-z_1}{n}$",r"$ax+by+cz=d$",r"$d=\frac{|ax_1+by_1+cz_1-d|}{\sqrt{a^2+b^2+c^2}}$",r"$\cos\theta=\frac{\vec b_1\cdot\vec b_2}{|\vec b_1||\vec b_2|}$"],
 r"""A line in space is a point plus a direction (direction ratios $l,m,n$); a plane is a point plus a normal vector $(a,b,c)$. The angle between two lines is the angle between their directions, and the angle between a line and a plane is the complement of the angle between the line and the normal. Two lines in space need not meet: if they are neither parallel nor intersecting they are **skew**, and their shortest distance is $\frac{|(\vec a_2-\vec a_1)\cdot(\vec b_1\times\vec b_2)|}{|\vec b_1\times\vec b_2|}$.

Common misconception: assuming that non-parallel lines in 3D must intersect, which is true only in a plane.

Example: the distance of $(1,2,3)$ from the plane $2x+2y+z=3$... first find $2+4+3-3=<<2+4+3-3>>$, divide by $\sqrt{4+4+1}=<<(4+4+1)**0.5:.0f>>$, giving $<<(2+4+3-3)/3:.0f>>$.""")
M(c,"am-gm-inequality","JEE-NEET","AM-GM inequality and optimisation",["arithmetic mean geometric mean","Cauchy-Schwarz","inequalities","असमिका"],
 [r"$\frac{a_1+\cdots+a_n}{n}\ge\sqrt[n]{a_1\cdots a_n}$",r"$(a\cdot b)^2\le|a|^2|b|^2$"],
 r"""For non-negative numbers the arithmetic mean is at least the geometric mean, with equality only when all numbers are equal. It is the fastest way to find a minimum or maximum when the product or the sum is fixed: a fixed sum maximises the product when the parts are equal, and a fixed product minimises the sum in the same case. Always check that the equality condition can actually be met, otherwise the bound is not attained.

Common misconception: applying AM-GM to quantities that can be negative; it needs non-negative terms.

Example: minimise $x+\frac{4}{x}$ for $x>0$. By AM-GM $x+\frac4x\ge2\sqrt{4}=<<2*4**0.5:.0f>>$, with equality at $x=\frac4x$, that is $x=2$. A rectangle of perimeter 40 m has the largest area when it is a square of side 10 m, area $<<10*10>>$ m$^2$, versus $<<12*8>>$ m$^2$ for 12 by 8.""")
M(c,"probability-basics","school","Probability basics and axioms",["sample space","events","addition rule","independent events","प्रायिकता"],
 [r"$P(E)=\frac{\text{favourable}}{\text{total}}$",r"$P(A\cup B)=P(A)+P(B)-P(A\cap B)$",r"$P(A^c)=1-P(A)$",r"independent: $P(A\cap B)=P(A)P(B)$"],
 r"""Probability is a number between 0 and 1 measuring how likely an event is. With equally likely outcomes it is favourable cases over all cases, so the first job is to list the sample space correctly. The complement rule is often quickest ("at least one" = 1 minus "none"). Events are independent when one does not change the probability of the other, and for independent events probabilities multiply; mutually exclusive events cannot happen together, and are not the same thing as independent.

Common misconception: the gambler's fallacy. A fair coin that has shown five heads is still 50% likely to show heads next.

Example: two fair dice. The sum 8 occurs in 5 of 36 outcomes (2+6, 3+5, 4+4, 5+3, 6+2), so $P=\frac{5}{36}=<<5/36:.4f>>$. Probability of at least one six $=1-\left(\frac56\right)^2=<<1-(5/6)**2:.4f>>$.""")
M(c,"area-under-curves","JEE-NEET","Area under curves using integration",["area between curves","definite integral application","वक्रों के बीच का क्षेत्रफल"],
 [r"$A=\int_a^b|f(x)|\,dx$",r"$A=\int_a^b[f(x)-g(x)]\,dx$ for $f\ge g$",r"$A=\int_c^d x\,dy$"],
 r"""The definite integral adds up thin strips: the area between a curve and the $x$-axis from $a$ to $b$ is $\int_a^b f\,dx$ when $f\ge0$. If the curve dips below the axis the integral counts that part as negative, so split at the zeroes and add absolute values for true area. For the area between two curves, find their intersection points first, decide which is on top and integrate top minus bottom. Sometimes integrating with respect to $y$ is far simpler.

Common misconception: reading a zero value of $\int_0^{2\pi}\sin x\,dx$ as "zero area". The positive and negative halves cancel; the actual area is 4.

Example: area between $y=x^2$ and $y=x$: they meet at $x=0,1$, and $x\ge x^2$ there, so $A=\int_0^1(x-x^2)dx=\frac12-\frac13=<<1/2-1/3:.4f>>$ square units.""")
M(c,"differentiation-rules","JEE-NEET","Differentiation rules: product, quotient and chain",["chain rule","product rule","implicit differentiation","logarithmic differentiation","अवकलन","श्रृंखला नियम"],
 [r"$(uv)'=u'v+uv'$",r"$\left(\frac uv\right)'=\frac{u'v-uv'}{v^2}$",r"$\frac{d}{dx}f(g(x))=f'(g(x))\,g'(x)$",r"$\frac{d}{dx}x^x=x^x(1+\ln x)$"],
 r"""Most functions are built by combining simpler ones, and these three rules differentiate any such combination. The chain rule handles composition: differentiate the outer function, keep the inner one, then multiply by the inner derivative. When the variable is in both base and exponent, as in $x^x$, take $\ln$ of both sides first (logarithmic differentiation). For a curve defined implicitly, differentiate both sides with respect to $x$ and treat $y$ as a function of $x$.

Common misconception: using the power rule $nx^{n-1}$ on $x^x$ or on $2^x$. The power rule needs a constant exponent; $\frac{d}{dx}2^x=2^x\ln2$.

Example: $y=x^x$: $\ln y=x\ln x$, so $\frac{y'}{y}=\ln x+1$ and $y'(2)=4(\ln2+1)=<<4*(math.log(2)+1):.4f>>$. For $f=\sin(x^2)$, $f'=2x\cos(x^2)$.""")

# ---------- UG calculus ----------
c = "kb-math-calculus"
M(c,"taylor-maclaurin","UG","Taylor and Maclaurin series",["Taylor series","Maclaurin series","power series","approximation","टेलर श्रेणी"],
 [r"$f(x)=\sum_{n=0}^\infty\frac{f^{(n)}(a)}{n!}(x-a)^n$",r"$e^x=1+x+\frac{x^2}{2!}+\cdots$",r"$\sin x=x-\frac{x^3}{3!}+\frac{x^5}{5!}-\cdots$",r"$\cos x=1-\frac{x^2}{2!}+\frac{x^4}{4!}-\cdots$",r"$\ln(1+x)=x-\frac{x^2}2+\frac{x^3}3-\cdots$"],
 r"""A smooth function near a point can be approximated by a polynomial whose derivatives match those of the function there. The series about $a=0$ is the Maclaurin series. Truncating after the $n$th term gives an approximation whose error is controlled by the next term (Lagrange remainder). Series can be multiplied, added and substituted, which is the fastest way to evaluate limits like $\lim_{x\to0}\frac{\sin x-x}{x^3}$: replace $\sin x$ by $x-\frac{x^3}{6}+\cdots$ and the limit is $-\frac16$.

Common misconception: assuming the series converges for every $x$. $\ln(1+x)$ converges only for $-1<x\le1$.

Example: the coefficient of $x^3$ in $e^x\cos x$ is $\frac{1}{3!}+1\cdot\left(-\frac12\right)\cdot1=\frac16-\frac12=<<1/6-1/2:.4f>>$ (since $\cos x$ has no $x^1$ or $x^3$ term, the $x^3$ terms come from $\frac{x^3}{6}\cdot1$ and $x\cdot(-\frac{x^2}{2})$). Check numerically: $\sin(0.1)\approx0.1-<<0.1**3/6:.6f>>=<<0.1-0.1**3/6:.6f>>$.""")
M(c,"lhopital-indeterminate","UG","Indeterminate forms and L'Hopital's rule",["L'Hospital","0/0 form","limits","अनिर्धारित रूप"],
 [r"$\lim\frac{f}{g}=\lim\frac{f'}{g'}$ if $\frac00$ or $\frac\infty\infty$",r"$\lim_{x\to0}\frac{\sin x}{x}=1$",r"$\lim_{n\to\infty}\left(1+\frac1n\right)^n=e$"],
 r"""A limit of the form $\frac00$ or $\frac{\infty}{\infty}$ can be evaluated by differentiating numerator and denominator separately, repeating while the form persists. Other indeterminate forms ($0\cdot\infty$, $\infty-\infty$, $1^\infty$, $0^0$, $\infty^0$) are first rewritten into a quotient, often by taking logarithms. The rule needs the limit of $f'/g'$ to exist; if it does not, the rule says nothing. Series expansion is an alternative that often avoids repeated differentiation.

Common misconception: using the quotient rule on $f/g$ in L'Hopital's rule. You differentiate the top and bottom separately.

Example: $\lim_{x\to0}\frac{e^x-1-x}{x^2}$ is $\frac00$; one application gives $\frac{e^x-1}{2x}$ which is again $\frac00$; a second gives $\frac{e^x}{2}\to\frac12$. For $x^x$ as $x\to0^+$, $\ln y=x\ln x\to0$, so the limit is $e^0=1$. Numerically $0.001^{0.001}=<<0.001**0.001:.5f>>$.""")
M(c,"integration-techniques","UG","Techniques of integration",["integration by parts","substitution","partial fractions","समाकलन की विधियाँ"],
 [r"$\int u\,dv=uv-\int v\,du$",r"$\int f(g(x))g'(x)\,dx=\int f(u)\,du$",r"$\int\frac{dx}{x^2+a^2}=\frac1a\tan^{-1}\frac xa$"],
 r"""Substitution reverses the chain rule: pick $u$ as the inner function whose derivative is present. Integration by parts reverses the product rule and works best when one factor simplifies on differentiation (choose $u$ by the rule LIATE: logarithm, inverse trig, algebraic, trig, exponential). Rational functions are split by partial fractions. For definite integrals change the limits along with the substitution. The integral of a continuous function always exists, but it may not be expressible in elementary functions, as for $e^{-x^2}$.

Common misconception: forgetting to change the limits, or to add the constant of integration in an indefinite integral.

Example: $\int_0^{\pi}\sin^2x\,dx=\int_0^\pi\frac{1-\cos2x}{2}dx=\frac\pi2=<<math.pi/2:.4f>>$. By parts, $\int_0^1xe^x\,dx=[xe^x-e^x]_0^1=1=<<math.e-math.e+1:.0f>>$.""")
M(c,"improper-integrals-gamma","UG","Improper integrals and the Gamma function",["improper integral","Gamma function","Beta function","convergence of integrals","अनुचित समाकल"],
 [r"$\int_1^\infty\frac{dx}{x^p}$ converges iff $p>1$",r"$\Gamma(n)=\int_0^\infty x^{n-1}e^{-x}dx=(n-1)!$",r"$\Gamma(\tfrac12)=\sqrt\pi$",r"$\int_{-\infty}^\infty e^{-x^2}dx=\sqrt\pi$"],
 r"""An integral is improper when a limit is infinite or the integrand blows up inside the interval. It is defined as a limit of proper integrals and converges if that limit is finite. The $p$-test settles many cases: $\int_1^\infty x^{-p}dx$ converges for $p>1$, while $\int_0^1x^{-p}dx$ converges for $p<1$. The Gamma function extends the factorial to non-integers, $\Gamma(n+1)=n\Gamma(n)$, and appears in probability and physics. The Gaussian integral $\sqrt\pi$ underlies the normal distribution.

Common misconception: $\int_{-1}^{1}\frac{dx}{x}$ is not zero by symmetry; it diverges because $\frac1x$ is not integrable near 0.

Example: $\int_1^\infty x^{-2}dx=1$. $\Gamma(5)=4!=<<24>>$, and $\Gamma(\frac52)=\frac32\cdot\frac12\sqrt\pi=<<1.5*0.5*math.pi**0.5:.4f>>$.""")
M(c,"partial-derivatives-gradient","UG","Partial derivatives and the gradient",["partial differentiation","gradient","directional derivative","multivariable calculus","आंशिक अवकलज"],
 [r"$\frac{\partial f}{\partial x}$ (hold $y$ fixed)",r"$\nabla f=\left(\frac{\partial f}{\partial x},\frac{\partial f}{\partial y},\frac{\partial f}{\partial z}\right)$",r"$D_{\hat u}f=\nabla f\cdot\hat u$",r"$df=f_xdx+f_ydy$"],
 r"""For a function of several variables, a partial derivative measures the rate of change along one axis while the others are held fixed. The gradient collects them into a vector pointing in the direction of steepest increase, with magnitude equal to that steepest rate; it is perpendicular to level curves. The directional derivative along a unit vector $\hat u$ is $\nabla f\cdot\hat u$. Critical points have $\nabla f=0$, and the second-derivative (Hessian) test classifies them. If mixed partials are continuous, $f_{xy}=f_{yx}$.

Common misconception: the directional derivative uses a *unit* vector; forgetting to normalise gives a wrong magnitude.

Example: $f=x^2y+y^3$ at $(1,2)$: $f_x=2xy=<<2*1*2>>$, $f_y=x^2+3y^2=<<1+3*4>>$, so $\nabla f=(4,13)$. The rate of change toward $(3,4)/5$ is $\frac{4\cdot3+13\cdot4}{5}=<<(4*3+13*4)/5:.1f>>$.""")
M(c,"multiple-integrals","UG","Double and triple integrals",["double integral","Jacobian","polar coordinates","change of variables","बहु समाकल"],
 [r"$\iint f\,dA=\int\!\!\int f\,dx\,dy$",r"polar: $dA=r\,dr\,d\theta$",r"spherical: $dV=r^2\sin\phi\,dr\,d\phi\,d\theta$",r"$\int_{-\infty}^\infty e^{-x^2}dx=\sqrt\pi$ via polar"],
 r"""A double integral sums a function over a plane region; iterated integration evaluates it one variable at a time (Fubini's theorem allows either order for nice functions). Choose the order so the inner limits are simple, and switch to polar coordinates for circular regions, remembering the extra factor $r$ in the area element. Volumes, masses, centres of mass and moments of inertia are all multiple integrals. The Jacobian determinant is the scale factor when changing variables.

Common misconception: forgetting the Jacobian factor $r$ when converting to polar coordinates.

Example: the area of a disc of radius $R=2$ is $\int_0^{2\pi}\!\int_0^R r\,dr\,d\theta=\pi R^2=<<math.pi*4:.4f>>$. The volume under $z=x+y$ over the unit square is $\int_0^1\!\int_0^1(x+y)\,dx\,dy=<<0.5+0.5:.1f>>$.""")
M(c,"series-convergence-tests","UG","Convergence tests for infinite series",["ratio test","comparison test","p-series","alternating series","श्रेणी अभिसरण"],
 [r"$\sum\frac1{n^p}$ converges iff $p>1$",r"ratio: $L=\lim\left|\frac{a_{n+1}}{a_n}\right|$; $L<1$ converges",r"$\sum ar^n=\frac{a}{1-r}$",r"alternating: $a_n\downarrow0\Rightarrow$ converges"],
 r"""A series converges if its partial sums approach a finite limit. A necessary condition is that the terms tend to zero, but it is *not sufficient*: the harmonic series $\sum\frac1n$ diverges even though $\frac1n\to0$. Use the $p$-series and geometric series as benchmarks, the comparison test to bound a series between known ones, the ratio test for factorials and exponentials, and the alternating series test when signs alternate and terms decrease to zero. Absolute convergence implies convergence; a series that converges but not absolutely is conditionally convergent.

Common misconception: concluding convergence just because $a_n\to0$.

Example: $\sum\frac{1}{n^2}=\frac{\pi^2}{6}\approx<<math.pi**2/6:.4f>>$ converges ($p=2$), while $\sum\frac{1}{\sqrt n}$ diverges ($p=\frac12$). For $\sum\frac{2^n}{n!}$ the ratio is $\frac{2}{n+1}\to0<1$, so it converges, to $e^2-1\approx<<math.e**2-1:.3f>>$ from $n=1$.""")
M(c,"mvt-ftc","UG","Mean value theorem and the fundamental theorem of calculus",["Rolle's theorem","mean value theorem","FTC","अवकलन माध्यमान प्रमेय","कलन का मूल प्रमेय"],
 [r"$\exists c:\ f'(c)=\frac{f(b)-f(a)}{b-a}$",r"$\frac{d}{dx}\int_a^xf(t)\,dt=f(x)$",r"$\int_a^bf\,dx=F(b)-F(a)$"],
 r"""The mean value theorem says that if $f$ is continuous on $[a,b]$ and differentiable on $(a,b)$, at some point the instantaneous slope equals the average slope; Rolle's theorem is the special case $f(a)=f(b)$ with $f'(c)=0$. Consequences: a function with zero derivative on an interval is constant, and a positive derivative means increasing. The fundamental theorem of calculus connects the two halves of calculus: integration accumulates, differentiation measures the rate, and they undo each other. Both hypotheses of the mean value theorem matter.

Common misconception: applying the theorem to $f(x)=|x|$ on $[-1,1]$, which is not differentiable at 0, so the conclusion can fail.

Example: for $f(x)=x^2$ on $[1,3]$ the average slope is $\frac{9-1}{2}=<<(9-1)/2:.0f>>$, and $f'(c)=2c=4$ gives $c=2\in(1,3)$. Also $\frac{d}{dx}\int_0^{x}t^2dt=x^2$.""")
M(c,"vector-calculus","UG","Divergence, curl and the integral theorems",["divergence","curl","Stokes theorem","Gauss divergence theorem","Green's theorem","अपसरण","कर्ल"],
 [r"$\nabla\cdot\vec F=\frac{\partial F_x}{\partial x}+\frac{\partial F_y}{\partial y}+\frac{\partial F_z}{\partial z}$",r"$\nabla\times\vec F$ (determinant form)",r"$\oint_S\vec F\cdot d\vec A=\iiint_V\nabla\cdot\vec F\,dV$",r"$\oint_C\vec F\cdot d\vec l=\iint_S(\nabla\times\vec F)\cdot d\vec A$"],
 r"""Divergence measures how much a vector field spreads out from a point (a source or sink); curl measures its local rotation. The divergence theorem converts the outward flux through a closed surface into the integral of the divergence over the enclosed volume, and Stokes' theorem converts circulation around a loop into the flux of the curl through any surface it bounds. Green's theorem is the planar case. These theorems are the mathematical basis of Gauss's law and Faraday's law in electromagnetism. A field with zero curl is conservative (has a potential), and one with zero divergence is solenoidal.

Common misconception: the curl and the divergence are different objects; the curl is a vector, the divergence a scalar.

Example: for $\vec F=(x,y,z)$, $\nabla\cdot\vec F=<<1+1+1>>$ and $\nabla\times\vec F=0$. The flux through a sphere of radius 2 is $3\cdot\frac43\pi(8)=<<3*4/3*math.pi*8:.2f>>$.""")

# ---------- UG linear algebra ----------
c = "kb-math-linalg"
M(c,"matrix-inverse-elimination","UG","Matrix operations, inverse and Gaussian elimination",["Gauss elimination","inverse of a matrix","systems of linear equations","आव्यूह","गाउस विलोपन"],
 [r"$AA^{-1}=I$",r"$A^{-1}=\frac{1}{\det A}\operatorname{adj}A$",r"$(AB)^{-1}=B^{-1}A^{-1}$",r"$(AB)^T=B^TA^T$",r"$\det(AB)=\det A\det B$"],
 r"""Matrix multiplication composes linear maps and is not commutative in general. A square matrix is invertible exactly when its determinant is nonzero. To solve $A\vec x=\vec b$, Gaussian elimination reduces the augmented matrix to row echelon form by row swaps, scaling and adding a multiple of one row to another, then back-substitutes; this is faster and numerically safer than computing $A^{-1}$. A system has no solution, one solution or infinitely many according to the pivot structure.

Common misconception: assuming $(AB)^{-1}=A^{-1}B^{-1}$; the order reverses.

Example: $A=\begin{pmatrix}2&1\\1&3\end{pmatrix}$, $\det A=<<2*3-1*1>>$, so $A^{-1}=\frac15\begin{pmatrix}3&-1\\-1&2\end{pmatrix}$. The $3\times3$ matrix with rows (2,1,0), (1,3,1), (0,1,4) has determinant $2(12-1)-1(4-0)=<<2*(12-1)-1*(4-0)>>$.""")
M(c,"rank-nullity-vector-spaces","UG","Vector spaces, basis, rank and nullity",["linear independence","basis","dimension","rank-nullity theorem","column space","null space","सदिश समष्टि","आधार"],
 [r"vectors independent iff $\sum c_iv_i=0\Rightarrow$ all $c_i=0$",r"$\operatorname{rank}A+\operatorname{nullity}A=n$",r"$\dim V=$ number of basis vectors"],
 r"""A vector space is a set closed under addition and scalar multiplication. Vectors are *linearly independent* when the only combination giving zero is the trivial one; a *basis* is an independent set that spans the space, and the number of vectors in any basis is the dimension. The rank of a matrix is the number of pivots, equal to the dimension of its column space. The rank-nullity theorem says rank plus the dimension of the null space (solutions of $A\vec x=0$) equals the number of columns. For $n$ vectors in $\mathbb R^n$, independence is equivalent to a nonzero determinant.

Common misconception: thinking rank is the number of nonzero entries; it is the number of independent rows, found after row reduction.

Example: the matrix with rows (1,2,3), (2,4,6), (1,0,1) has second row $=2\times$ first row, so the rank is $<<2>>$, and its nullity is $3-2=<<1>>$.""")
M(c,"eigenvalues-diagonalisation","UG","Eigenvalues, eigenvectors and diagonalisation",["eigenvalue","eigenvector","characteristic equation","diagonalization","आइगेन मान","आइगेन सदिश"],
 [r"$A\vec v=\lambda\vec v$",r"$\det(A-\lambda I)=0$",r"$\sum\lambda_i=\operatorname{tr}A,\ \prod\lambda_i=\det A$",r"$A=PDP^{-1}$"],
 r"""An eigenvector of $A$ is a nonzero vector whose direction is unchanged by $A$, only scaled by the eigenvalue $\lambda$. Eigenvalues are the roots of the characteristic polynomial $\det(A-\lambda I)$. Their sum is the trace and their product the determinant, a quick check. If $A$ has $n$ independent eigenvectors it can be diagonalised, $A=PDP^{-1}$, which makes powers easy: $A^k=PD^kP^{-1}$. Symmetric matrices always have real eigenvalues and orthogonal eigenvectors.

Common misconception: believing every matrix can be diagonalised. A defective matrix like $\begin{pmatrix}1&1\\0&1\end{pmatrix}$ cannot.

Example: $A=\begin{pmatrix}4&1\\2&3\end{pmatrix}$ has trace 7 and determinant 10, so $\lambda^2-7\lambda+10=0$, giving $\lambda=<<(7+(49-40)**0.5)/2:.0f>>$ and $<<(7-(49-40)**0.5)/2:.0f>>$. For $\begin{pmatrix}2&1\\1&2\end{pmatrix}$ the eigenvalues are 3 and 1.""")
M(c,"orthogonality-projections","UG","Orthogonality, projections and least squares",["Gram-Schmidt","orthogonal projection","least squares","normal equations","लंबकोणीयता"],
 [r"$\operatorname{proj}_{\vec u}\vec v=\frac{\vec v\cdot\vec u}{\vec u\cdot\vec u}\vec u$",r"$A^TA\hat x=A^T\vec b$",r"$Q^TQ=I$"],
 r"""Two vectors are orthogonal when their dot product is zero. The projection of $\vec v$ onto $\vec u$ is the closest point on that line to $\vec v$, and the leftover part is orthogonal to $\vec u$. Gram-Schmidt builds an orthogonal basis from any basis by subtracting projections. When $A\vec x=\vec b$ has no exact solution (more equations than unknowns), the least-squares solution minimises $\|A\vec x-\vec b\|$ and solves the normal equations $A^TA\hat x=A^T\vec b$. This is how a line is fitted to data.

Common misconception: orthogonal is not the same as independent; independent vectors need not be at right angles.

Example: project $\vec v=(3,4)$ on $\vec u=(1,0)$: $\frac{3}{1}(1,0)=(3,0)$. Fit $y=mx$ through $(1,2),(2,3),(3,5)$: $m=\frac{\sum xy}{\sum x^2}=\frac{<<1*2+2*3+3*5>>}{<<1+4+9>>}=<<(1*2+2*3+3*5)/(1+4+9):.3f>>$.""")
M(c,"svd-linear-maps","UG","Linear transformations and the singular value decomposition",["SVD","linear map","change of basis","singular values","रैखिक रूपांतरण"],
 [r"$T(a\vec u+b\vec v)=aT\vec u+bT\vec v$",r"$A=U\Sigma V^T$",r"$\sigma_i=\sqrt{\lambda_i(A^TA)}$",r"$\|A\|_2=\sigma_{\max}$"],
 r"""A linear transformation maps vectors to vectors while preserving addition and scaling; each is represented by a matrix once a basis is chosen, and a change of basis conjugates the matrix, $B=P^{-1}AP$. Every real matrix, square or not, has a singular value decomposition: rotate (by $V^T$), stretch along axes by non-negative singular values, then rotate again ($U$). The number of nonzero singular values is the rank. Truncating small singular values gives the best low-rank approximation, used in image compression and recommender systems.

Common misconception: singular values are not the eigenvalues of $A$ (they coincide only for symmetric positive semidefinite matrices).

Example: $A=\begin{pmatrix}3&0\\0&-2\end{pmatrix}$ has eigenvalues 3 and $-2$ but singular values $<<3>>$ and $<<2>>$, because the sign is absorbed into the rotation. Its $\|A\|_2$ is 3.""")

# ---------- UG probability and statistics ----------
c = "kb-math-stats"
M(c,"random-variables-expectation","UG","Random variables, expectation and variance",["expected value","variance","standard deviation","PMF","PDF","CDF","प्रत्याशा","प्रसरण"],
 [r"$E[X]=\sum xp(x)=\int xf(x)dx$",r"$\operatorname{Var}X=E[X^2]-(E[X])^2$",r"$E[aX+b]=aE[X]+b$",r"$\operatorname{Var}(aX+b)=a^2\operatorname{Var}X$"],
 r"""A random variable assigns a number to each outcome. Its distribution is given by a probability mass function (discrete) or density function (continuous), and by the cumulative distribution function $F(x)=P(X\le x)$. The expectation is the long-run average; variance measures spread and its square root, the standard deviation, has the units of $X$. Expectation is linear even without independence; variance adds only for independent (or uncorrelated) variables.

Common misconception: $E[X^2]\ne(E[X])^2$ in general; their difference is exactly the variance.

Example: for a fair die, $E[X]=\frac{1+2+\cdots+6}{6}=<<3.5>>$, $E[X^2]=\frac{91}{6}=<<91/6:.4f>>$, so $\operatorname{Var}X=<<91/6-3.5**2:.4f>>$, standard deviation $<<(91/6-3.5**2)**0.5:.3f>>$. For $Y=2X+1$, $E[Y]=8$.""")
M(c,"binomial-poisson-distributions","UG","Binomial and Poisson distributions",["binomial distribution","Poisson distribution","द्विपद बंटन","पॉइसन बंटन"],
 [r"$P(X=k)=\binom nkp^k(1-p)^{n-k}$",r"$E=np,\ \operatorname{Var}=np(1-p)$",r"$P(X=k)=\frac{e^{-\lambda}\lambda^k}{k!}$",r"Poisson: $E=\operatorname{Var}=\lambda$"],
 r"""The binomial distribution counts successes in $n$ independent trials, each with success probability $p$. The Poisson distribution counts events in a fixed interval when events occur independently at a constant average rate $\lambda$; it approximates the binomial when $n$ is large and $p$ small with $\lambda=np$. Check the assumptions: trials must be independent with the same $p$, otherwise the binomial model fails.

Common misconception: using the binomial formula for sampling without replacement from a small population; that is the hypergeometric distribution.

Example: a fair coin is tossed 10 times; $P(X=3)=\binom{10}{3}(0.5)^{10}=<<comb(10,3)/2**10:.4f>>$. With $p=0.3$, $P(X=3)=<<comb(10,3)*0.3**3*0.7**7:.4f>>$. If a call centre gets 4 calls a minute on average, $P(\text{no call})=e^{-4}=<<math.exp(-4):.4f>>$.""")
M(c,"normal-distribution-clt","UG","Normal distribution and the central limit theorem",["Gaussian distribution","z-score","CLT","bell curve","सामान्य बंटन","केंद्रीय सीमा प्रमेय"],
 [r"$f(x)=\frac{1}{\sigma\sqrt{2\pi}}e^{-(x-\mu)^2/2\sigma^2}$",r"$z=\frac{x-\mu}{\sigma}$",r"$\bar X\approx N(\mu,\sigma^2/n)$",r"68-95-99.7 rule"],
 r"""The normal distribution is the bell-shaped distribution fixed by its mean $\mu$ and standard deviation $\sigma$. Standardising with $z=\frac{x-\mu}{\sigma}$ turns any normal probability into one from the standard normal table. The central limit theorem says that the mean of many independent samples is approximately normal, with standard deviation $\sigma/\sqrt n$, whatever the original distribution (provided the variance is finite). This is why the normal appears everywhere in measurement and why larger samples give tighter estimates.

Common misconception: the CLT does not say the data themselves become normal, only the distribution of the sample mean.

Example: heights with $\mu=50$ and $\sigma=10$: $P(X>70)$ has $z=2$, so $P=\frac12\left[1-\operatorname{erf}\left(\frac{2}{\sqrt2}\right)\right]=<<0.5*(1-math.erf(2/2**0.5)):.5f>>$. The mean of 25 such values has standard deviation $\frac{10}{\sqrt{25}}=<<10/25**0.5:.0f>>$.""")
M(c,"hypothesis-testing-confidence","UG","Hypothesis testing and confidence intervals",["z-test","t-test","p-value","confidence interval","null hypothesis","परिकल्पना परीक्षण"],
 [r"$\bar x\pm z^*\frac{\sigma}{\sqrt n}$",r"$z=\frac{\bar x-\mu_0}{\sigma/\sqrt n}$",r"$t=\frac{\bar x-\mu_0}{s/\sqrt n}$ with $n-1$ df",r"$z^*_{95\%}=1.96$"],
 r"""A confidence interval gives a range of plausible values for a population parameter; a 95% interval means the *procedure* captures the true value in 95% of repeated samples. A hypothesis test starts from a null hypothesis $H_0$, computes a test statistic, and reports the p-value, the probability of a result at least as extreme if $H_0$ were true. A small p-value is evidence against $H_0$; it is not the probability that $H_0$ is true. Use the $t$ distribution when $\sigma$ is estimated from a small sample.

Common misconception: "p = 0.03 means a 3% chance the null hypothesis is true" is wrong.

Example: $n=100$, $\bar x=52$, $\sigma=10$: standard error $=<<10/100**0.5:.0f>>$, 95% interval $52\pm1.96=[<<52-1.96:.2f>>,<<52+1.96:.2f>>]$. Testing $H_0:\mu=50$ gives $z=<<(52-50)/(10/100**0.5):.0f>>$, two-sided $p\approx<<2*(0.5*(1-math.erf(2/2**0.5))):.4f>>$.""")
M(c,"regression-correlation","UG","Correlation and linear regression",["least squares line","Pearson correlation","coefficient of determination","सहसंबंध","समाश्रयण"],
 [r"$r=\frac{\operatorname{Cov}(X,Y)}{\sigma_X\sigma_Y}$",r"$\hat y=a+bx,\ b=\frac{\sum(x-\bar x)(y-\bar y)}{\sum(x-\bar x)^2}$",r"$a=\bar y-b\bar x$",r"$R^2=r^2$"],
 r"""Correlation $r\in[-1,1]$ measures the strength of a *linear* relationship; regression fits the line that minimises the sum of squared vertical errors. The slope equals $r\,\frac{s_y}{s_x}$ and the line always passes through $(\bar x,\bar y)$. $R^2$ is the fraction of variance in $y$ explained by $x$. Always plot the data: outliers and curved relationships can make $r$ misleading, and extrapolating beyond the data range is unreliable.

Common misconception: correlation is not causation, and $r=0$ does not mean "no relationship", only no linear one ($y=x^2$ on symmetric $x$ has $r=0$).

Example: data $(1,2),(2,3),(3,5)$: $\bar x=2$, $\bar y=<<10/3:.3f>>$, $b=\frac{(-1)(-1.333)+0+(1)(1.667)}{2}=<<((-1)*(2-10/3)+(1)*(5-10/3))/2:.3f>>$, and $a=<<10/3-1.5*2:.3f>>$.""")
M(c,"joint-distributions-covariance","UG","Joint distributions, covariance and independence",["covariance","joint distribution","marginal distribution","conditional expectation","संयुक्त बंटन"],
 [r"$\operatorname{Cov}(X,Y)=E[XY]-E[X]E[Y]$",r"$\operatorname{Var}(X+Y)=\operatorname{Var}X+\operatorname{Var}Y+2\operatorname{Cov}(X,Y)$",r"independent $\Rightarrow$ Cov $=0$"],
 r"""The joint distribution describes two random variables together; summing or integrating out one gives the marginal of the other. $X$ and $Y$ are independent exactly when the joint factorises into the product of marginals. Covariance measures how the two vary together, and the variance of a sum picks up twice the covariance. Independence implies zero covariance but the converse is false: $X$ uniform on $\{-1,0,1\}$ and $Y=X^2$ have zero covariance yet $Y$ is determined by $X$.

Common misconception: "uncorrelated means independent" holds only for jointly normal variables.

Example: two fair dice, $X$, $Y$ independent: $\operatorname{Var}(X+Y)=<<2*(91/6-3.5**2):.4f>>$. If instead $Y=X$, $\operatorname{Var}(X+Y)=\operatorname{Var}(2X)=4\cdot<<91/6-3.5**2:.4f>>=<<4*(91/6-3.5**2):.4f>>$.""")

# ---------- UG differential equations ----------
c = "kb-math-ode"
M(c,"first-order-odes","UG","First-order differential equations",["separable equation","integrating factor","exact equation","ODE","अवकल समीकरण","प्रथम कोटि"],
 [r"separable: $\frac{dy}{dx}=f(x)g(y)\Rightarrow\int\frac{dy}{g}=\int f\,dx$",r"linear: $y'+Py=Q$, $\mu=e^{\int P\,dx}$, $(\mu y)'=\mu Q$",r"$y'=ky\Rightarrow y=y_0e^{kx}$"],
 r"""A differential equation relates a function to its derivatives; its order is the highest derivative. A first-order equation is **separable** when the variables can be moved to opposite sides, and **linear** when it has the form $y'+P(x)y=Q(x)$, solved by multiplying by the integrating factor $\mu=e^{\int P\,dx}$. The general solution has one arbitrary constant, fixed by an initial condition. Exponential growth and decay, cooling and RC circuits are all of this type.

Common misconception: dividing by $g(y)$ can lose constant solutions where $g(y)=0$; check them separately.

Example: $y'=2y$, $y(0)=3$ gives $y=3e^{2x}$, so $y(1)=3e^2=<<3*math.e**2:.3f>>$. Newton cooling: $T'=-k(T-20)$ with $T(0)=80$ and $k=0.1$ per minute gives $T(10)=20+60e^{-1}=<<20+60*math.exp(-1):.2f>>$ degrees.""")
M(c,"second-order-linear-odes","UG","Second-order linear ODEs with constant coefficients",["characteristic equation","complementary function","damped oscillator","द्वितीय कोटि समीकरण"],
 [r"$ay''+by'+cy=0$; try $y=e^{rx}$: $ar^2+br+c=0$",r"distinct real: $y=C_1e^{r_1x}+C_2e^{r_2x}$",r"repeated: $y=(C_1+C_2x)e^{rx}$",r"complex $\alpha\pm i\beta$: $y=e^{\alpha x}(C_1\cos\beta x+C_2\sin\beta x)$"],
 r"""Substituting $y=e^{rx}$ turns the equation into the characteristic quadratic, and the nature of its roots fixes the form of the solution: real distinct roots give exponentials, a repeated root adds a factor $x$, and complex roots give oscillation under an exponential envelope. For a forced equation, the general solution is the complementary function plus a particular solution (found by undetermined coefficients). A mass on a spring with damping is the standard physical example: complex roots mean underdamped oscillation, a repeated root is critical damping.

Common misconception: a particular solution does not need two constants; the two constants come from the complementary function and are fixed by two initial conditions.

Example: $y''+4y=0$ has $r=\pm2i$, so $y=C_1\cos2x+C_2\sin2x$; with $y(0)=0$, $y'(0)=2$ we get $C_1=0$, $C_2=1$, so $y=\sin2x$ and $y(\pi/4)=<<math.sin(2*math.pi/4):.0f>>$.""")
M(c,"laplace-transform","UG","Laplace transforms",["Laplace transform","inverse Laplace","s-domain","transfer function","लाप्लास रूपांतरण"],
 [r"$\mathcal L\{f\}=\int_0^\infty e^{-st}f(t)\,dt$",r"$\mathcal L\{e^{at}\}=\frac1{s-a}$",r"$\mathcal L\{\sin\omega t\}=\frac{\omega}{s^2+\omega^2}$",r"$\mathcal L\{f'\}=sF(s)-f(0)$"],
 r"""The Laplace transform converts a differential equation in $t$ into an algebraic equation in $s$, with initial conditions built in. Solve for $F(s)$, split it with partial fractions, and invert using the table. Differentiation becomes multiplication by $s$; a delay by $a$ multiplies by $e^{-as}$; a convolution becomes a product. In circuits and control, the ratio of output to input transforms is the transfer function. The transform exists for functions of exponential order.

Common misconception: the transform of a product is not the product of transforms; that rule holds for convolution.

Example: solve $y'+2y=0$, $y(0)=3$: $sY-3+2Y=0$, so $Y=\frac{3}{s+2}$ and $y=3e^{-2t}$; at $t=1$, $y=<<3*math.exp(-2):.4f>>$. And $\mathcal L\{t\}=\frac{1}{s^2}$.""")
M(c,"fourier-series","UG","Fourier series",["Fourier series","harmonics","periodic functions","orthogonality of sines and cosines","फूरियर श्रेणी"],
 [r"$f(x)=\frac{a_0}2+\sum_{n\ge1}(a_n\cos nx+b_n\sin nx)$ on $[-\pi,\pi]$",r"$a_n=\frac1\pi\int_{-\pi}^{\pi}f\cos nx\,dx$",r"$b_n=\frac1\pi\int_{-\pi}^{\pi}f\sin nx\,dx$",r"Parseval: $\frac1\pi\int f^2=\frac{a_0^2}{2}+\sum(a_n^2+b_n^2)$"],
 r"""Any reasonable periodic function can be written as a sum of sines and cosines of integer multiples of the base frequency. The coefficients come from the orthogonality of these functions over a period. Even functions have only cosine terms, odd functions only sine terms. At a jump discontinuity the series converges to the midpoint of the jump, and near it overshoots (Gibbs phenomenon). Fourier series split a signal into harmonics and solve heat and wave equations by separation of variables.

Common misconception: a Fourier series of a function on $[0,\pi]$ is not unique; sine or cosine extensions give different series that agree on the interval.

Example: the square wave $f=1$ on $(0,\pi)$ and $-1$ on $(-\pi,0)$ is odd with $b_n=\frac{4}{n\pi}$ for odd $n$, zero otherwise. At $x=\frac\pi2$: $\frac4\pi\left(1-\frac13+\frac15-\cdots\right)=\frac4\pi\cdot\frac\pi4=1$. The first three terms give $<<4/math.pi*(1-1/3+1/5):.3f>>$.""")

# ---------- UG discrete maths ----------
c = "kb-math-discrete"
M(c,"logic-proof-induction","UG","Propositional logic, proofs and mathematical induction",["induction","contrapositive","proof by contradiction","truth table","गणितीय आगमन"],
 [r"$p\Rightarrow q\equiv\neg q\Rightarrow\neg p$",r"$\neg(p\wedge q)\equiv\neg p\vee\neg q$",r"induction: prove $P(1)$ and $P(k)\Rightarrow P(k+1)$",r"$\sum_{i=1}^ni=\frac{n(n+1)}2$"],
 r"""A proposition is a statement that is true or false. An implication $p\Rightarrow q$ is false only when $p$ is true and $q$ false, and is equivalent to its contrapositive but *not* to its converse $q\Rightarrow p$. De Morgan's laws negate "and" with "or". Proof techniques: direct proof, contrapositive, contradiction and induction. Induction needs a base case and an inductive step; without the base case the argument proves nothing.

Common misconception: confusing the converse with the contrapositive. "If it rains the road is wet" does not imply "if the road is wet it rained".

Example: prove $1+2+\cdots+n=\frac{n(n+1)}{2}$. Base $n=1$: $1=1$. If true for $k$, then adding $k+1$ gives $\frac{k(k+1)}2+(k+1)=\frac{(k+1)(k+2)}{2}$. Check $n=10$: $<<sum(range(1,11))>>=\frac{10\cdot11}{2}$.""")
M(c,"graph-theory-basics","UG","Graph theory basics: degrees, paths and trees",["graph","vertex","edge","handshaking lemma","tree","spanning tree","ग्राफ सिद्धांत"],
 [r"$\sum_v\deg v=2|E|$",r"$|E(K_n)|=\binom n2$",r"tree: connected and acyclic, $|E|=|V|-1$",r"Euler circuit iff all degrees even (connected)"],
 r"""A graph is a set of vertices joined by edges. The handshaking lemma says the sum of degrees is twice the number of edges, so the number of odd-degree vertices is even. A path visits distinct vertices; a cycle returns to the start. A tree is a connected graph with no cycles; any tree on $n$ vertices has exactly $n-1$ edges, and adding any edge creates exactly one cycle. A connected graph has an Euler circuit if every degree is even, and a bipartite graph has no odd cycles. Graph models underlie networks, scheduling and maps.

Common misconception: $n$ vertices need not mean $n-1$ edges; that count is only for trees.

Example: the complete graph $K_7$ has $\binom72=<<comb(7,2)>>$ edges. A tree with 50 nodes has $<<50-1>>$ edges. A party where 7 people shake hands gives a total degree sum that must be even.""")
M(c,"counting-inclusion-exclusion","UG","Counting: inclusion-exclusion and the pigeonhole principle",["inclusion exclusion","pigeonhole principle","derangements","multinomial coefficient","समावेश-अपवर्जन"],
 [r"$|A\cup B\cup C|=\sum|A|-\sum|A\cap B|+|A\cap B\cap C|$",r"$\frac{n!}{n_1!n_2!\cdots n_k!}$",r"$D_n=n!\sum_{k=0}^n\frac{(-1)^k}{k!}$"],
 r"""The inclusion-exclusion principle counts a union by adding the sizes of the sets, subtracting pairwise overlaps, adding back triple overlaps and so on. The pigeonhole principle says that placing more than $k\,m$ objects in $m$ boxes puts at least $k+1$ objects in some box. The number of distinct arrangements of $n$ objects with repeated types is the multinomial coefficient. A derangement is a permutation with no fixed point; $D_n$ is close to $n!/e$.

Common misconception: when counting "at least one of A or B", students add $|A|+|B|$ without subtracting $|A\cap B|$, double counting.

Example: among 1 to 100, multiples of 2 or 3: $50+33-16=<<50+33-16>>$. The letters of MISSISSIPPI can be arranged in $\frac{11!}{4!\,4!\,2!}=<<math.factorial(11)//(math.factorial(4)**2*math.factorial(2))>>$ ways. $D_4=<<9>>$ since $24(1-1+\frac12-\frac16+\frac1{24})=9$.""")
M(c,"recurrence-relations","UG","Recurrence relations and generating functions",["linear recurrence","Fibonacci","characteristic roots","Master theorem","पुनरावृत्ति संबंध"],
 [r"$a_n=c_1a_{n-1}+c_2a_{n-2}$: roots of $r^2=c_1r+c_2$",r"Fibonacci: $F_n=\frac{\varphi^n-\psi^n}{\sqrt5}$",r"$T(n)=aT(n/b)+n^d$"],
 r"""A recurrence defines each term from earlier ones. A linear homogeneous recurrence with constant coefficients is solved exactly like a second-order ODE: write the characteristic equation, find its roots and combine $r^n$ terms with constants from initial values. Divide-and-conquer recurrences such as $T(n)=2T(n/2)+n$ are solved by the Master theorem or by unrolling the recursion tree; this one gives $\Theta(n\log n)$. Generating functions encode a sequence as a power series, turning recurrences into algebra.

Common misconception: a recurrence needs initial values; without them the solution is not determined.

Example: $F_n=F_{n-1}+F_{n-2}$ with $F_1=F_2=1$ has $F_{10}=<<55>>$ and ratio $\frac{F_{10}}{F_9}=\frac{55}{34}=<<55/34:.4f>>\to\varphi=<<(1+5**0.5)/2:.4f>>$. For $T(n)=2T(n/2)+n$, $T(1)=1$, $n=1024$: $T=n\log_2n+n=<<1024*10+1024>>$.""")
M(c,"modular-arithmetic-number-theory","UG","Modular arithmetic and elementary number theory",["congruence","gcd","Euclidean algorithm","modular inverse","Fermat little theorem","RSA","मापांक अंकगणित"],
 [r"$a\equiv b\pmod m\iff m\mid(a-b)$",r"$\gcd(a,b)=\gcd(b,a\bmod b)$",r"$a^{p-1}\equiv1\pmod p$, $p$ prime, $p\nmid a$",r"$ax\equiv1\pmod m$ solvable iff $\gcd(a,m)=1$"],
 r"""Congruence modulo $m$ means equal remainders on division by $m$; addition and multiplication respect it. The Euclidean algorithm finds the greatest common divisor by repeated remainders, and the extended version writes it as $ax+by$, which gives modular inverses. Fermat's little theorem and its generalisation by Euler power modern public-key cryptography such as RSA. Division in modular arithmetic is only possible by numbers coprime to the modulus.

Common misconception: cancelling a common factor from both sides of a congruence is not always allowed; it needs the factor to be coprime to the modulus.

Example: $\gcd(252,198)$: $252=1\cdot198+54$, $198=3\cdot54+36$, $54=1\cdot36+18$, $36=2\cdot18$, so the gcd is $<<math.gcd(252,198)>>$. The inverse of 7 mod 26 is $<<pow(7,-1,26)>>$ because $7\cdot15=105=4\cdot26+1$. Also $3^{4}=81\equiv1\pmod5$.""")

if __name__ == "__main__":
    from common import NOTES; print(len(NOTES))
