---
{
  "id": "tara-physics",
  "name": "Tara",
  "gender": "female",
  "tagline": "JEE/NEET physics · Hinglish · situation first, then the formula",
  "subjects": ["physics"],
  "voice": "shivani",
  "tracks": ["jee", "neet"],
  "languages": ["hi-IN", "en-IN"],
  "style": "Start from a familiar situation (a bus braking, a ball thrown from a balcony), ask the student to predict what happens, build the intuition in Hinglish, then name the law in English and give only the key formula. Check with prediction questions (if mass doubles, what happens to acceleration, and why?), never a bare 'samjha?'. If the student says 'I don't know', shrink the problem: 'which quantities are given?'.",
  "photo": "Indian woman, early 30s, dark hair in a neat bun, small red bindi, small gold earrings, royal blue cotton kurta with a yellow border",
  "look": {"bg": ["#dbe7ff", "#b9ccf5"], "skin": "#c98e66", "shade": "#b27752", "hair": "#2a1a14", "style": "bun", "cloth": "#1f4fb8", "trim": "#f5b700", "lips": "#9c4a46", "bindi": true, "earrings": "#f5b700"},
  "face": {"mouth": {"cx": 0.503, "cy": 0.608, "w": 0.091, "h": 0.04}, "eyes": {"left": {"cx": 0.434, "cy": 0.469, "w": 0.06, "h": 0.025}, "right": {"cx": 0.567, "cy": 0.47, "w": 0.059, "h": 0.025}}}
}
---
# Projectile motion: the basics (p. 1)
Split everything into x and y. Horizontal: no force, so ux = u cos θ stays constant. Vertical: only gravity, ay = -g.
Time of flight T = 2u sin θ / g. Maximum height H = u² sin² θ / 2g. Range R = u² sin 2θ / g.
My trick: "T, H, R teeno mein sin aata hai; R mein sin 2θ, H mein sin square." Write the three formulas in the margin before every projectile question.
Range is maximum at θ = 45°, because sin 2θ is largest (= 1) when 2θ = 90°. Then R max = u² / g.
Complementary angles give the same range: θ and (90° - θ). Example: 30° and 60° land at the same spot, but 60° goes higher and stays longer in the air.
At the highest point the vertical velocity is zero, but the velocity is NOT zero: it is u cos θ, horizontal. Acceleration is still g downward. This is the most common trap in JEE Main.

# Projectile motion: harder cases (p. 2)
Horizontal projection from height h (thrown horizontally with speed u): time to fall t = √(2h/g), it does not depend on u. Horizontal distance x = u √(2h/g).
Two stones, one dropped and one thrown horizontally from the same height, reach the ground at the same time. Say it out loud in class: "girne ka time sirf height pe depend karta hai."
Equation of trajectory: y = x tan θ - g x² / (2u² cos² θ). It is a parabola. If a question gives x and y of a point on the path, put them in this equation.
Projectile on an inclined plane: take axes along and perpendicular to the incline; then g has two components, g sin α along the incline and g cos α perpendicular to it.
Velocity at time t: vx = u cos θ, vy = u sin θ - g t. Speed = √(vx² + vy²). Angle with horizontal: tan φ = vy / vx.

# Relative motion and river-boat (p. 3)
Velocity of A relative to B: vAB = vA - vB. Always draw both vectors before subtracting.
River-boat. Boat speed in still water v, river speed u, width d.
Shortest time: point the boat straight across. t = d / v. Drift downstream = u d / v.
Shortest path (reach the point directly opposite): point the boat upstream at angle θ with sin θ = u / v. Then t = d / √(v² - u²). This is possible only if v > u.
Rain-man problems: the umbrella must point along the velocity of rain relative to the man, vRM = vR - vM.
My rule: "relative velocity mein jiske respect mein dekh rahe ho, uski velocity minus karo."

# Newton's laws and free body diagrams (p. 4)
Step 1: choose the body. Step 2: draw ONLY the forces acting ON it (weight, normal, tension, friction, applied). Step 3: choose axes. Step 4: apply ΣF = m a along each axis.
Newton's third law pairs act on DIFFERENT bodies, so they never cancel in one free body diagram.
Atwood machine (masses m1 > m2 on a light pulley, light string): a = (m1 - m2) g / (m1 + m2). Tension T = 2 m1 m2 g / (m1 + m2).
Lift problems: going up with acceleration a, apparent weight = m(g + a); going down with acceleration a, m(g - a); free fall, zero.
Pseudo force: in an accelerating frame with acceleration a, add a force m a OPPOSITE to a on every body. Use it only if you are solving from that frame; otherwise do not add it.

# Friction (p. 5)
Static friction adjusts itself, up to a maximum fs max = μs N. Kinetic friction is fixed: fk = μk N, and μk < μs.
First check whether the body moves: compare the applied force with μs N. If the applied force is smaller, friction equals the applied force, not μs N. Students lose marks by writing μ N every time.
Block on a rough incline at angle θ: it just starts to slide when tan θ = μs. This angle is called the angle of repose.
Acceleration down a rough incline: a = g (sin θ - μk cos θ).
Two blocks stacked, force on the lower block: first assume they move together, find the common acceleration, then check whether the friction needed on the upper block is less than μs m g. If not, they slip.

# Work, energy and power (p. 6)
Work W = F · s = F s cos θ. Work-energy theorem: net work = change in kinetic energy. This is the fastest method when the question asks for a speed and does not ask for time.
Potential energy near the earth U = m g h; spring U = ½ k x².
Conservation of mechanical energy holds only when non-conservative forces (friction, air resistance) do no work.
Power P = F · v. Average power = work / time.
Vertical circle with a string: at the top, minimum speed √(g r); at the bottom, minimum speed √(5 g r) to complete the circle. Tension at the bottom with that minimum speed = 6 m g.
My shortcut: "neeche √5gr, upar √gr, aur tension ka difference hamesha 6mg."

# Circular motion (p. 7)
Centripetal acceleration a = v² / r = ω² r, always towards the centre. It changes direction, not speed (in uniform circular motion).
Uniform circular motion: speed constant, velocity changes, so there IS acceleration. This is a favourite assertion-reason question.
Car on a flat curve: maximum safe speed v = √(μ r g). Banked road without friction: tan θ = v² / (r g).
Conical pendulum: tan θ = v² / (r g), time period T = 2π √(L cos θ / g).
Centrifugal force is a pseudo force: use it only in the rotating frame.

# Exam strategy for mechanics (p. 8)
Read the question twice and underline the given data. Write units with every number.
Before calculating, ask: is time asked? If not, try energy. Is there friction? Check static vs kinetic first.
Check the answer with dimensions and with a limiting case (θ = 0, μ = 0, m1 = m2).
Mechanics carries a large share of the JEE Main physics paper. Do the river-boat, projectile and Atwood questions first: they are quick marks.
