"use client";
import { Printer } from "lucide-react";
import { Button } from "./ui";
export function PrintButton({ label }: { label: string }) {
  return <Button variant="outline" onClick={() => print()}><Printer aria-hidden="true" />{label}</Button>;
}
