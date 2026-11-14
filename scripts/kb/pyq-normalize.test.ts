import { describe, expect, it } from "vitest";
// @ts-expect-error plain .mjs module without types
import { balanced, fixLatex, fromCk, fromNeet, fromSoughed, usableSolution, usableText } from "./pyq-normalize.mjs";

const soughed = (o: Record<string, unknown> = {}) => ({
  question_id: "P-1-Q2",
  question: "A block of mass $m$ slides down a smooth inclined plane of angle $\\theta$. Its acceleration is",
  question_images: [],
  option_1: "$g\\sin\\theta$",
  option_2: "$g\\cos\\theta$",
  option_3: "$g\\tan\\theta$",
  option_4: "$g$",
  correct_option: 1,
  numerical_answer: null,
  solution: "Along the plane the only force component is $mg\\sin\\theta$, so $a = g\\sin\\theta$ by Newton's second law.",
  subject: "Physics",
  topic: "Newton's Laws of Motion",
  difficulty: "Easy",
  question_type: "single_correct",
  has_image: false,
  ...o,
});

describe("PYQ normalisers", () => {
  it("fixes JSON double escaping and \\( \\) delimiters", () => {
    expect(fixLatex("$ \\\\left( x \\\\right) $")).toBe("$ \\left( x \\right) $");
    expect(fixLatex("\\( a+b \\) and \\[ x^2 \\]")).toBe("$a+b$ and $$x^2$$");
  });
  it("rejects unbalanced maths, empty groups, garble, image placeholders and holes", () => {
    expect(balanced("$x^{2}$")).toBe(true);
    expect(balanced("$x^{2$")).toBe(false);
    expect(balanced("$\\frac{a}{}$")).toBe(false);
    expect(usableText("see [IMAGE] below")).toBe(false);
    expect(usableText("gSa vkSj dk")).toBe(false);
    expect(usableText("If the sum of all terms is times the sum of odd terms")).toBe(false);
    expect(usableText("If the sum of all terms is 5 times the sum of odd terms")).toBe(true);
  });
  it("keeps a clean JEE MCQ with key A, community trust and provenance", () => {
    const q = fromSoughed(soughed());
    expect(q).toMatchObject({ id: "pyq-jm-p-1-q2", exam: ["jee"], subject: "physics", type: "mcq", answer: "A", difficulty: 1, trust: "community", licence: "CC-BY-4.0" });
    expect(q.options.map((o: { key: string }) => o.key)).toEqual(["A", "B", "C", "D"]);
    expect(q.solution).toContain("Newton");
  });
  it("drops rows with images, duplicate options, bad keys or garbled solutions (blanking only the solution)", () => {
    expect(fromSoughed(soughed({ has_image: true }))).toBeNull();
    expect(fromSoughed(soughed({ question_images: ["images/a.png"] }))).toBeNull();
    expect(fromSoughed(soughed({ option_3: "$g\\sin\\theta$" }))).toBeNull();
    expect(fromSoughed(soughed({ correct_option: 7 }))).toBeNull();
    expect(fromSoughed(soughed({ solution: "[IMAGE] I = 0.4 A" }))!.solution).toBe("");
  });
  it("numerical questions need a plain numeric answer", () => {
    const n = soughed({ question_type: "numerical", option_1: "", option_2: "", option_3: "", option_4: "", correct_option: null, numerical_answer: "5" });
    expect(fromSoughed(n)).toMatchObject({ type: "numerical", answer: "5" });
    expect(fromSoughed({ ...n, numerical_answer: "see figure" })).toBeNull();
  });
  it("CK0607 rows split the inline options and use the 1-based key", () => {
    const q = fromCk({ unique_id: "abcdef12-0000", "Shift Name": "JEE Main 2025 (22 Jan Shift 1)", "Question Text": "Let $x^2 = 4$. Then the positive value of $x$ is:\n\n(1) 1  \n(2) 2  \n(3) 3  \n(4) 4", "Correct Option": "2" });
    expect(q).toMatchObject({ exam: ["jee"], subject: "maths", answer: "B", id: "pyq-ck25-abcdef12" });
    expect(q.options.map((o: { text: string }) => o.text)).toEqual(["1", "2", "3", "4"]);
  });
  it("NEET rows use 0-based answers and reject image or tabular questions", () => {
    const row = {
      file_name: "NEET_2017_Biology.pdf",
      category_en: "Biology",
      original_question_num: 45,
      question: "Hypersecretion of Growth Hormone in adults does not cause further increase in height, because:",
      options: ["Growth Hormone becomes inactive", "Epiphyseal plates close after adolescence.", "Bones lose sensitivity", "Muscle fibres do not grow"],
      answer: 1,
      image_png: null,
      image_information: null,
    };
    expect(fromNeet(row)).toMatchObject({ exam: ["neet"], subject: "biology", answer: "B", topic: "NEET-UG 2017", id: "pyq-neet2017-bio-45" });
    expect(fromNeet({ ...row, image_png: "image_1.png" })).toBeNull();
    expect(fromNeet({ ...row, question: "Select the mismatch: \\\\begin{tabular} { l l } a & b \\\\end{tabular}" })).toBeNull();
    expect(usableSolution("short")).toBe("");
  });
});
