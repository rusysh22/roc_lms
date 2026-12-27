"use client";
import { createContext, use } from "react";
import type { NinjaLook } from "@/content/ninja";

/** The signed-in learner's ninja, available to every pop-up. */
const Context = createContext<{ id: string; look: NinjaLook } | null>(null);
export const ViewerProvider = ({ viewer, children }: { viewer: { id: string; look: NinjaLook } | null; children: React.ReactNode }) => <Context value={viewer}>{children}</Context>;
export const useViewer = () => use(Context)?.look ?? null;
export const useViewerId = () => use(Context)?.id ?? null;
