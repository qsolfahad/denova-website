"use client";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger, useGSAP);

export const MOTION_OK = "(prefers-reduced-motion: no-preference)";
export const WIDE_MOTION_OK = `(min-width: 1024px) and ${MOTION_OK}`;
export { gsap, useGSAP };
