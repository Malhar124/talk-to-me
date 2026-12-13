import { EMERGENCY } from "@/lib/prompts";
import type { Mode } from "@/lib/safety";
import type { Message } from "@/lib/schemas";

export type Line = Message & { mode?: Mode };

/** What was said in the call, as captions. */
export function Captions({ lines, name }: { lines: Line[]; name: string }) {
  return (
    <ol aria-label="What was said" className="flex flex-col gap-3">
      {lines.map((line, i) => (
        <Caption key={i} line={line} name={name} />
      ))}
    </ol>
  );
}

function Caption({ line, name }: { line: Line; name: string }) {
  if (line.role === "user") {
    return (
      <li className="max-w-[85%] self-end rounded-3xl rounded-br-md bg-ink px-4 py-2.5 break-words whitespace-pre-wrap text-white">
        <span className="sr-only">You: </span>
        {line.content}
      </li>
    );
  }
  const safety = line.mode === "support" || line.mode === "deescalate";
  return (
    <li
      className={`max-w-[85%] self-start rounded-3xl rounded-bl-md px-4 py-2.5 ${safety ? "bg-sage" : "bg-white"}`}
    >
      {safety ? (
        <span className="block text-sm font-semibold text-ink-soft">Role-play paused</span>
      ) : (
        <span className="sr-only">{name}: </span>
      )}
      <span className="break-words whitespace-pre-wrap">{line.content}</span>
      {line.mode === "deescalate" && (
        <span className="mt-2 block text-sm">
          If anyone is in danger right now, call{" "}
          <a href={`tel:${EMERGENCY}`} className="font-semibold text-teal underline">
            {EMERGENCY}
          </a>
          .
        </span>
      )}
    </li>
  );
}
