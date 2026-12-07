import { describe, expect, it } from "vitest";
import { callKeyAction, type CallKeyContext } from "./call-keys";

const live: CallKeyContext = { live: true, speaking: false, overlay: false, helpOpen: false };

describe("callKeyAction", () => {
  it("starts the call with Enter or Space before it is live", () => {
    expect(callKeyAction({ key: "Enter" }, { ...live, live: false })).toBe("start");
    expect(callKeyAction({ key: " " }, { ...live, live: false })).toBe("start");
    expect(callKeyAction({ key: "m" }, { ...live, live: false })).toBeNull();
  });

  it("Space interrupts while the teacher speaks, otherwise mutes", () => {
    expect(callKeyAction({ key: " " }, { ...live, speaking: true })).toBe("interrupt");
    expect(callKeyAction({ key: " " }, live)).toBe("mute");
    expect(callKeyAction({ key: "Escape" }, { ...live, speaking: true })).toBe("interrupt");
    expect(callKeyAction({ key: "Escape" }, live)).toBeNull();
  });

  it("maps letters, upper or lower case", () => {
    expect(callKeyAction({ key: "M" }, live)).toBe("mute");
    expect(callKeyAction({ key: "t" }, live)).toBe("type");
    expect(callKeyAction({ key: "c" }, live)).toBe("captions");
    expect(callKeyAction({ key: "v" }, live)).toBe("voiceOnly");
    expect(callKeyAction({ key: "?" }, live)).toBe("help");
  });

  it("leaves Space and Enter on a focused button to the button", () => {
    expect(callKeyAction({ key: " ", targetTag: "BUTTON" }, live)).toBeNull();
    expect(callKeyAction({ key: "Enter", targetTag: "BUTTON" }, { ...live, live: false })).toBeNull();
    expect(callKeyAction({ key: "m", targetTag: "BUTTON" }, live)).toBe("mute");
  });

  it("does nothing while typing, with modifiers, on key repeat, or under a dialog", () => {
    expect(callKeyAction({ key: "m", targetTag: "TEXTAREA" }, live)).toBeNull();
    expect(callKeyAction({ key: "m", targetEditable: true }, live)).toBeNull();
    expect(callKeyAction({ key: "m", ctrlKey: true }, live)).toBeNull();
    expect(callKeyAction({ key: "c", metaKey: true }, live)).toBeNull();
    expect(callKeyAction({ key: " ", repeat: true }, live)).toBeNull();
    expect(callKeyAction({ key: "m" }, { ...live, overlay: true })).toBeNull();
  });

  it("Escape closes the shortcut list first", () => {
    expect(callKeyAction({ key: "Escape" }, { ...live, speaking: true, helpOpen: true })).toBe("closeHelp");
  });
});
