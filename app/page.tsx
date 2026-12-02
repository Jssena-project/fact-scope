import Header from "@/components/Header"
import Footer from "@/components/Footer"
import Hero from "./hero"
import About from "./about"
import dynamic from "next/dynamic"

const Experience = dynamic(() => import("./experience"))
const Archive = dynamic(() => import("./archive"))
const TechStack = dynamic(() => import("./tech-stack"))
const Project = dynamic(() => import("./project"))
const Contact = dynamic(() => import("./contact"))

export default function Home() {
  return (
    <>
      <header className="cursor-default sticky top-0 z-50">
        <Header />
      </header>
      <Hero />
      <About />
      <Experience />
      <Project />
      <Archive />
      <TechStack />
      <Contact />
      <Footer />
    </>
  )
}
