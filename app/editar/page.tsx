"use client";
import { useEffect } from "react";
import { sitePath } from "../../lib/site-path";
export default function OldEditor() {
  useEffect(() => { window.location.replace(sitePath("/admin/")); }, []);
  return <main><p className="notice">El panel está en <a href={sitePath("/admin/")}>Administración</a>.</p></main>;
}
