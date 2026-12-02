"use client"
import { useEffect } from "react"
import { motion } from "motion/react"
import Protected from "@/components/Protected"

export default function CertLightbox({ images, title, onClose }: { images: string[]; title: string; onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose()
    }
    window.addEventListener("keydown", onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = "hidden"
    return () => {
      window.removeEventListener("keydown", onKey)
      document.body.style.overflow = prev
    }
  }, [onClose])

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-100 bg-black/85 overflow-y-auto"
      onClick={onClose}
      onContextMenu={(e) => e.preventDefault()}
    >
      <div className="max-w-4xl mx-auto px-4 py-10 flex flex-col gap-6" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between text-white">
          <p className="font-bold">{title}</p>
          <button onClick={onClose} className="px-4 py-2 rounded-xl border border-white/20 text-sm font-bold hover:bg-white/10 transition-colors">
            Close
          </button>
        </div>
        {images.map((src, i) => (
          <Protected key={src} src={src} alt={`${title}, page ${i + 1}`} width={1287} height={911} className="w-full h-auto rounded-xl" />
        ))}
      </div>
    </motion.div>
  )
}
