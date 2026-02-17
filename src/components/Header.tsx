export default function Header() {
  return (
    <header className="mb-6 relative">
      <div className="absolute inset-0 bg-gradient-to-r from-cyan-500/10 via-purple-500/10 to-pink-500/10 blur-3xl -z-10"></div>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <h1 className="text-3xl md:text-4xl font-black tracking-tighter">
            <span className="bg-gradient-to-r from-cyan-400 via-purple-400 to-pink-400 bg-clip-text text-transparent">
              KomaJoints
            </span>
          </h1>
          <div className="hidden sm:flex items-center gap-2">
            <div className="w-1.5 h-1.5 bg-cyan-400 rounded-full animate-pulse"></div>
            <div className="w-1.5 h-1.5 bg-purple-400 rounded-full animate-pulse" style={{ animationDelay: "0.2s" }}></div>
            <div className="w-1.5 h-1.5 bg-pink-400 rounded-full animate-pulse" style={{ animationDelay: "0.4s" }}></div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[10px] px-2 py-0.5 bg-cyan-900/20 rounded-full border border-cyan-500/20 text-gray-400 hidden sm:inline-block">
            Real-time
          </span>
          <span className="text-[10px] px-2 py-0.5 bg-purple-900/20 rounded-full border border-purple-500/20 text-gray-400 hidden sm:inline-block">
            Form AI
          </span>
          <span className="text-[10px] px-2 py-0.5 bg-pink-900/20 rounded-full border border-pink-500/20 text-gray-400 hidden md:inline-block">
            Dashboard
          </span>
        </div>
      </div>
    </header>
  );
}
