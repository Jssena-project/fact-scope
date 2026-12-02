"use client"
import ReactMarkdown, { type Options } from "react-markdown"
import remarkGfm from "remark-gfm"

export default function ReactMarkdownGfm(props: Options) {
  return <ReactMarkdown remarkPlugins={[remarkGfm]} {...props} />
}
