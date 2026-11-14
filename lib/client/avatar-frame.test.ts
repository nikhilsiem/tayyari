import { describe, expect, it } from "vitest";
import { VIGYA } from "@/lib/persona";
import { frameBoxes } from "./avatar-frame";

describe("frameBoxes", () => {
  it("puts the eye midpoint where the video frame has it and scales boxes with the picture", () => {
    const { mouth, eyes } = frameBoxes(VIGYA);
    const vf = VIGYA.videoFrame!;
    expect(((eyes!.left.cx + eyes!.right.cx) / 2) * vf.size).toBeCloseTo(vf.eyeX, 5);
    expect(((eyes!.left.cy + eyes!.right.cy) / 2) * vf.size).toBeCloseTo(vf.eyeY, 5);
    expect(mouth.w).toBeCloseTo((VIGYA.mouth.w * 1024 * vf.scale) / vf.size, 8);
    expect(mouth.cy).toBeGreaterThan(eyes!.left.cy); // mouth stays below the eyes
  });
});
