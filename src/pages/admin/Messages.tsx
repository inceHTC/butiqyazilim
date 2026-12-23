import { useMemo, useState } from 'react';
import { Mail, Trash2, Search, Inbox, RefreshCw, Copy, Check } from 'lucide-react';
import type { Timestamp } from 'firebase/firestore';

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  service?: string;
  message: string;
  createdAt?: Timestamp | null;
}

export const messageTime = (m: ContactMessage) => m.createdAt?.toMillis?.() ?? 0;

const fmtDate = (ms: number) =>
  ms
    ? new Date(ms).toLocaleString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' })
    : 'Tarih yok';

/** İletişim formundan gelen mesajlar. `seenBefore`: bu sekmenin önceki açılış zamanı; sonrası "yeni" işaretlenir. */
export default function Messages({
  messages,
  loading,
  seenBefore,
  onDelete,
  onRefresh,
}: {
  messages: ContactMessage[];
  loading: boolean;
  seenBefore: number;
  onDelete: (id: string) => void;
  onRefresh: () => void;
}) {
  const [q, setQ] = useState('');
  const [copied, setCopied] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const needle = q.trim().toLocaleLowerCase('tr-TR');
    if (!needle) return messages;
    return messages.filter(m =>
      [m.name, m.email, m.service, m.message].some(v => v?.toLocaleLowerCase('tr-TR').includes(needle)),
    );
  }, [messages, q]);

  const copyEmail = async (m: ContactMessage) => {
    try {
      await navigator.clipboard.writeText(m.email);
      setCopied(m.id);
      setTimeout(() => setCopied(c => (c === m.id ? null : c)), 1500);
    } catch {
      /* pano izni yoksa sessizce geç */
    }
  };

  const replyHref = (m: ContactMessage) => {
    const subject = `Butiq Yazılım — ${m.service ? `${m.service} talebiniz` : 'mesajınız'} hakkında`;
    const quoted = m.message.split('\n').map(l => `> ${l}`).join('\n');
    const body = `Merhaba ${m.name},\n\n\n\n---\n${fmtDate(messageTime(m))} tarihli mesajınız:\n${quoted}`;
    return `mailto:${m.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  };

  return (
    <div>
      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <label className="relative flex-1">
          <span className="sr-only">Mesajlarda ara</span>
          <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-neutral-500" />
          <input
            value={q}
            onChange={e => setQ(e.target.value)}
            placeholder="İsim, e-posta, hizmet ya da mesajda ara…"
            className="w-full h-12 bg-surface border border-neutral-800 rounded-xl pl-11 pr-4 outline-none focus:border-accent text-sm"
          />
        </label>
        <button
          onClick={onRefresh}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 h-12 px-5 rounded-xl border border-neutral-800 text-sm text-neutral-400 hover:text-white transition-colors disabled:opacity-50"
        >
          <RefreshCw size={15} className={loading ? 'animate-spin' : ''} /> Yenile
        </button>
      </div>

      {loading && messages.length === 0 ? (
        <p className="py-20 text-center text-neutral-500">Mesajlar yükleniyor…</p>
      ) : filtered.length === 0 ? (
        <div className="py-20 text-center border border-dashed border-neutral-800 rounded-3xl">
          <Inbox size={28} className="mx-auto mb-3 text-neutral-600" />
          <p className="text-neutral-500">{messages.length === 0 ? 'Henüz mesaj gelmedi.' : 'Aramanızla eşleşen mesaj yok.'}</p>
        </div>
      ) : (
        <ul className="space-y-4">
          {filtered.map(m => {
            const t = messageTime(m);
            const isNew = t > seenBefore;
            return (
              <li
                key={m.id}
                className={`bg-surface border rounded-2xl p-6 ${isNew ? 'border-highlight/40' : 'border-neutral-800'}`}
              >
                <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-3 mb-4">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-lg font-semibold text-primary break-words">{m.name}</h3>
                      {isNew && (
                        <span className="text-[10px] font-mono uppercase tracking-widest px-2 py-0.5 rounded bg-highlight text-on-highlight">Yeni</span>
                      )}
                      {m.service && (
                        <span className="text-[11px] px-2 py-0.5 rounded border border-neutral-700 text-neutral-400">{m.service}</span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 mt-1">
                      <a href={`mailto:${m.email}`} className="text-sm text-secondary hover:text-highlight break-all">{m.email}</a>
                      <button
                        onClick={() => copyEmail(m)}
                        aria-label="E-postayı kopyala"
                        className="text-neutral-500 hover:text-white shrink-0"
                      >
                        {copied === m.id ? <Check size={14} /> : <Copy size={14} />}
                      </button>
                    </div>
                  </div>
                  <time className="text-xs text-neutral-500 shrink-0" dateTime={t ? new Date(t).toISOString() : undefined}>
                    {fmtDate(t)}
                  </time>
                </div>

                <p className="text-[15px] leading-relaxed text-primary/90 whitespace-pre-wrap break-words mb-5">{m.message}</p>

                <div className="flex items-center gap-2">
                  <a
                    href={replyHref(m)}
                    className="inline-flex items-center gap-2 h-9 px-4 rounded-lg bg-highlight text-on-highlight text-[13px] font-semibold hover:bg-highlight/90 transition-colors"
                  >
                    <Mail size={14} /> E-postayla yanıtla
                  </a>
                  <button
                    onClick={() => onDelete(m.id)}
                    aria-label="Mesajı sil"
                    className="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-border text-secondary hover:text-red-400 hover:border-red-500/40 transition-colors"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
