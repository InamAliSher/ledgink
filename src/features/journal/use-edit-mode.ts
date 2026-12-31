// SPDX-License-Identifier: Apache-2.0
import { useRef, useState } from "react";
export function useEditMode() {
  const [mode, setModeState] = useState<"nav" | "edit">("nav");
  const modeRef = useRef<"nav" | "edit">("nav");
  const setMode = (m: "nav" | "edit") => { modeRef.current = m; setModeState(m); };
  const [editText, setEditTextState] = useState("");
  const editTextRef = useRef("");
  const editStartedAt = useRef(0);
  const setEditText = (t: string) => { editTextRef.current = t; setEditTextState(t); };
  return { mode, modeRef, setMode, editText, editTextRef, editStartedAt, setEditText };
}
