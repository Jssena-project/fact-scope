"use client"
import { useInView } from "react-intersection-observer"
import { motion } from "framer-motion"
import useDesktop from "./useDesktop"

export default function FadeOnly({ children }: { children: React.ReactNode }) {
  const desktop = useDesktop()
  const { ref, inView } = useInView({ triggerOnce: true, threshold: 0.2 })

  if (!desktop) {
    return (
      <div ref={ref} className={`transition-opacity duration-700 ease-out ${inView ? "opacity-100" : "opacity-0"}`}>
        {children}
      </div>
    )
  }

  return (
    <motion.div ref={ref} initial={{ opacity: 0 }} animate={inView ? { opacity: 1 } : {}} transition={{ duration: 1, ease: "easeOut" }}>
      {children}
    </motion.div>
  )
}
