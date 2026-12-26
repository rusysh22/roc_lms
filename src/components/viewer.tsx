"use client";
import { createContext, use } from "react";
import type { NinjaLook } from "@/content/ninja";

/** The signed-in learner's ninja, available to every pop-up. */
const Context = createContext<NinjaLook | null>(null);
export const ViewerProvider = ({ look, children }: { look: NinjaLook | null; children: React.ReactNode }) => <Context value={look}>{children}</Context>;
export const useViewer = () => use(Context);
