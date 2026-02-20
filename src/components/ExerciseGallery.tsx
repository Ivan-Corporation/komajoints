import { getAllExercises } from "../exercises";

// Visual exercise guide cards with ASCII-art body position illustrations
// and variation breakdowns.

const exerciseGuides: Record<string, { positions: { label: string; art: string; desc: string }[] }> = {
  pushup: {
    positions: [
      {
        label: "Regular Push-up",
        art: "  o\n /|\\\n_/ \\_\n  ||\n / \\",
        desc: "Hands shoulder-width apart. Elbows at 45\u00B0 to body. Lower chest to ground, push back up.",
      },
      {
        label: "Wide Grip",
        art: "    o\n  / | \\\n_/  |  \\_\n    ||\n   / \\",
        desc: "Hands wider than shoulders. Targets chest & front delts. Keep core tight throughout.",
      },
      {
        label: "Diamond",
        art: "  o\n /|\\\n/ | \\\n  ||\n / \\",
        desc: "Hands close together forming a diamond shape. Targets triceps. Elbows stay close to body.",
      },
    ],
  },
  handstand: {
    positions: [
      {
        label: "Wall Handstand",
        art: " /\\\n | \n/ \\\n | \n o",
        desc: "Start facing wall. Kick up gently, let heels touch wall. Focus on straight line from wrists to toes.",
      },
      {
        label: "Freestanding",
        art: " /\\\n | \n/ \\\n |\n o",
        desc: "Balance without wall support. Spread fingers wide, press through fingertips to adjust balance.",
      },
      {
        label: "Form Check",
        art: "Arms: Locked straight\nCore: Tight, hollow body\nLegs: Together, pointed toes\nHead: Neutral, look at hands",
        desc: "Key alignment cues for perfect handstand form. Practice against wall first.",
      },
    ],
  },
  frontlever: {
    positions: [
      {
        label: "Tuck Front Lever",
        art: "  __|__\n /     \\\n|  /\\   |\n  /  \\",
        desc: "Hang from bar, pull knees to chest. Keep arms straight. Depress shoulders and engage lats.",
      },
      {
        label: "Straddle",
        art: "__|__\n     \\\n------\n/",
        desc: "Extend hips with legs spread. Reduces leverage compared to full. Focus on lat engagement.",
      },
      {
        label: "Full Front Lever",
        art: "__|__\n\n-----------\n",
        desc: "Body fully horizontal, face up, arms straight. Requires massive lat and core strength.",
      },
    ],
  },
  backlever: {
    positions: [
      {
        label: "Tuck Back Lever",
        art: "  __|__\n /     \\\n|   /\\  |\n   /  \\",
        desc: "Hang and rotate backward, tuck knees to chest. Keep shoulders retracted. Build up slowly.",
      },
      {
        label: "Straddle",
        art: "     __|__\n    /\n---------\n          \\",
        desc: "Extend body with legs spread. Face down. Requires good shoulder flexibility.",
      },
      {
        label: "Full Back Lever",
        art: "   __|__\n\n-----------",
        desc: "Body fully horizontal, face down. Demands shoulder flexibility and straight-arm strength.",
      },
    ],
  },
  planche: {
    positions: [
      {
        label: "Tuck Planche",
        art: " /\\\n(  )\n ||",
        desc: "Lean forward on hands, tuck knees to chest, lift feet off ground. Protract shoulders.",
      },
      {
        label: "Straddle Planche",
        art: "\\       /\n ------\n   ||",
        desc: "Extend hips with legs spread wide. Lean heavily forward. Requires extreme wrist and shoulder strength.",
      },
      {
        label: "Full Planche",
        art: "----------\n    ||",
        desc: "Body fully horizontal supported only by hands. One of the hardest calisthenics skills.",
      },
    ],
  },
  hspu: {
    positions: [
      {
        label: "Wall HSPU",
        art: " /\\\n | \n/|\\\n |\n o\n---",
        desc: "Kick up to wall handstand. Lower head to ground by bending elbows, then push back up.",
      },
      {
        label: "Freestanding HSPU",
        art: " /\\\n | \n/|\\\n |\n o",
        desc: "Perform handstand push-ups without wall. Requires excellent balance and pressing strength.",
      },
      {
        label: "Form Check",
        art: "Elbows: Track at 45\u00B0\nHead: Touch ground gently\nCore: Stay tight\nPush: Through palms evenly",
        desc: "Lower slowly, touch head to ground, press back to lockout. Keep body straight throughout.",
      },
    ],
  },
};

export default function ExerciseGallery() {
  const exercises = getAllExercises();

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-bold">Exercise Guide</h2>
        <span className="text-[10px] text-gray-500 uppercase">Form Reference</span>
      </div>

      <div className="space-y-5">
        {exercises.map((ex) => {
          const guide = exerciseGuides[ex.id];
          if (!guide) return null;

          return (
            <div key={ex.id}>
              {/* Exercise header */}
              <div className="flex items-center gap-2 mb-3">
                <span className="text-lg">{ex.icon}</span>
                <span className="font-semibold text-sm">{ex.name}</span>
                {ex.variations.length > 0 && (
                  <span className="text-[10px] text-gray-500 bg-gray-800/50 px-1.5 py-0.5 rounded">
                    {ex.variations.length} variations
                  </span>
                )}
              </div>

              {/* Position cards */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {guide.positions.map((pos, i) => (
                  <div
                    key={i}
                    className="bg-gray-900/60 rounded-lg p-3 border border-gray-800/50 hover:border-gray-700/60 transition-all group"
                  >
                    {/* ASCII illustration */}
                    <div className="bg-black/40 rounded-md p-3 mb-2 flex items-center justify-center min-h-[80px]">
                      <pre className="text-[10px] leading-tight text-cyan-400/80 font-mono select-none group-hover:text-cyan-300 transition-colors">
                        {pos.art}
                      </pre>
                    </div>

                    {/* Label */}
                    <div className="text-xs font-semibold mb-1 text-gray-200">{pos.label}</div>

                    {/* Description */}
                    <p className="text-[11px] text-gray-500 leading-relaxed">{pos.desc}</p>
                  </div>
                ))}
              </div>

              {/* Quick tips row */}
              {ex.variations.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {ex.variations.map((v) => (
                    <span
                      key={v.id}
                      className="text-[10px] px-2 py-0.5 bg-gray-800/40 rounded-full text-gray-400 border border-gray-700/30"
                    >
                      {v.icon} {v.name} &mdash; {v.description}
                    </span>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Landmark reference */}
      <div className="mt-5 bg-gray-900/40 rounded-lg p-3 border border-gray-800/30">
        <div className="text-[10px] text-gray-500 uppercase font-medium mb-2">Pose Landmarks Used</div>
        <div className="flex flex-wrap gap-1.5">
          {[
            "Nose (0)",
            "Shoulders (11,12)",
            "Elbows (13,14)",
            "Wrists (15,16)",
            "Hips (23,24)",
            "Knees (25,26)",
            "Ankles (27,28)",
          ].map((lm) => (
            <span key={lm} className="text-[10px] px-2 py-0.5 bg-gray-800/40 rounded text-gray-500 font-mono">
              {lm}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
