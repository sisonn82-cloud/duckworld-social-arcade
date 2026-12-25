import { Flag, Send } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";

import type { ChatLine } from "@/game/net/types";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";

const REASONS = ["Xingamento ou ofensa", "Bullying", "Pediu dados pessoais", "Spam", "Outro motivo"];

type Props = {
  lines: ChatLine[];
  myId: string;
  disabledReason: string | null;
  onSend: (text: string) => Promise<void>;
  onReport: (line: ChatLine, reason: string) => Promise<void>;
};

export function ChatPanel({ lines, myId, disabledReason, onSend, onReport }: Props) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [reporting, setReporting] = useState<ChatLine | null>(null);
  const [reason, setReason] = useState(REASONS[0] ?? "");
  const list = useRef<HTMLDivElement>(null);

  useEffect(() => {
    list.current?.scrollTo({ top: list.current.scrollHeight });
  }, [lines]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    const clean = text.trim();
    if (!clean || busy) return;
    setBusy(true);
    await onSend(clean);
    setBusy(false);
    setText("");
  }

  return (
    <section
      aria-label="Chat"
      className="pointer-events-auto flex w-80 max-w-[calc(100vw-2rem)] flex-col rounded-2xl bg-ink/75 p-2 text-ink-foreground backdrop-blur-sm"
    >
      <div ref={list} role="log" aria-live="polite" className="flex h-44 flex-col gap-1 overflow-y-auto px-1 text-sm">
        {lines.length === 0 ? (
          <p className="mt-auto text-ink-foreground/70">Diga oi para a sala! Seja legal com todo mundo.</p>
        ) : null}
        {lines.map((line) =>
          line.from === null ? (
            <p key={line.id} className="font-semibold text-primary-glow">
              {line.text}
            </p>
          ) : (
            <p key={line.id} className="group flex items-start gap-1 break-words">
              <span className="min-w-0 flex-1">
                <span className="font-display font-bold text-primary-glow">{line.name}: </span>
                {line.text}
              </span>
              {line.from !== myId ? (
                <button
                  type="button"
                  onClick={() => setReporting(line)}
                  aria-label={`Denunciar mensagem de ${line.name}`}
                  className="shrink-0 rounded p-0.5 text-ink-foreground/60 hover:text-destructive-foreground"
                >
                  <Flag className="size-3.5" aria-hidden="true" />
                </button>
              ) : null}
            </p>
          ),
        )}
      </div>
      {disabledReason ? (
        <p className="mt-2 rounded-lg bg-destructive/80 px-2 py-1.5 text-sm font-semibold text-destructive-foreground">
          {disabledReason}
        </p>
      ) : (
        <form onSubmit={submit} className="mt-2 flex gap-1">
          <Input
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={200}
            placeholder="Escreva uma mensagem…"
            aria-label="Mensagem"
            data-chat-input
            className="h-9 border-ink-foreground/30 bg-ink/60 text-ink-foreground placeholder:text-ink-foreground/60"
          />
          <Button type="submit" size="icon" variant="brick" disabled={busy} aria-label="Enviar mensagem">
            <Send />
          </Button>
        </form>
      )}

      <Dialog open={reporting !== null} onOpenChange={(open) => !open && setReporting(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Denunciar {reporting?.name}</DialogTitle>
            <DialogDescription>
              A equipe de moderação vai ver esta mensagem: “{reporting?.text}”
            </DialogDescription>
          </DialogHeader>
          <fieldset className="grid gap-2">
            <legend className="mb-1 text-sm font-semibold">Qual é o motivo?</legend>
            {REASONS.map((r) => (
              <label key={r} className="flex items-center gap-2 rounded-lg border border-border px-3 py-2 has-checked:border-primary has-checked:bg-accent">
                <input type="radio" name="reason" checked={reason === r} onChange={() => setReason(r)} />
                {r}
              </label>
            ))}
          </fieldset>
          <DialogFooter>
            <Button variant="outline" onClick={() => setReporting(null)}>
              Cancelar
            </Button>
            <Button
              variant="destructive"
              onClick={async () => {
                if (reporting) await onReport(reporting, reason);
                setReporting(null);
              }}
            >
              Enviar denúncia
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}
