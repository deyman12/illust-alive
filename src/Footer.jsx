export default function Footer() {
  const linkCls =
    'text-slate-300 underline decoration-white/25 underline-offset-2 transition-colors hover:text-white hover:decoration-white/60'
  return (
    <footer className="shrink-0 border-t border-white/10 bg-[#0d1017] px-4 py-4">
      <div className="mx-auto flex max-w-6xl flex-col items-center gap-2.5 text-center sm:flex-row sm:items-start sm:justify-between sm:text-left">
        <p className="max-w-md text-xs leading-relaxed text-slate-400">
          <span className="text-sm font-bold tracking-tight text-slate-100">
            illust<span className="text-rose-500">-alive</span>
          </span>
          <br />
          Turn a still illustration into a living 2.5D animation — entirely in
          your browser.
        </p>
        <nav className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs">
          <a className={linkCls} href="#/guide">
            Guide
          </a>
          <a
            className={linkCls}
            href="https://github.com/deyman12/illust-alive"
            target="_blank"
            rel="noreferrer"
          >
            GitHub
          </a>
          <a
            className={linkCls}
            href="https://github.com/deyman12/lyric-motion-lab"
            target="_blank"
            rel="noreferrer"
          >
            lyric-motion-lab
          </a>
        </nav>
      </div>
      <p className="mt-3 text-center text-[11px] text-slate-500">
        Built by deyman12 &amp; brader · MIT License
      </p>
    </footer>
  )
}
