"use client";

import { useEffect, useRef } from "react";
import { mount } from "../public/demo/app.mjs";

export default function Prototype() {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => mount(root.current), []);

  return <div ref={root} />;
}
