interface ScreenshotPreviewProps {
  screenshot: string;
}

export default function ScreenshotPreview({ screenshot }: ScreenshotPreviewProps) {
  return (
    <div className="fixed top-4 right-4 z-50 animate-in fade-in slide-in-from-right-5 duration-300">
      <div className="bg-gray-900/95 rounded-xl p-3 shadow-2xl border border-cyan-500/30 backdrop-blur-sm">
        <div className="flex items-center gap-2 mb-2">
          <div className="w-6 h-6 rounded-full bg-gradient-to-r from-cyan-500 to-blue-500 flex items-center justify-center animate-pulse">
            <span className="text-xs">{"\u{1F4F8}"}</span>
          </div>
          <div className="text-xs font-semibold text-cyan-400">Tracking started!</div>
        </div>
        <img
          src={screenshot}
          alt="Exercise Screenshot"
          className="w-40 rounded-lg border border-gray-700"
        />
      </div>
    </div>
  );
}
