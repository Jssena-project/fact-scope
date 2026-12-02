"use client"
import { useInView } from "react-intersection-observer"
import { motion } from "framer-motion"
import useDesktop from "./useDesktop"

export default function FadeLeft({ children, delay = 0, duration = 0.8 }: { children: React.ReactNode, delay?: number, duration?: number }) {
  const desktop = useDesktop()
  const { ref, inView } = useInView({ triggerOnce: true, threshold: 0.2 })

  if (!desktop) {
    return (
      <div ref={ref} className={`transition-[opacity,transform] ease-out ${inView ? "opacity-100 translate-x-0 translate-y-0" : "opacity-0 -translate-x-6"}`} style={{ transitionDuration: `${Math.min(duration, 0.6)}s`, transitionDelay: `${delay}s` }}>
        {children}
      </div>
    )
  }

  return (
    <motion.div 
      ref={ref} 
      initial={{ opacity: 0, x: -40, scale: 0.95, ...(desktop ? { filter: "blur(10px)" } : {}) }} 
      animate={inView ? { opacity: 1, x: 0, scale: 1, ...(desktop ? { filter: "blur(0px)" } : {}) } : {}} 
      transition={{ duration, delay, type: "spring", stiffness: 100, damping: 20, mass: 1 }}
    >
      {children}
    </motion.div>
  )
}
