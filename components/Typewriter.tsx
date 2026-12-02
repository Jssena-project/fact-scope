"use client"
import { useEffect, useState } from "react"

// Efek ketik dipisah supaya hanya teks ini yang dirender ulang, bukan seluruh hero.
export default function Typewriter({ texts, className }: { texts: string[]; className?: string }) {
  const [index, setIndex] = useState(0)
  const [subIndex, setSubIndex] = useState(0)
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    const currentIndex = index % texts.length
    const timeout = setTimeout(
      () => {
        const currentText = texts[currentIndex]
        if (!deleting && subIndex < currentText.length) {
          setSubIndex(subIndex + 1)
        } else if (deleting && subIndex > 0) {
          setSubIndex(subIndex - 1)
        } else if (!deleting && subIndex === currentText.length) {
          setDeleting(true)
        } else if (deleting && subIndex === 0) {
          setDeleting(false)
          setIndex((currentIndex + 1) % texts.length)
        }
      },
      deleting ? 75 : 150,
    )
    return () => clearTimeout(timeout)
  }, [subIndex, deleting, index, texts])

  return <span className={className}>{texts[index].substring(0, subIndex)}</span>
}
