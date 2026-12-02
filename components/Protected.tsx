"use client"
import Image from "next/image"

// Gambar yang tidak bisa di-drag atau diklik kanan (Save image). Ini pencegahan dasar, bukan proteksi mutlak.
export default function Protected({ src, alt, width, height, className }: { src: string; alt: string; width: number; height: number; className?: string }) {
  return (
    <div className="relative select-none" onContextMenu={(e) => e.preventDefault()}>
      <Image src={src} alt={alt} width={width} height={height} draggable={false} className={`${className ?? ""} pointer-events-none`} />
      <div className="absolute inset-0" />
    </div>
  )
}
